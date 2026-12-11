const { z } = require('./common.validator');

// la cantidad siempre es un entero mayor a cero (regla del diagrama)
const quantity = z.number().int().min(1).max(99);

const addItem = z.object({
  productId: z.number().int().positive(),
  quantity: quantity.default(1)
}).strict();

const updateItem = z.object({ quantity }).strict();

// el producto viene en la url (/api/cart/items/5)
const productParam = z.object({ productId: z.coerce.number().int().positive() });

module.exports = { addItem, updateItem, productParam };
