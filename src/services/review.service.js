const AppError = require('../utils/AppError');
const reviewModel = require('../models/review.model');
const productModel = require('../models/product.model');

// un producto dado de baja se trata como si no existiera (igual que en el catalogo)
function findActiveProduct(productId) {
  const product = productModel.findById(productId);
  if (!product || !product.active) throw new AppError(404, 'Producto no encontrado');
  return product;
}

// resenas publicas de un producto con su promedio (hu-13)
function listForProduct(productId) {
  findActiveProduct(productId);
  const items = reviewModel.listByProduct(productId);
  const average = items.length
    ? Math.round((items.reduce((sum, review) => sum + review.rating, 0) / items.length) * 10) / 10
    : null;
  return { average, count: items.length, items };
}

// hu-12: solo quien lo compro y solo una vez por producto
function create(clientId, productId, { rating, comment }) {
  findActiveProduct(productId);
  if (!reviewModel.hasPurchased(clientId, productId)) {
    throw new AppError(403, 'Solo puedes calificar productos que compraste');
  }
  if (reviewModel.exists(clientId, productId)) {
    throw new AppError(409, 'Ya calificaste este producto');
  }
  reviewModel.create({ clientId, productId, rating, comment });
  return listForProduct(productId);
}

module.exports = { listForProduct, create };
