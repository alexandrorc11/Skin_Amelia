const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const env = require('./config/env');
const { generalLimiter } = require('./middlewares/rateLimiters');
const { notFound, errorHandler } = require('./middlewares/errorHandler');
const authRoutes = require('./routes/auth.routes');
const catalogRoutes = require('./routes/catalog.routes');
const adminRoutes = require('./routes/admin.routes');

// factory method: construye la app en una funcion y no en una variable global
// asi las pruebas pueden crear apps con limites bajos sin tocar las variables de entorno
function createApp(options = {}) {
  const generalLimit = options.generalLimit ?? env.rateLimitGeneral;
  const loginLimit = options.loginLimit ?? env.rateLimitLogin;

  const app = express();
  app.disable('x-powered-by');
  // helmet pone cabeceras de seguridad. se quita upgrade-insecure-requests para poder probar con http en localhost
  app.use(helmet({ contentSecurityPolicy: { directives: { 'upgrade-insecure-requests': null } } }));
  app.use(cors({ origin: env.corsOrigins.length ? env.corsOrigins : false }));
  app.use(express.json({ limit: '10kb' }));

  // el frontend (html css js) vive en la carpeta public y lo sirve esta misma app
  app.use(express.static(path.join(__dirname, '../public')));

  app.use('/api', generalLimiter(generalLimit));
  app.get('/api/health', (req, res) => res.json({ estado: 'ok' }));
  app.use('/api/auth', authRoutes({ loginLimit }));
  app.use('/api/admin', adminRoutes);
  app.use('/api', catalogRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
