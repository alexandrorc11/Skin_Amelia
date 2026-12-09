const AppError = require('../utils/AppError');
const categoryModel = require('../models/category.model');

// aqui no hay reglas de negocio asi que el controller usa el model directo
// y no creamos un service que solo repetiria las mismas funciones
// mismo patron que todos los controllers: try catch y status claro (ver auth.controller.js)

exports.list = async (req, res, next) => {
  try {
    res.status(200).json(categoryModel.list());
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  try {
    const id = categoryModel.create(req.data.body.name);
    res.status(201).json(categoryModel.findById(id));
  } catch (error) {
    next(error);
  }
};

exports.update = async (req, res, next) => {
  try {
    const { id } = req.data.params;
    if (!categoryModel.update(id, req.data.body.name)) throw new AppError(404, 'Categoría no encontrada');
    res.status(200).json(categoryModel.findById(id));
  } catch (error) {
    next(error);
  }
};
