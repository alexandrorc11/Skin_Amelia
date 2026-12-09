const AppError = require('../utils/AppError');
const orderModel = require('../models/order.model');
const cartModel = require('../models/cart.model');
const cartService = require('./cart.service');
const paymentService = require('./payment.service');
const notifications = require('./notification.service');

// el pedido solo avanza en este orden: preparacion -> enviado -> entregado (cu-12)
const NEXT_STATUS = { preparacion: 'enviado', enviado: 'entregado' };

// confirmar carrito, validar disponibilidad, pagar y generar el pedido (hu-08 y hu-09)
function checkout(clientId, { address, cardNumber }) {
  const cart = cartService.getCart(clientId);
  if (cart.items.length === 0) throw new AppError(400, 'Tu carrito está vacío');

  // validar disponibilidad (cu-07). se dice cuales productos faltan y no se cobra nada
  const missing = cart.items.filter((item) => !item.available);
  if (missing.length > 0) {
    throw new AppError(409, 'Algunos productos ya no están disponibles', missing.map((item) => ({
      field: item.name, message: `quedan ${item.stock} piezas`
    })));
  }

  // procesar pago (cu-06). si lo rechazan no se crea el pedido y el carrito se conserva
  const payment = paymentService.charge({ cardNumber });
  if (!payment.approved) {
    throw new AppError(402, 'El pago fue rechazado. Tu carrito se conserva, intenta con otra tarjeta');
  }

  const id = orderModel.create({
    clientId,
    cartId: cartModel.getOrCreateId(clientId),
    items: cart.items,
    total: cart.total,
    address,
    payment
  });
  return orderModel.findById(id);
}

// historial del cliente (hu-10)
function listMine(clientId) {
  return orderModel.listByClient(clientId);
}

// un cliente solo puede ver sus propios pedidos. el de otra persona da acceso denegado (rs-05)
function getMine(clientId, id) {
  const order = orderModel.findById(id);
  if (!order) throw new AppError(404, 'Pedido no encontrado');
  if (order.client.id !== clientId) throw new AppError(403, 'No tienes permiso para ver este pedido');
  return order;
}

// para el panel de la administradora (cu-12)
function listAll(filters) {
  return orderModel.listAll(filters);
}

function changeStatus(id, status) {
  const order = orderModel.findById(id);
  if (!order) throw new AppError(404, 'Pedido no encontrado');
  if (NEXT_STATUS[order.status] !== status) {
    throw new AppError(409, `Un pedido en "${order.status}" no puede pasar a "${status}"`);
  }
  orderModel.updateStatus(id, status);
  notifications.orderStatusChanged(order, status);
  return orderModel.findById(id);
}

module.exports = { checkout, listMine, getMine, listAll, changeStatus, NEXT_STATUS };
