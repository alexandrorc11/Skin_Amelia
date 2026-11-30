const rateLimit = require('express-rate-limit');

const WINDOW_MS = 15 * 60 * 1000;

// limite general: frena a quien manda demasiadas solicitudes
const generalLimiter = (limit) => rateLimit({
  windowMs: WINDOW_MS,
  limit,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiadas solicitudes. Intenta más tarde.' }
});

// limite de login: solo cuenta los intentos fallidos (opcion skip successful requests)
// despues de varios fallos esa ip queda bloqueada un rato (fuerza bruta)
const loginLimiter = (limit) => rateLimit({
  windowMs: WINDOW_MS,
  limit,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados intentos fallidos. Intenta más tarde.' }
});

module.exports = { generalLimiter, loginLimiter };
