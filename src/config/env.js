// carga las variables del archivo .env si existe
require('dotenv').config({ quiet: true });
const path = require('path');

const NODE_ENV = process.env.NODE_ENV || 'development';

// solo la llave del token (jwt secret) es critica: sin ella no se pueden firmar tokens de forma segura
// por eso es la unica que hace tronar la app. las demas tienen valor por defecto
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  throw new Error('Falta la variable de entorno JWT_SECRET. Revisa el archivo .env.example');
}
if (NODE_ENV === 'production' && jwtSecret.length < 32) {
  throw new Error('JWT_SECRET debe tener al menos 32 caracteres en produccion');
}

module.exports = {
  NODE_ENV,
  isTest: NODE_ENV === 'test',
  port: Number(process.env.PORT) || 3000,
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '2h',
  dbPath: process.env.DB_PATH || path.join(__dirname, '../../data/skin_amelia.db'),
  corsOrigins: (process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
  adminNombre: process.env.ADMIN_NOMBRE || 'Administradora',
  adminCorreo: (process.env.ADMIN_CORREO || '').trim().toLowerCase(),
  adminContrasena: process.env.ADMIN_CONTRASENA || '',
  // si es true al arrancar se cargan productos de ejemplo cuando la base esta vacia
  seedDemo: process.env.SEED_DEMO === 'true',
  // en pruebas se usan menos rondas para que bcrypt no haga lentos los tests
  bcryptRounds: NODE_ENV === 'test' ? 4 : 12,
  // limite de intentos fallidos de login por ip cada 15 minutos
  rateLimitLogin: Number(process.env.RATE_LIMIT_LOGIN) || 5,
  rateLimitGeneral: Number(process.env.RATE_LIMIT_GENERAL) || 300
};
