require('dotenv').config({ quiet: true });
const path = require('path');

const NODE_ENV = process.env.NODE_ENV || 'development';

// jwt_secret es la unica variable critica. sin ella no se pueden firmar tokens
// y la app quedaria insegura. por eso aqui si dejamos que truene al arrancar
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  throw new Error('Falta la variable JWT_SECRET. Revisa el archivo .env.example');
}
if (NODE_ENV === 'production' && jwtSecret.length < 32) {
  throw new Error('JWT_SECRET debe tener al menos 32 caracteres en produccion');
}

// todas las demas variables tienen un valor por defecto seguro
// asi que si faltan la app arranca igual y no truena
module.exports = {
  NODE_ENV,
  isTest: NODE_ENV === 'test',
  port: Number(process.env.PORT) || 3000,
  jwtSecret,
  // llave para cifrar telefono y direccion (rs-10). si no se pone se deriva de jwt_secret
  dataKey: process.env.DATA_KEY || `datos:${jwtSecret}`,
  // cuantos intentos fallidos seguidos bloquean una cuenta y por cuantos minutos (hu-02 y rs-07)
  accountLockAttempts: 5,
  accountLockMinutes: 15,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '2h',
  dbPath: process.env.DB_PATH || path.join(__dirname, '../../data/skin_amelia.db'),
  corsOrigins: (process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),

  // si es true al arrancar se cargan productos de ejemplo cuando la base esta vacia
  // sirve para la demo en hosting gratis donde la base empieza vacia en cada reinicio
  seedDemo: process.env.SEED_DEMO === 'true',

  // admin inicial: si no se llenan simplemente no se crea
  adminName: process.env.ADMIN_NAME || 'Administradora',
  adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || '',

  // en pruebas bcrypt usa 4 rondas para que los tests no tarden
  bcryptRounds: NODE_ENV === 'test' ? 4 : 12,
  rateLimitGeneral: Number(process.env.RATE_LIMIT_GENERAL) || 300,
  rateLimitLogin: Number(process.env.RATE_LIMIT_LOGIN) || 5
};
