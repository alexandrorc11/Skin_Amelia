const productService = require('../services/product.service');

// aqui usamos el mismo patron que en todos los controllers: try catch y un status claro (ver auth.controller.js)

// esta es publica y solo trae productos activos
exports.listPublic = async (req, res, next) => {
  try {
    res.status(200).json(productService.list(req.data.query, { onlyActive: true }));
  } catch (error) {
    next(error);
  }
};

// esta es publica y trae los mas vendidos y los mejor calificados para ponerlos al inicio (hu-03)
exports.featured = async (req, res, next) => {
  try {
    res.status(200).json(productService.featured());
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

// esta es para la administradora y tambien trae los productos dados de baja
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
