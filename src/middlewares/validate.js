const AppError = require('../utils/AppError');

// revisa body query o params con un esquema de zod
// si todo esta bien deja los datos limpios en req.data
// si algo falla responde 400 con la lista de campos malos
module.exports = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || source,
      message: issue.message
    }));
    return next(new AppError(400, 'Datos no válidos', details));
  }
  req.data = { ...(req.data || {}), [source]: result.data };
  next();
};
