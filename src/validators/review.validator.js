const { z } = require('./common.validator');

// la calificacion es un entero de 1 a 5 y el comentario es opcional (hu-12)
const review = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(500).optional()
}).strict();

module.exports = { review };
