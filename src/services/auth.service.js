const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const clientModel = require('../models/client.model');
const adminModel = require('../models/admin.model');

// hash falso. si el correo no existe igual hacemos una comparacion
// asi el tiempo de respuesta es parecido y no se puede adivinar que correos existen
const DUMMY_HASH = bcrypt.hashSync('contrasena-que-no-se-usa-1', env.bcryptRounds);

// mismo error para correo malo y contrasena mala
const wrongCredentials = () => new AppError(401, 'Correo o contraseña incorrectos');

async function registerClient({ name, email, phone, password }) {
  // el correo no se puede repetir ni entre clientes ni con la administradora
  if (clientModel.findByEmail(email) || adminModel.findByEmail(email)) {
    throw new AppError(409, 'El correo ya está registrado. Inicia sesión.');
  }
  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  const id = clientModel.create({ name, email, phone, passwordHash });
  return { id, name, email, phone: phone ?? null };
}

async function login({ email, password }) {
  // primero buscamos entre clientes y si no esta buscamos entre administradoras
  let role = 'client';
  let account = clientModel.findByEmail(email);
  if (!account) {
    role = 'admin';
    account = adminModel.findByEmail(email);
  }
  if (!account) {
    await bcrypt.compare(password, DUMMY_HASH);
    throw wrongCredentials();
  }

  const isCorrect = await bcrypt.compare(password, account.passwordHash);
  if (!isCorrect) throw wrongCredentials();

  // el token lleva el rol y el id de la cuenta (subject) y se vence solo
  const token = jwt.sign({ role }, env.jwtSecret, {
    algorithm: 'HS256',
    subject: String(account.id),
    expiresIn: env.jwtExpiresIn
  });
  return { token, role, user: { id: account.id, name: account.name, email: account.email } };
}

// crea la administradora inicial con las variables de entorno
// asi no hay contrasenas escritas en el codigo
async function createInitialAdmin() {
  if (!env.adminEmail || !env.adminPassword) return false;
  if (adminModel.findByEmail(env.adminEmail)) return false;
  const passwordHash = await bcrypt.hash(env.adminPassword, env.bcryptRounds);
  adminModel.create({ name: env.adminName, email: env.adminEmail, passwordHash });
  return true;
}

module.exports = { registerClient, login, createInitialAdmin };
