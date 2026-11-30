const { z } = require('zod');

// mensajes de validacion de zod en espanol
z.config(z.locales.es());

// texto sin espacios de mas y con largo minimo y maximo
const text = (min, max) => z.string().trim().min(min).max(max);

// id que llega por la url (siempre llega como texto asi que se convierte a numero)
const idParam = z.object({ id: z.coerce.number().int().positive() });

module.exports = { z, text, idParam };
