const { z, text } = require('./common.validator');

const password = z.string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres')
  .max(72, 'La contraseña no puede tener más de 72 caracteres')
  .regex(/[A-Za-z]/, 'La contraseña debe tener al menos una letra')
  .regex(/[0-9]/, 'La contraseña debe tener al menos un número');

// strict() rechaza campos que no esperamos. asi nadie puede mandar role admin
const register = z.object({
  name: text(2, 100),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  // el telefono es obligatorio porque en el diccionario de datos no acepta nulos
  phone: z.string().trim().regex(/^[0-9+\-\s]{7,15}$/, 'Teléfono no válido'),
  password
}).strict();

// en el login no revisamos las reglas de la contrasena
// porque ya se revisaron al registrarse
const login = z.object({
  email: z.string().trim().toLowerCase().max(254),
  password: z.string().min(1).max(72)
}).strict();

module.exports = { register, login };
