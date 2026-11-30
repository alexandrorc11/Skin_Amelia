const { getDb } = require('../config/db');

// consulta base: trae el producto junto con el nombre de su categoria y marca
const BASE = `
  SELECT p.idProducto, p.nombre, p.precio, p.ingredientes, p.tipoPielRecomendado,
         p.stock, p.activo,
         p.fk_idCategoria AS idCategoria, c.nombre AS categoria,
         p.fk_idMarca AS idMarca, m.nombre AS marca
  FROM Producto p
  JOIN Categoria c ON c.idCategoria = p.fk_idCategoria
  JOIN Marca m ON m.idMarca = p.fk_idMarca`;

// sqlite guarda activo como 0 o 1 y aqui lo pasamos a true o false
function toObject(row) {
  if (!row) return undefined;
  return { ...row, activo: row.activo === 1 };
}

// escapa los comodines de like para que el texto del usuario se busque tal cual
const like = (text) => `%${text.replace(/[\\%_]/g, '\\$&')}%`;

module.exports = {
  findById(id) {
    return toObject(getDb().prepare(`${BASE} WHERE p.idProducto = ?`).get(id));
  },

  // todos los filtros usan parametros (?) para evitar inyeccion sql
  list({ q, tipoPiel, idCategoria, idMarca, precioMin, precioMax, onlyActive, limit, offset }) {
    const conditions = [];
    const params = [];

    if (onlyActive) conditions.push('p.activo = 1');
    if (q) {
      conditions.push("(p.nombre LIKE ? ESCAPE '\\' OR m.nombre LIKE ? ESCAPE '\\' OR c.nombre LIKE ? ESCAPE '\\')");
      params.push(like(q), like(q), like(q));
    }
    if (tipoPiel) {
      // un producto para todas las pieles tambien sirve para cualquier tipo
      conditions.push("(p.tipoPielRecomendado = ? OR p.tipoPielRecomendado = 'todas')");
      params.push(tipoPiel);
    }
    if (idCategoria) { conditions.push('p.fk_idCategoria = ?'); params.push(idCategoria); }
    if (idMarca) { conditions.push('p.fk_idMarca = ?'); params.push(idMarca); }
    if (precioMin !== undefined) { conditions.push('p.precio >= ?'); params.push(precioMin); }
    if (precioMax !== undefined) { conditions.push('p.precio <= ?'); params.push(precioMax); }

    const where = conditions.length ? ` WHERE ${conditions.join(' AND ')}` : '';
    const db = getDb();
    const { total } = db.prepare(`
      SELECT COUNT(*) AS total FROM Producto p
      JOIN Categoria c ON c.idCategoria = p.fk_idCategoria
      JOIN Marca m ON m.idMarca = p.fk_idMarca${where}`).get(...params);
    const rows = db.prepare(`${BASE}${where} ORDER BY p.nombre COLLATE NOCASE, p.idProducto LIMIT ? OFFSET ?`)
      .all(...params, limit, offset);

    return { items: rows.map(toObject), total };
  },

  create(d) {
    const result = getDb().prepare(`
      INSERT INTO Producto (nombre, precio, ingredientes, tipoPielRecomendado, stock, fk_idCategoria, fk_idMarca)
      VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .run(d.nombre, d.precio, d.ingredientes, d.tipoPielRecomendado, d.stock, d.idCategoria, d.idMarca);
    return Number(result.lastInsertRowid);
  },

  update(id, d) {
    return getDb().prepare(`
      UPDATE Producto SET nombre = ?, precio = ?, ingredientes = ?, tipoPielRecomendado = ?,
             stock = ?, fk_idCategoria = ?, fk_idMarca = ?
      WHERE idProducto = ?`)
      .run(d.nombre, d.precio, d.ingredientes, d.tipoPielRecomendado, d.stock, d.idCategoria, d.idMarca, id).changes > 0;
  },

  setActive(id, activo) {
    return getDb().prepare('UPDATE Producto SET activo = ? WHERE idProducto = ?').run(activo ? 1 : 0, id).changes > 0;
  }
};
