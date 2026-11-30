const AppError = require('../utils/AppError');
const productModel = require('../models/product.model');
const categoryModel = require('../models/category.model');
const brandModel = require('../models/brand.model');

// revisa que la categoria y la marca existan antes de guardar el producto
function checkReferences({ categoryId, brandId }) {
  if (!categoryModel.findById(categoryId)) throw new AppError(400, 'La categoría no existe');
  if (!brandModel.findById(brandId)) throw new AppError(400, 'La marca no existe');
}

// solo activos es true para el publico y false para la administradora
function list(filters, { onlyActive }) {
  const { page, limit, ...rest } = filters;
  const offset = (page - 1) * limit;
  const { items, total } = productModel.list({ ...rest, onlyActive, limit, offset });
  return { items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

function getPublic(id) {
  const product = productModel.findById(id);
  // un producto dado de baja se ve como si no existiera (hu-04)
  if (!product || !product.active) throw new AppError(404, 'Producto no encontrado');
  return product;
}

function create(data) {
  checkReferences(data);
  return productModel.findById(productModel.create(data));
}

function update(id, data) {
  checkReferences(data);
  if (!productModel.update(id, data)) throw new AppError(404, 'Producto no encontrado');
  return productModel.findById(id);
}

function setActive(id, active) {
  if (!productModel.setActive(id, active)) throw new AppError(404, 'Producto no encontrado');
  return productModel.findById(id);
}

module.exports = { list, getPublic, create, update, setActive };
