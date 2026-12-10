const reviewService = require('../services/review.service');

// aqui usamos el mismo patron que en todos los controllers: try catch y un status claro (ver auth.controller.js)

exports.list = async (req, res, next) => {
  try {
    res.status(200).json(reviewService.listForProduct(req.data.params.id));
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  try {
    res.status(201).json(reviewService.create(req.user.id, req.data.params.id, req.data.body));
  } catch (error) {
    next(error);
  }
};
