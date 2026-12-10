const { getDb } = require('../config/db');

// aqui esta la tabla resena del diagrama
module.exports = {
  // esto es el registrar resena del diagrama
  create({ clientId, productId, rating, comment }) {
    const result = getDb()
      .prepare('INSERT INTO Resena (calificacion, comentario, fk_idCliente, fk_idProducto) VALUES (?, ?, ?, ?)')
      .run(rating, comment ?? null, clientId, productId);
    return Number(result.lastInsertRowid);
  },

  // solo se muestra el nombre de quien califico y nunca su correo
  listByProduct(productId) {
    return getDb().prepare(`
      SELECT r.idResena AS id, r.calificacion AS rating, r.comentario AS comment,
             c.nombre AS clientName
      FROM Resena r
      JOIN Cliente c ON c.idCliente = r.fk_idCliente
      WHERE r.fk_idProducto = ?
      ORDER BY r.idResena DESC`).all(productId);
  },

  exists(clientId, productId) {
    return Boolean(getDb()
      .prepare('SELECT 1 FROM Resena WHERE fk_idCliente = ? AND fk_idProducto = ?')
      .get(clientId, productId));
  },

  // regla: solo puede calificar quien tiene el producto en un pedido pagado
  hasPurchased(clientId, productId) {
    return Boolean(getDb().prepare(`
      SELECT 1
      FROM DetallePedido d
      JOIN Pedido pe ON pe.idPedido = d.fk_idPedido
      JOIN Pago pa ON pa.fk_idPedido = pe.idPedido AND pa.estatus = 'validado'
      WHERE pe.fk_idCliente = ? AND d.fk_idProducto = ?`).get(clientId, productId));
  }
};
