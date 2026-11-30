const { z, text } = require('./common.validator');

// mismos valores que el check de la tabla producto
const SKIN_TYPES = ['seca', 'grasa', 'mixta', 'normal', 'sensible', 'todas'];

const product = z.object({
  nombre: text(2, 120),
  precio: z.number().positive().max(1000000),
  ingredientes: text(2, 2000),
  tipoPielRecomendado: z.enum(SKIN_TYPES),
  stock: z.number().int().min(0).max(100000).default(0),
  idCategoria: z.number().int().positive(),
  idMarca: z.number().int().positive()
}).strict();

const productStatus = z.object({ activo: z.boolean() }).strict();

const lookupName = z.object({ nombre: text(2, 80) }).strict();

// busqueda: solo letras numeros espacios punto coma apostrofe y guion
const searchText = z.string().trim().max(100)
  .regex(/^[\p{L}\p{N}\s.,'-]*$/u, 'La búsqueda tiene caracteres no permitidos');

const listQuery = z.object({
  q: searchText.optional(),
  tipoPiel: z.enum(SKIN_TYPES).optional(),
  idCategoria: z.coerce.number().int().positive().optional(),
  idMarca: z.coerce.number().int().positive().optional(),
  precioMin: z.coerce.number().min(0).optional(),
  precioMax: z.coerce.number().min(0).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12)
}).refine((d) => d.precioMin === undefined || d.precioMax === undefined || d.precioMin <= d.precioMax, {
  message: 'precioMin no puede ser mayor que precioMax',
  path: ['precioMin']
});

module.exports = { product, productStatus, lookupName, listQuery, SKIN_TYPES };
