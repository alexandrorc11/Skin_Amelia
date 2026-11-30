const authService = require('../services/auth.service');

// express 5 manda solo los errores de funciones async al manejador de errores
// por eso no necesitamos try catch ni una funcion extra para async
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
