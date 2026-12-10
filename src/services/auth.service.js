const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const clientModel = require('../models/client.model');
const adminModel = require('../models/admin.model');

// hash falso para que si el correo no existe igual hagamos una comparacion
// asi el tiempo de respuesta es parecido y no se puede adivinar que correos existen
const DUMMY_HASH = bcrypt.hashSync('contrasena-que-no-se-usa-1', env.bcryptRounds);

// es el mismo error para correo malo y para contrasena mala
const wrongCredentials = () => new AppError(401, 'Correo o contraseña incorrectos');

// esto bloquea la cuenta un rato despues de 5 intentos fallidos seguidos (hu-02 y rs-07)
// se guarda en memoria porque el diccionario de datos no tiene columnas para esto
// por eso se borra si el servidor se reinicia y tambien cuenta correos que no existen
// asi nadie puede saber que correos estan registrados
const failures = new Map();

function checkLock(email) {
  const entry = failures.get(email);
  if (entry && entry.lockedUntil > Date.now()) {
    throw new AppError(429, `Tu cuenta está bloqueada por intentos fallidos. Intenta de nuevo en ${env.accountLockMinutes} minutos`);
  }
}

function registerFailure(email) {
  const previous = failures.get(email);
  // si la cuenta estuvo bloqueada y ya paso el tiempo se empieza a contar desde cero
  const count = previous && !previous.lockedUntil ? previous.count + 1 : 1;
  const locked = count >= env.accountLockAttempts;
  failures.set(email, {
    count: locked ? 0 : count,
    lockedUntil: locked ? Date.now() + env.accountLockMinutes * 60 * 1000 : 0
  });
}

// esto es solo para las pruebas
const resetLocks = () => failures.clear();

async function registerClient({ name, email, phone, password }) {
  // el correo no se puede repetir ni entre clientes ni con la administradora
  if (clientModel.findByEmail(email) || adminModel.findByEmail(email)) {
    throw new AppError(409, 'El correo ya está registrado. Inicia sesión.');
  }
  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  const id = clientModel.create({ name, email, phone, passwordHash });
  return { id, name, email, phone };
}

async function login({ email, password }) {
  checkLock(email);
  // primero buscamos entre los clientes y si no esta buscamos entre las administradoras
  let role = 'client';
  let account = clientModel.findByEmail(email);
  if (!account) {
    role = 'admin';
    account = adminModel.findByEmail(email);
  }
  if (!account) {
    await bcrypt.compare(password, DUMMY_HASH);
    registerFailure(email);
    throw wrongCredentials();
  }

  const isCorrect = await bcrypt.compare(password, account.passwordHash);
  if (!isCorrect) {
    registerFailure(email);
    throw wrongCredentials();
  }
  failures.delete(email);

  // el token lleva el rol y el id de la cuenta (subject) y se vence solo
  const token = jwt.sign({ role }, env.jwtSecret, {
    algorithm: 'HS256',
    subject: String(account.id),
    expiresIn: env.jwtExpiresIn
  });
  return { token, role, user: { id: account.id, name: account.name, email: account.email } };
}

// esto crea la administradora inicial con las variables de entorno
// asi no hay contrasenas escritas en el codigo
async function createInitialAdmin() {
  if (!env.adminEmail || !env.adminPassword) return false;
  if (adminModel.findByEmail(env.adminEmail)) return false;
  const passwordHash = await bcrypt.hash(env.adminPassword, env.bcryptRounds);
  adminModel.create({ name: env.adminName, email: env.adminEmail, passwordHash });
  return true;
}

module.exports = { registerClient, login, createInitialAdmin, resetLocks };
