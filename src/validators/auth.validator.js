const { z, text } = require('./common.validator');

const strongPassword = z.string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres')
  .max(72, 'La contraseña no puede tener más de 72 caracteres')
  .regex(/[A-Za-z]/, 'La contraseña debe tener al menos una letra')
  .regex(/[0-9]/, 'La contraseña debe tener al menos un número');

// strict() rechaza campos que no esperamos (por ejemplo que alguien mande rol: admin)
const register = z.object({
  nombre: text(2, 100),
  correo: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  telefono: z.string().trim().regex(/^[0-9+\-\s]{7,15}$/, 'Teléfono inválido').optional(),
  contrasena: strongPassword
}).strict();

const login = z.object({
  correo: z.string().trim().toLowerCase().max(254),
  contrasena: z.string().min(1).max(72)
}).strict();

module.exports = { register, login };
