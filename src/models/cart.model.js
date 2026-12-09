const { getDb } = require('../config/db');

// tablas Carrito y DetalleCarrito del diagrama
module.exports = {
  // cada cliente tiene un solo carrito. si todavia no existe se crea (composicion 1 a 1)
  getOrCreateId(clientId) {
    const db = getDb();
    db.prepare('INSERT OR IGNORE INTO Carrito (fk_idCliente) VALUES (?)').run(clientId);
    return db.prepare('SELECT idCarrito AS id FROM Carrito WHERE fk_idCliente = ?').get(clientId).id;
  },

  // renglones del carrito con los datos actuales del producto (precio stock y si sigue activo)
  listItems(cartId) {
    return getDb().prepare(`
      SELECT d.fk_idProducto AS productId, d.cantidad AS quantity,
             p.nombre AS name, p.precio AS price, p.stock AS stock, p.activo AS active,
             m.nombre AS brandName
      FROM DetalleCarrito d
      JOIN Producto p ON p.idProducto = d.fk_idProducto
      JOIN Marca m ON m.idMarca = p.fk_idMarca
      WHERE d.fk_idCarrito = ?
      ORDER BY d.idDetalleCarrito`).all(cartId);
  },

  findQuantity(cartId, productId) {
    const row = getDb()
      .prepare('SELECT cantidad FROM DetalleCarrito WHERE fk_idCarrito = ? AND fk_idProducto = ?')
      .get(cartId, productId);
    return row ? row.cantidad : 0;
  },

  // si el producto ya estaba en el carrito solo cambia la cantidad
  // el subtotal se vuelve a calcular en saveTotals (cart.service.js)
  setQuantity(cartId, productId, quantity) {
    getDb().prepare(`
      INSERT INTO DetalleCarrito (fk_idCarrito, fk_idProducto, cantidad, subtotal) VALUES (?, ?, ?, 0)
      ON CONFLICT (fk_idCarrito, fk_idProducto) DO UPDATE SET cantidad = excluded.cantidad`)
      .run(cartId, productId, quantity);
  },

  // guarda los subtotales de cada renglon y el total del carrito (diccionario de datos)
  // se llama cada vez que se lee el carrito asi nunca se quedan con un precio viejo
  saveTotals(cartId, items, total) {
    const db = getDb();
    const line = db.prepare('UPDATE DetalleCarrito SET subtotal = ? WHERE fk_idCarrito = ? AND fk_idProducto = ?');
    db.transaction(() => {
      for (const item of items) line.run(item.subtotal, cartId, item.productId);
      db.prepare('UPDATE Carrito SET total = ? WHERE idCarrito = ?').run(total, cartId);
    })();
  },

  // el carrito se vacia completo dentro de la transaccion del pedido (order.model.js)
  removeItem(cartId, productId) {
    return getDb()
      .prepare('DELETE FROM DetalleCarrito WHERE fk_idCarrito = ? AND fk_idProducto = ?')
      .run(cartId, productId).changes > 0;
  }
};
