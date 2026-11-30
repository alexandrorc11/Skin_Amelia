const AppError = require('../utils/AppError');
const categoryModel = require('../models/category.model');

// aqui no hay reglas de negocio asi que el controller usa el model directo
// y no creamos un service que solo repetiria las mismas funciones

exports.list = (req, res) => {
  res.json(categoryModel.list());
};

exports.create = (req, res) => {
  const id = categoryModel.create(req.data.body.name);
  res.status(201).json(categoryModel.findById(id));
};

exports.update = (req, res) => {
  const { id } = req.data.params;
  if (!categoryModel.update(id, req.data.body.name)) throw new AppError(404, 'Categoría no encontrada');
  res.json(categoryModel.findById(id));
};
