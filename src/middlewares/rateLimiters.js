const rateLimit = require('express-rate-limit');

// los dos limitadores son iguales y solo cambian el limite y el mensaje
const create = (limit, message, extra = {}) => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: message },
  ...extra
});

module.exports = {
  generalLimiter: (limit) => create(limit, 'Demasiadas solicitudes. Intenta más tarde'),
  // en el login solo cuentan los intentos fallidos. asi una persona que entra bien
  // nunca se queda bloqueada pero quien adivina contrasenas si
  loginLimiter: (limit) => create(limit, 'Demasiados intentos fallidos. Intenta más tarde', { skipSuccessfulRequests: true })
};
