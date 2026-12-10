const { getDb } = require('../config/db');

// esta es la consulta base y trae el producto junto con el nombre de su categoria y su marca
// las columnas del diagrama se cambian a ingles con as
// rating es el promedio de las resenas con un decimal (hu-13) y sold son las piezas vendidas (hu-03)
const BASE_SELECT = `
  SELECT p.idProducto AS id, p.nombre AS name, p.precio AS price,
         p.ingredientes AS ingredients, p.tipoPielRecomendado AS skinTypes,
         p.modoUso AS usage, p.beneficios AS benefits,
         p.stock AS stock, p.activo AS active,
         p.fk_idCategoria AS categoryId, c.nombre AS categoryName,
         p.fk_idMarca AS brandId, m.nombre AS brandName,
         (SELECT ROUND(AVG(r.calificacion), 1) FROM Resena r WHERE r.fk_idProducto = p.idProducto) AS rating,
         (SELECT COUNT(*) FROM Resena r WHERE r.fk_idProducto = p.idProducto) AS reviewCount,
         (SELECT COALESCE(SUM(d.cantidad), 0) FROM DetallePedido d WHERE d.fk_idProducto = p.idProducto) AS sold
  FROM Producto p
  JOIN Categoria c ON c.idCategoria = p.fk_idCategoria
  JOIN Marca m ON m.idMarca = p.fk_idMarca`;

// esto convierte una fila de la base en el objeto que responde la api
function toProduct(row) {
  if (!row) return undefined;
  return {
    id: row.id,
    name: row.name,
    price: row.price,
    ingredients: row.ingredients,
    skinTypes: row.skinTypes.split(','),
    usage: row.usage,
    benefits: row.benefits.split(','),
    stock: row.stock,
    active: row.active === 1,
    rating: row.rating,
    reviewCount: row.reviewCount,
    sold: row.sold,
    category: { id: row.categoryId, name: row.categoryName },
    brand: { id: row.brandId, name: row.brandName }
  };
}

module.exports = {
  findById(id) {
    return toProduct(getDb().prepare(`${BASE_SELECT} WHERE p.idProducto = ?`).get(id));
  },

  // todos los filtros usan ? para que nadie pueda meter sql en la busqueda
  list({ q, skinType, benefit, categoryId, brandId, minPrice, maxPrice, onlyActive, limit, offset }) {
    const conditions = [];
    const params = [];

    if (onlyActive) conditions.push('p.activo = 1');
    if (q) {
      conditions.push('(p.nombre LIKE ? OR m.nombre LIKE ? OR c.nombre LIKE ?)');
      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    if (skinType) {
      // los productos que son para todo tipo de piel tambien salen en cualquier filtro de piel
      conditions.push("(p.tipoPielRecomendado LIKE ? OR p.tipoPielRecomendado LIKE '%todas%')");
      params.push(`%${skinType}%`);
    }
    if (benefit) {
      // los beneficios se guardan separados por coma asi que le ponemos comas a los lados
      // para que un beneficio no coincida con un pedazo de otro
      conditions.push("(',' || p.beneficios || ',') LIKE ?");
      params.push(`%,${benefit},%`);
    }
    if (categoryId) { conditions.push('p.fk_idCategoria = ?'); params.push(categoryId); }
    if (brandId) { conditions.push('p.fk_idMarca = ?'); params.push(brandId); }
    if (minPrice !== undefined) { conditions.push('p.precio >= ?'); params.push(minPrice); }
    if (maxPrice !== undefined) { conditions.push('p.precio <= ?'); params.push(maxPrice); }

    const where = conditions.length ? ` WHERE ${conditions.join(' AND ')}` : '';
    const db = getDb();

    // primero se saca el total para poder paginar y despues solo se trae la pagina que se pidio
    const { total } = db.prepare(`SELECT COUNT(*) AS total FROM (${BASE_SELECT}${where})`).get(...params);
    const rows = db
      .prepare(`${BASE_SELECT}${where} ORDER BY p.nombre COLLATE NOCASE, p.idProducto LIMIT ? OFFSET ?`)
      .all(...params, limit, offset);

    return { items: rows.map(toProduct), total };
  },

  // los mas vendidos y los mejor calificados pero solo los activos (hu-03)
  // la consulta base se mete dentro de otra para poder usar sold y rating en el where
  topSellers(limit) {
    return getDb()
      .prepare(`SELECT * FROM (${BASE_SELECT} WHERE p.activo = 1) WHERE sold > 0 ORDER BY sold DESC, name LIMIT ?`)
      .all(limit).map(toProduct);
  },

  topRated(limit) {
    return getDb()
      .prepare(`SELECT * FROM (${BASE_SELECT} WHERE p.activo = 1) WHERE rating IS NOT NULL
                ORDER BY rating DESC, reviewCount DESC, name LIMIT ?`)
      .all(limit).map(toProduct);
  },

  create(data) {
    const result = getDb().prepare(`
      INSERT INTO Producto (nombre, precio, ingredientes, tipoPielRecomendado, modoUso, beneficios, stock, fk_idCategoria, fk_idMarca)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(data.name, data.price, data.ingredients, data.skinTypes.join(','), data.usage, data.benefits.join(','),
        data.stock, data.categoryId, data.brandId);
    return Number(result.lastInsertRowid);
  },

  // regresa true si el producto existia y si se cambio
  update(id, data) {
    const result = getDb().prepare(`
      UPDATE Producto
      SET nombre = ?, precio = ?, ingredientes = ?, tipoPielRecomendado = ?, modoUso = ?, beneficios = ?,
          stock = ?, fk_idCategoria = ?, fk_idMarca = ?
      WHERE idProducto = ?`)
      .run(data.name, data.price, data.ingredients, data.skinTypes.join(','), data.usage, data.benefits.join(','),
        data.stock, data.categoryId, data.brandId, id);
    return result.changes > 0;
  },

  // esto es la baja logica: el producto no se borra solo se marca como no activo
  setActive(id, active) {
    const result = getDb().prepare('UPDATE Producto SET activo = ? WHERE idProducto = ?').run(active ? 1 : 0, id);
    return result.changes > 0;
  }
};
