const productService = require('../services/product.service');

// mismo patron que todos los controllers: try catch y status claro (ver auth.controller.js)

// publico. solo productos activos
exports.listPublic = async (req, res, next) => {
  try {
    res.status(200).json(productService.list(req.data.query, { onlyActive: true }));
  } catch (error) {
    next(error);
  }
};

exports.getPublic = async (req, res, next) => {
  try {
    res.status(200).json(productService.getPublic(req.data.params.id));
  } catch (error) {
    next(error);
  }
};

// administradora. ve tambien los productos dados de baja
exports.listAdmin = async (req, res, next) => {
  try {
    res.status(200).json(productService.list(req.data.query, { onlyActive: false }));
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  try {
    res.status(201).json(productService.create(req.data.body));
  } catch (error) {
    next(error);
  }
};

exports.update = async (req, res, next) => {
  try {
    res.status(200).json(productService.update(req.data.params.id, req.data.body));
  } catch (error) {
    next(error);
  }
};

exports.setActive = async (req, res, next) => {
  try {
    res.status(200).json(productService.setActive(req.data.params.id, req.data.body.active));
  } catch (error) {
    next(error);
  }
};
