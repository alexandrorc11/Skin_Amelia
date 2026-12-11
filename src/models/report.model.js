const { getDb } = require('../config/db');

// reportes (cu-13) y solo cuentan los pedidos con pago validado
// las fechas llegan como texto aaaa-mm-dd y se comparan con date() de sqlite
module.exports = {
  sales(from, to) {
    return getDb().prepare(`
      SELECT COUNT(*) AS orders, COALESCE(SUM(pe.total), 0) AS totalSales
      FROM Pedido pe
      JOIN Pago pa ON pa.fk_idPedido = pe.idPedido AND pa.estatus = 'validado'
      WHERE date(pe.fecha) BETWEEN ? AND ?`).get(from, to);
  },

  // ranking por piezas vendidas que incluye productos dados de baja porque esos tambien se vendieron (rf-03)
  topProducts(from, to, limit) {
    return getDb().prepare(`
      SELECT pr.idProducto AS id, pr.nombre AS name,
             SUM(d.cantidad) AS units, ROUND(SUM(d.cantidad * d.precioUnitario), 2) AS revenue
      FROM DetallePedido d
      JOIN Pedido pe ON pe.idPedido = d.fk_idPedido
      JOIN Pago pa ON pa.fk_idPedido = pe.idPedido AND pa.estatus = 'validado'
      JOIN Producto pr ON pr.idProducto = d.fk_idProducto
      WHERE date(pe.fecha) BETWEEN ? AND ?
      GROUP BY pr.idProducto
      ORDER BY units DESC, revenue DESC
      LIMIT ?`).all(from, to, limit);
  }
};
