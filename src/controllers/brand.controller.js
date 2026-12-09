const AppError = require('../utils/AppError');
const brandModel = require('../models/brand.model');

// mismo patron que todos los controllers: try catch y status claro (ver auth.controller.js)

exports.list = async (req, res, next) => {
  try {
    res.status(200).json(brandModel.list());
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  try {
    const id = brandModel.create(req.data.body.name);
    res.status(201).json(brandModel.findById(id));
  } catch (error) {
    next(error);
  }
};

exports.update = async (req, res, next) => {
  try {
    const { id } = req.data.params;
    if (!brandModel.update(id, req.data.body.name)) throw new AppError(404, 'Marca no encontrada');
    res.status(200).json(brandModel.findById(id));
  } catch (error) {
    next(error);
  }
};
