const AppError = require('../utils/AppError');

function notFound(req, res, next) {
  next(new AppError(404, 'Ruta no encontrada'));
}

// manejador central de errores
// los errores esperados responden con su codigo y los demas responden 500 sin dar detalles
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    const body = { error: err.message };
    if (err.details) body.detalles = err.details;
    return res.status(err.status).json(body);
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El JSON enviado no es válido' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'La solicitud es demasiado grande' });
  }
  if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({ error: 'Ya existe un registro con esos datos' });
  }
  if (typeof err.code === 'string' && err.code.startsWith('SQLITE_CONSTRAINT')) {
    return res.status(400).json({ error: 'Los datos no cumplen las reglas de la base de datos' });
  }
  // el detalle real solo se imprime en el servidor y nunca se manda al cliente
  if (process.env.NODE_ENV !== 'test') console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
}

module.exports = { notFound, errorHandler };
