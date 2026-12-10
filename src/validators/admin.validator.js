const { z } = require('./common.validator');

// el stock nunca puede quedar abajo de cero (regla del diagrama)
const stock = z.object({ stock: z.number().int().min(0).max(100000) }).strict();

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Usa el formato aaaa-mm-dd');

// periodo del reporte y las dos fechas son opcionales
const reportPeriod = z.object({ from: date.optional(), to: date.optional() })
  .refine((d) => !d.from || !d.to || d.from <= d.to, {
    message: 'La fecha inicial no puede ser después de la final',
    path: ['from']
  });

module.exports = { stock, reportPeriod };
