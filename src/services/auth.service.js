const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const { cliente, administrador } = require('../models/account.model');

// hash falso: si el correo no existe igual hacemos una comparacion
// asi el tiempo de respuesta no revela si una cuenta existe
const FAKE_HASH = bcrypt.hashSync('hash-falso-sin-uso-1', env.bcryptRounds);

const wrongCredentials = () => new AppError(401, 'Correo o contraseña incorrectos');

async function registerClient({ nombre, correo, telefono, contrasena }) {
  if (cliente.findByEmail(correo) || administrador.findByEmail(correo)) {
    throw new AppError(409, 'El correo ya está registrado. Inicia sesión.');
  }
  const contrasenaHash = await bcrypt.hash(contrasena, env.bcryptRounds);
  const id = cliente.create({ nombre, correo, telefono, contrasenaHash });
  return { id, nombre, correo, telefono: telefono ?? null };
}

async function login({ correo, contrasena }) {
  // primero se busca como cliente y si no existe se busca como administradora
  let rol = 'cliente';
  let account = cliente.findByEmail(correo);
  if (!account) {
    rol = 'admin';
    account = administrador.findByEmail(correo);
  }
  if (!account) {
    await bcrypt.compare(contrasena, FAKE_HASH);
    throw wrongCredentials();
  }

  const isCorrect = await bcrypt.compare(contrasena, account.contrasena);
  if (!isCorrect) throw wrongCredentials();

  // el token guarda el rol y el id (subject) y expira solo
  const token = jwt.sign({ rol }, env.jwtSecret, {
    algorithm: 'HS256',
    subject: String(account.id),
    expiresIn: env.jwtExpiresIn
  });
  return { token, rol, usuario: { id: account.id, nombre: account.nombre, correo: account.correo } };
}

// crea la administradora inicial con las variables de entorno (sin claves en el codigo)
async function createInitialAdmin() {
  if (!env.adminCorreo || !env.adminContrasena) return false;
  if (administrador.findByEmail(env.adminCorreo)) return false;
  const contrasenaHash = await bcrypt.hash(env.adminContrasena, env.bcryptRounds);
  administrador.create({ nombre: env.adminNombre, correo: env.adminCorreo, contrasenaHash });
  return true;
}

module.exports = { registerClient, login, createInitialAdmin };
