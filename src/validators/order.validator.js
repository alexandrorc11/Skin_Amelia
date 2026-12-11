const { z, text } = require('./common.validator');

const ORDER_STATUSES = ['preparacion', 'enviado', 'entregado'];

// datos del checkout. el total no viene del navegador: lo calcula el servidor (riesgo de manipular totales)
// el numero de tarjeta se usa solo para el pago simulado y no se guarda (rs-09)
const checkout = z.object({
  address: text(10, 300),
  cardHolder: text(3, 100),
  cardNumber: z.string()
    .transform((value) => value.replace(/[\s-]/g, ''))
    .pipe(z.string().regex(/^\d{13,19}$/, 'El número de tarjeta debe tener de 13 a 19 dígitos'))
}).strict();

const orderStatus = z.object({ status: z.enum(ORDER_STATUSES) }).strict();

const orderFilters = z.object({ status: z.enum(ORDER_STATUSES).optional() });

module.exports = { checkout, orderStatus, orderFilters, ORDER_STATUSES };
