const AppError = require('../utils/AppError');

// valida body query o params con un esquema de zod
// si todo esta bien deja los datos limpios en req.data
// si algo falla responde 400 con la lista de campos incorrectos
module.exports = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      campo: issue.path.join('.') || source,
      mensaje: issue.message
    }));
    return next(new AppError(400, 'Datos inválidos', details));
  }
  req.data = { ...(req.data || {}), [source]: result.data };
  next();
};
