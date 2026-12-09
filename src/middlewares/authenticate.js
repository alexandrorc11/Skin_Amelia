const jwt = require('jsonwebtoken');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const clientModel = require('../models/client.model');
const adminModel = require('../models/admin.model');

// el rol viene dentro del token y con eso sabemos en que tabla buscar
const MODELS_BY_ROLE = { client: clientModel, admin: adminModel };

// revisa que venga un token bearer valido y que la cuenta todavia exista
function authenticate(req, res, next) {
  const [type, token] = (req.headers.authorization || '').split(' ');
  if (type !== 'Bearer' || !token) return next(new AppError(401, 'Debes iniciar sesión'));

  let payload;
  try {
    // solo aceptamos hs256 para que no puedan mandar un token sin firma
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    return next(new AppError(401, 'Token no válido o vencido'));
  }

  const model = MODELS_BY_ROLE[payload.role];
  const account = model && model.findById(Number(payload.sub));
  if (!account) return next(new AppError(401, 'Token no válido o vencido'));

  req.user = { id: account.id, role: payload.role, name: account.name, email: account.email };
  next();
}

// deja pasar solo a la administradora. va despues de authenticate
function adminOnly(req, res, next) {
  if (req.user && req.user.role === 'admin') return next();
  next(new AppError(403, 'No tienes permiso para hacer esto'));
}

// deja pasar solo a clientes. la administradora no tiene carrito ni pedidos
function clientOnly(req, res, next) {
  if (req.user && req.user.role === 'client') return next();
  next(new AppError(403, 'Esta acción es solo para clientes'));
}

module.exports = { authenticate, adminOnly, clientOnly };
