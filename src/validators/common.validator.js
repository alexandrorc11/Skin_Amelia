const { z } = require('zod');

// mensajes de zod en espanol
z.config(z.locales.es());

// texto sin espacios de mas al inicio y al final con largo minimo y maximo
const text = (min, max) => z.string().trim().min(min).max(max);

// id que viene en la url (/products/5). llega como texto y se pasa a numero
const idParam = z.object({ id: z.coerce.number().int().positive() });

module.exports = { z, text, idParam };
