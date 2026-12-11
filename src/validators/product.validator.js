const { z, text } = require('./common.validator');

const SKIN_TYPES = ['seca', 'grasa', 'mixta', 'normal', 'sensible', 'todas'];
// beneficios para filtrar (hu-06). salen de lo que dijeron las entrevistas
const BENEFITS = ['hidratacion', 'antiedad', 'control-grasa', 'antimanchas', 'proteccion-solar', 'calmante', 'limpieza'];

// datos para crear o editar un producto. activo no va aqui porque
// se cambia con su propia ruta
const product = z.object({
  name: text(2, 120),
  price: z.number().positive().max(1000000),
  ingredients: text(2, 2000),
  skinTypes: z.array(z.enum(SKIN_TYPES)).min(1).max(SKIN_TYPES.length),
  // modo de uso y beneficios (rf-01 y hu-04)
  usage: text(2, 1000),
  benefits: z.array(z.enum(BENEFITS)).min(1).max(BENEFITS.length),
  stock: z.number().int().min(0).max(100000).default(0),
  categoryId: z.number().int().positive(),
  brandId: z.number().int().positive()
}).strict();

const productStatus = z.object({ active: z.boolean() }).strict();

// la busqueda solo acepta letras numeros espacios y unos pocos signos
// asi rechazamos comodines de like y intentos de inyeccion
const searchText = z.string().trim().max(100)
  .regex(/^[\p{L}\p{N}\s.,'-]*$/u, 'La búsqueda tiene caracteres no permitidos');

// filtros del catalogo. vienen en la url asi que usamos coerce para pasarlos a numero
const productFilters = z.object({
  q: searchText.optional(),
  skinType: z.enum(SKIN_TYPES).optional(),
  benefit: z.enum(BENEFITS).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  brandId: z.coerce.number().int().positive().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12)
}).refine((d) => d.minPrice === undefined || d.maxPrice === undefined || d.minPrice <= d.maxPrice, {
  message: 'El precio mínimo no puede ser mayor que el máximo',
  path: ['minPrice']
});

module.exports = { product, productStatus, productFilters, BENEFITS };
