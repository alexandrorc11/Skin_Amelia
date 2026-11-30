const AppError = require('../utils/AppError');
const products = require('../models/product.model');
const { categoria, marca } = require('../models/lookup.model');

// revisa que la categoria y la marca existan antes de guardar el producto
function checkReferences({ idCategoria, idMarca }) {
  if (!categoria.findById(idCategoria)) throw new AppError(400, 'La categoría indicada no existe');
  if (!marca.findById(idMarca)) throw new AppError(400, 'La marca indicada no existe');
}

function list(filters, { onlyActive }) {
  const { page, limit, ...rest } = filters;
  const { items, total } = products.list({ ...rest, onlyActive, limit, offset: (page - 1) * limit });
  return { items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

function getPublic(id) {
  const product = products.findById(id);
  // un producto dado de baja no lo puede ver un cliente
  if (!product || !product.activo) throw new AppError(404, 'Producto no encontrado');
  return product;
}

function create(data) {
  checkReferences(data);
  return products.findById(products.create(data));
}

function update(id, data) {
  checkReferences(data);
  if (!products.update(id, data)) throw new AppError(404, 'Producto no encontrado');
  return products.findById(id);
}

function setStatus(id, activo) {
  if (!products.setActive(id, activo)) throw new AppError(404, 'Producto no encontrado');
  return products.findById(id);
}

module.exports = { list, getPublic, create, update, setStatus };
