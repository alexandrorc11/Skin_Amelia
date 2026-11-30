const productService = require('../services/product.service');

// publico. solo productos activos
exports.listPublic = (req, res) => {
  res.json(productService.list(req.data.query, { onlyActive: true }));
};

exports.getPublic = (req, res) => {
  res.json(productService.getPublic(req.data.params.id));
};

// administradora. ve tambien los productos dados de baja
exports.listAdmin = (req, res) => {
  res.json(productService.list(req.data.query, { onlyActive: false }));
};

exports.create = (req, res) => {
  res.status(201).json(productService.create(req.data.body));
};

exports.update = (req, res) => {
  res.json(productService.update(req.data.params.id, req.data.body));
};

exports.setActive = (req, res) => {
  res.json(productService.setActive(req.data.params.id, req.data.body.active));
};
