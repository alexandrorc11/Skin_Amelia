const { getDb } = require('../config/db');
const AppError = require('../utils/AppError');

const { encrypt, decrypt } = require('../utils/crypto');

// tablas Pedido DetallePedido y Pago del diagrama
// el diccionario no tiene costo de envio: el total ya lo incluye y aqui se saca restando
const ORDER_SELECT = `
  SELECT pe.idPedido AS id, pe.fecha AS date, pe.estatus AS status, pe.total AS total,
         pe.total - (SELECT SUM(d.cantidad * d.precioUnitario) FROM DetallePedido d WHERE d.fk_idPedido = pe.idPedido) AS shipping,
         pe.direccionEnvio AS address,
         c.idCliente AS clientId, c.nombre AS clientName, c.correo AS clientEmail,
         pa.metodoPago AS paymentMethod, pa.estatus AS paymentStatus, pa.referencia AS paymentReference
  FROM Pedido pe
  JOIN Cliente c ON c.idCliente = pe.fk_idCliente
  LEFT JOIN Pago pa ON pa.fk_idPedido = pe.idPedido`;

// trae los renglones de varios pedidos de una sola vez y los pega a cada pedido
function withItems(rows) {
  if (rows.length === 0) return [];
  const ids = rows.map((row) => row.id);
  const items = getDb().prepare(`
    SELECT d.fk_idPedido AS orderId, d.fk_idProducto AS productId, p.nombre AS name,
           d.cantidad AS quantity, d.precioUnitario AS unitPrice
    FROM DetallePedido d
    JOIN Producto p ON p.idProducto = d.fk_idProducto
    WHERE d.fk_idPedido IN (${ids.map(() => '?').join(',')})
    ORDER BY d.idDetallePedido`).all(...ids);

  return rows.map((row) => ({
    id: row.id,
    date: row.date,
    status: row.status,
    total: row.total,
    shipping: Math.round(row.shipping * 100) / 100,
    // la direccion se guarda cifrada (rs-10)
    address: decrypt(row.address),
    client: { id: row.clientId, name: row.clientName, email: row.clientEmail },
    payment: { method: row.paymentMethod, status: row.paymentStatus, reference: row.paymentReference },
    items: items
      .filter((item) => item.orderId === row.id)
      .map(({ orderId, ...item }) => ({ ...item, subtotal: Math.round(item.quantity * item.unitPrice * 100) / 100 }))
  }));
}

module.exports = {
  // generarPedido() del diagrama. todo pasa en una transaccion:
  // si algo falla (por ejemplo ya no hay stock) no se guarda nada
  create({ clientId, cartId, items, total, address, payment }) {
    const db = getDb();
    const run = db.transaction(() => {
      const orderId = Number(db.prepare(`
        INSERT INTO Pedido (total, direccionEnvio, fk_idCliente) VALUES (?, ?, ?)`)
        .run(total, encrypt(address), clientId).lastInsertRowid);

      const insertItem = db.prepare(`
        INSERT INTO DetallePedido (cantidad, precioUnitario, fk_idPedido, fk_idProducto) VALUES (?, ?, ?, ?)`);
      // el where stock >= ? evita vender dos veces la ultima pieza (cu-11)
      const discount = db.prepare('UPDATE Producto SET stock = stock - ? WHERE idProducto = ? AND stock >= ?');

      for (const item of items) {
        insertItem.run(item.quantity, item.price, orderId, item.productId);
        if (discount.run(item.quantity, item.productId, item.quantity).changes === 0) {
          throw new AppError(409, `Ya no hay piezas suficientes de ${item.name}`);
        }
      }

      db.prepare(`
        INSERT INTO Pago (metodoPago, monto, estatus, referencia, fk_idPedido) VALUES (?, ?, 'validado', ?, ?)`)
        .run(payment.method, total, payment.reference, orderId);

      // el carrito se vacia al confirmar el pedido (regla del diagrama)
      db.prepare('DELETE FROM DetalleCarrito WHERE fk_idCarrito = ?').run(cartId);
      db.prepare('UPDATE Carrito SET total = 0 WHERE idCarrito = ?').run(cartId);
      return orderId;
    });
    return run();
  },

  findById(id) {
    return withItems(getDb().prepare(`${ORDER_SELECT} WHERE pe.idPedido = ?`).all(id))[0];
  },

  listByClient(clientId) {
    return withItems(getDb().prepare(`${ORDER_SELECT} WHERE pe.fk_idCliente = ? ORDER BY pe.idPedido DESC`).all(clientId));
  },

  // para la administradora. se puede filtrar por estatus (cu-12)
  listAll({ status }) {
    const where = status ? ' WHERE pe.estatus = ?' : '';
    const params = status ? [status] : [];
    return withItems(getDb().prepare(`${ORDER_SELECT}${where} ORDER BY pe.idPedido DESC`).all(...params));
  },

  // actualizarEstatus() del diagrama
  updateStatus(id, status) {
    getDb().prepare('UPDATE Pedido SET estatus = ? WHERE idPedido = ?').run(status, id);
  }
};
