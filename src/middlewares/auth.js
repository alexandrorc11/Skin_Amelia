const jwt = require('jsonwebtoken');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const { cliente, administrador } = require('../models/account.model');

// segun el rol del token se busca en una tabla o en la otra
const MODELS = { cliente, admin: administrador };

// autenticacion: pide un token bearer valido y que la cuenta todavia exista
function authenticate(req, res, next) {
  const [type, token] = (req.headers.authorization || '').split(' ');
  if (type !== 'Bearer' || !token) return next(new AppError(401, 'Debes iniciar sesión'));

  let payload;
  try {
    // se fija el algoritmo para que no acepten tokens sin firma
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    return next(new AppError(401, 'Token inválido o vencido'));
  }

  const model = MODELS[payload.rol];
  const account = model && model.findById(Number(payload.sub));
  if (!account) return next(new AppError(401, 'Token inválido o vencido'));

  req.user = { id: account.id, rol: payload.rol, nombre: account.nombre, correo: account.correo };
  next();
}

// autorizacion: deja pasar solo si el usuario tiene el rol pedido
const onlyRole = (rol) => (req, res, next) =>
  req.user && req.user.rol === rol
    ? next()
    : next(new AppError(403, 'No tienes permiso para hacer esto'));

module.exports = { authenticate, onlyAdmin: onlyRole('admin') };
