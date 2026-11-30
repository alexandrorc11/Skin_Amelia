const productService = require('../services/product.service');

// publicos: solo productos activos
exports.listPublic = (req, res) => {
  res.json(productService.list(req.data.query, { onlyActive: true }));
};

exports.getPublic = (req, res) => {
  res.json(productService.getPublic(req.data.params.id));
};

// administracion: la administradora ve tambien los inactivos
exports.listAdmin = (req, res) => {
  res.json(productService.list(req.data.query, { onlyActive: false }));
};

exports.create = (req, res) => {
  res.status(201).json(productService.create(req.data.body));
};

exports.update = (req, res) => {
  res.json(productService.update(req.data.params.id, req.data.body));
};

exports.setStatus = (req, res) => {
  res.json(productService.setStatus(req.data.params.id, req.data.body.activo));
};
