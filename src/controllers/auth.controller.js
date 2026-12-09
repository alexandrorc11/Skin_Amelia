const authService = require('../services/auth.service');

// el controller solo recibe la peticion y arma la respuesta. la logica esta en el service
// correccion del profe: cada funcion va dentro de try catch porque son promesas
// y un error sin atrapar podria tirar el programa. si sale bien respondemos 200 o 201
// y si algo falla el error se manda con next al errorHandler
// el errorHandler responde 400 401 404 o 409 si es un error nuestro y 500 si no lo esperabamos

exports.register = async (req, res, next) => {
  try {
    const client = await authService.registerClient(req.data.body);
    res.status(201).json(client);
  } catch (error) {
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const session = await authService.login(req.data.body);
    res.status(200).json(session);
  } catch (error) {
    next(error);
  }
};

exports.profile = async (req, res, next) => {
  try {
    res.status(200).json(req.user);
  } catch (error) {
    next(error);
  }
};
