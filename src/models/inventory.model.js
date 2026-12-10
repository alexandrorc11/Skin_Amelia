const { getDb } = require('../config/db');

// consultas del inventario (cu-11) y usa la misma tabla producto
module.exports = {
  list() {
    return getDb().prepare(`
      SELECT p.idProducto AS id, p.nombre AS name, p.stock AS stock, p.activo AS active,
             m.nombre AS brandName, c.nombre AS categoryName
      FROM Producto p
      JOIN Marca m ON m.idMarca = p.fk_idMarca
      JOIN Categoria c ON c.idCategoria = p.fk_idCategoria
      ORDER BY p.stock, p.nombre COLLATE NOCASE`).all()
      .map((row) => ({ ...row, active: row.active === 1 }));
  },

  // esto es el actualizar stock del diagrama y regresa true si el producto existia
  setStock(id, stock) {
    return getDb().prepare('UPDATE Producto SET stock = ? WHERE idProducto = ?').run(stock, id).changes > 0;
  }
};
