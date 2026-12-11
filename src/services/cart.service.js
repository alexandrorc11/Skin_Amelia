const AppError = require('../utils/AppError');
const cartModel = require('../models/cart.model');
const productModel = require('../models/product.model');

// reglas del envio. el servidor calcula todo y nunca confia en precios del navegador (riesgo de manipular totales)
const SHIPPING_COST = 99;
const FREE_SHIPPING_FROM = 899;

// redondea a dos decimales para no arrastrar errores de los numeros con punto
const money = (value) => Math.round(value * 100) / 100;

// calcularSubtotal() de DetalleCarrito y calcularTotal() de Carrito del diagrama de clases
function summarize(rows) {
  const items = rows.map((row) => ({
    productId: row.productId,
    name: row.name,
    brandName: row.brandName,
    price: row.price,
    quantity: row.quantity,
    subtotal: money(row.price * row.quantity),
    stock: row.stock,
    // si la administradora lo dio de baja o ya no hay suficientes piezas se avisa (hu-07)
    available: row.active === 1 && row.stock >= row.quantity
  }));
  const subtotal = money(items.reduce((sum, item) => sum + item.subtotal, 0));
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_COST;
  return { items, subtotal, shipping, total: money(subtotal + shipping) };
}

// Carrito.total guarda la suma de los subtotales (sin envio) como dice el diccionario de datos
function getCart(clientId) {
  const cartId = cartModel.getOrCreateId(clientId);
  const cart = summarize(cartModel.listItems(cartId));
  cartModel.saveTotals(cartId, cart.items, cart.subtotal);
  return cart;
}

// revisa que el producto se pueda vender en esa cantidad
function checkStock(productId, quantity) {
  const product = productModel.findById(productId);
  if (!product || !product.active) throw new AppError(404, 'Producto no encontrado');
  if (product.stock === 0) throw new AppError(409, 'El producto está agotado');
  if (quantity > product.stock) throw new AppError(409, `Solo hay ${product.stock} piezas disponibles`);
}

// agregar suma a lo que ya estaba en el carrito
function addItem(clientId, { productId, quantity }) {
  const cartId = cartModel.getOrCreateId(clientId);
  const newQuantity = cartModel.findQuantity(cartId, productId) + quantity;
  checkStock(productId, newQuantity);
  cartModel.setQuantity(cartId, productId, newQuantity);
  return getCart(clientId);
}

// cambiar pone la cantidad exacta
function updateItem(clientId, productId, quantity) {
  const cartId = cartModel.getOrCreateId(clientId);
  if (cartModel.findQuantity(cartId, productId) === 0) throw new AppError(404, 'El producto no está en tu carrito');
  checkStock(productId, quantity);
  cartModel.setQuantity(cartId, productId, quantity);
  return getCart(clientId);
}

function removeItem(clientId, productId) {
  const cartId = cartModel.getOrCreateId(clientId);
  if (!cartModel.removeItem(cartId, productId)) throw new AppError(404, 'El producto no está en tu carrito');
  return getCart(clientId);
}

module.exports = { getCart, addItem, updateItem, removeItem, SHIPPING_COST, FREE_SHIPPING_FROM };
