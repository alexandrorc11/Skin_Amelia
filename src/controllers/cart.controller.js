const cartService = require('../services/cart.service');

// el cliente siempre es el de la sesion (req.user.id). asi nadie puede ver el carrito de otro (rs-05)
// mismo patron que todos los controllers: try catch y status claro (ver auth.controller.js)

exports.get = async (req, res, next) => {
  try {
    res.status(200).json(cartService.getCart(req.user.id));
  } catch (error) {
    next(error);
  }
};

exports.addItem = async (req, res, next) => {
  try {
    res.status(201).json(cartService.addItem(req.user.id, req.data.body));
  } catch (error) {
    next(error);
  }
};

exports.updateItem = async (req, res, next) => {
  try {
    const cart = cartService.updateItem(req.user.id, req.data.params.productId, req.data.body.quantity);
    res.status(200).json(cart);
  } catch (error) {
    next(error);
  }
};

exports.removeItem = async (req, res, next) => {
  try {
    res.status(200).json(cartService.removeItem(req.user.id, req.data.params.productId));
  } catch (error) {
    next(error);
  }
};
