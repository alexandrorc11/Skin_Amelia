const authService = require('../services/auth.service');

// el controller solo recibe la peticion y arma la respuesta
// la logica esta en el service

exports.register = async (req, res) => {
  const client = await authService.registerClient(req.data.body);
  res.status(201).json(client);
};

exports.login = async (req, res) => {
  res.json(await authService.login(req.data.body));
};

exports.profile = (req, res) => {
  res.json(req.user);
};
