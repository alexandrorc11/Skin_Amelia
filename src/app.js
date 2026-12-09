const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const env = require('./config/env');
const { generalLimiter } = require('./middlewares/rateLimiters');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

// esta funcion es un factory method (una funcion que fabrica la app)
// lo usamos porque los tests necesitan una app con limites distintos
// por ejemplo limite de 3 solicitudes para probar el error 429
// si la app fuera una sola variable global no se podria cambiar eso
// y habria que tocar variables de entorno en cada prueba
function createApp(options = {}) {
  const generalLimit = options.generalLimit ?? env.rateLimitGeneral;
  const loginLimit = options.loginLimit ?? env.rateLimitLogin;

  const app = express();
  app.disable('x-powered-by');
  // helmet pone cabeceras de seguridad. se quita upgrade insecure requests
  // para poder probar con http en localhost
  app.use(helmet({ contentSecurityPolicy: { directives: { 'upgrade-insecure-requests': null } } }));
  app.use(cors({ origin: env.corsOrigins.length ? env.corsOrigins : false }));
  app.use(express.json({ limit: '10kb' }));

  // el frontend (html css y js) vive en la carpeta public y lo sirve esta misma app
  // asi solo hay un servidor que desplegar
  app.use(express.static(path.join(__dirname, '../public')));

  app.use('/api', generalLimiter(generalLimit));

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

  // rutas de cuentas y de administracion. el admin va antes de las rutas publicas
  app.use('/api/auth', require('./routes/auth.routes')({ loginLimit }));
  app.use('/api/admin', require('./routes/admin.routes'));

  // rutas publicas del catalogo
  app.use('/api', require('./routes/products.routes'));
  app.use('/api', require('./routes/categories.routes'));
  app.use('/api', require('./routes/brands.routes'));

  // carrito y pedidos del cliente (piden sesion de cliente)
  app.use('/api/cart', require('./routes/cart.routes'));
  app.use('/api/orders', require('./routes/orders.routes'));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
