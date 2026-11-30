const AppError = require('../utils/AppError');
const brandModel = require('../models/brand.model');

exports.list = (req, res) => {
  res.json(brandModel.list());
};

exports.create = (req, res) => {
  const id = brandModel.create(req.data.body.name);
  res.status(201).json(brandModel.findById(id));
};

exports.update = (req, res) => {
  const { id } = req.data.params;
  if (!brandModel.update(id, req.data.body.name)) throw new AppError(404, 'Marca no encontrada');
  res.json(brandModel.findById(id));
};
