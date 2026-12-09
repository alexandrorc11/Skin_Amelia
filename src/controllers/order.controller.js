const orderService = require('../services/order.service');

// mismo patron que todos los controllers: try catch y status claro (ver auth.controller.js)

// cliente
exports.checkout = async (req, res, next) => {
  try {
    res.status(201).json(orderService.checkout(req.user.id, req.data.body));
  } catch (error) {
    next(error);
  }
};

exports.listMine = async (req, res, next) => {
  try {
    res.status(200).json(orderService.listMine(req.user.id));
  } catch (error) {
    next(error);
  }
};

exports.getMine = async (req, res, next) => {
  try {
    res.status(200).json(orderService.getMine(req.user.id, req.data.params.id));
  } catch (error) {
    next(error);
  }
};

// administradora
exports.listAll = async (req, res, next) => {
  try {
    res.status(200).json(orderService.listAll(req.data.query));
  } catch (error) {
    next(error);
  }
};

exports.changeStatus = async (req, res, next) => {
  try {
    res.status(200).json(orderService.changeStatus(req.data.params.id, req.data.body.status));
  } catch (error) {
    next(error);
  }
};
