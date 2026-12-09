const { getDb } = require('../src/config/db');
const productModel = require('../src/models/product.model');
const { api, resetDb, auth, clientToken, adminToken, baseCatalog, insertProduct, OTHER_CLIENT } = require('./helpers');

let token;
let ids;
let serumId;
let creamId;

beforeEach(async () => {
  resetDb();
  token = await clientToken();
  ids = baseCatalog();
  serumId = insertProduct(ids.categoryId, ids.brandId, { name: 'Serum', price: 300, stock: 5 });
  creamId = insertProduct(ids.categoryId, ids.brandId, { name: 'Crema', price: 250.5, stock: 2 });
});

const cart = () => api().get('/api/cart').set(auth(token));
const add = (productId, quantity) => api().post('/api/cart/items').set(auth(token)).send({ productId, quantity });

describe('hu-07 carrito de compra', () => {
  test('un carrito nuevo esta vacio y sin costo de envio', async () => {
    const res = await cart();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ items: [], subtotal: 0, shipping: 0, total: 0 });
  });

  test('agregar responde 201 y calcula subtotal envio y total en el servidor', async () => {
    const res = await add(serumId, 2);
    expect(res.status).toBe(201);
    expect(res.body.items[0]).toMatchObject({ productId: serumId, quantity: 2, subtotal: 600, available: true });
    expect(res.body).toMatchObject({ subtotal: 600, shipping: 99, total: 699 });
  });

  test('desde 899 pesos el envio es gratis', async () => {
    await add(serumId, 2);
    const res = await add(creamId, 2);
    expect(res.body).toMatchObject({ subtotal: 1101, shipping: 0, total: 1101 });
  });

  test('agregar el mismo producto suma la cantidad', async () => {
    await add(serumId, 1);
    const res = await add(serumId, 2);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].quantity).toBe(3);
  });

  test('si no se manda cantidad se agrega una pieza', async () => {
    const res = await api().post('/api/cart/items').set(auth(token)).send({ productId: serumId });
    expect(res.body.items[0].quantity).toBe(1);
  });

  test('cambiar la cantidad recalcula y quitar deja el carrito vacio', async () => {
    await add(serumId, 1);
    const changed = await api().put(`/api/cart/items/${serumId}`).set(auth(token)).send({ quantity: 4 });
    expect(changed.status).toBe(200);
    expect(changed.body.subtotal).toBe(1200);

    const removed = await api().delete(`/api/cart/items/${serumId}`).set(auth(token));
    expect(removed.status).toBe(200);
    expect(removed.body.items).toEqual([]);
  });

  test('no se puede pedir mas de lo que hay en existencia', async () => {
    const res = await add(creamId, 3);
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/2 piezas/);
    await add(creamId, 2);
    expect((await api().put(`/api/cart/items/${creamId}`).set(auth(token)).send({ quantity: 5 })).status).toBe(409);
  });

  test('un producto agotado o dado de baja no se agrega', async () => {
    getDb().prepare('UPDATE Producto SET stock = 0 WHERE idProducto = ?').run(creamId);
    expect((await add(creamId, 1)).body.error).toMatch(/agotado/);
    productModel.setActive(serumId, false);
    expect((await add(serumId, 1)).status).toBe(404);
    expect((await add(9999, 1)).status).toBe(404);
  });

  test('si un producto del carrito se da de baja se marca como no disponible', async () => {
    await add(serumId, 1);
    productModel.setActive(serumId, false);
    expect((await cart()).body.items[0].available).toBe(false);
  });

  test('cambiar o quitar un producto que no esta en el carrito da 404', async () => {
    expect((await api().put(`/api/cart/items/${serumId}`).set(auth(token)).send({ quantity: 1 })).status).toBe(404);
    expect((await api().delete(`/api/cart/items/${serumId}`).set(auth(token))).status).toBe(404);
  });

  test.each([
    ['cantidad cero', { quantity: 0 }],
    ['cantidad negativa', { quantity: -1 }],
    ['cantidad con decimales', { quantity: 1.5 }],
    ['campos extra como el precio', { quantity: 1, price: 1 }]
  ])('rechaza %s con 400', async (_title, body) => {
    const res = await api().post('/api/cart/items').set(auth(token)).send({ productId: serumId, ...body });
    expect(res.status).toBe(400);
  });

  test('cada cliente ve solo su carrito', async () => {
    await add(serumId, 1);
    const other = await clientToken(OTHER_CLIENT);
    expect((await api().get('/api/cart').set(auth(other))).body.items).toEqual([]);
  });

  test('sin sesion da 401 y la administradora no tiene carrito (403)', async () => {
    expect((await api().get('/api/cart')).status).toBe(401);
    const admin = await adminToken();
    expect((await api().get('/api/cart').set(auth(admin))).status).toBe(403);
  });
});

// el diccionario de datos guarda Carrito.total y DetalleCarrito.subtotal en la base
describe('totales guardados en la base', () => {
  const saved = () => ({
    total: getDb().prepare('SELECT total FROM Carrito').get().total,
    lines: getDb().prepare('SELECT subtotal FROM DetalleCarrito ORDER BY idDetalleCarrito').all().map((r) => r.subtotal)
  });

  test('al agregar y cambiar se guardan el subtotal de cada renglon y el total', async () => {
    await add(serumId, 2);
    await add(creamId, 1);
    expect(saved()).toEqual({ total: 850.5, lines: [600, 250.5] });
    await api().delete(`/api/cart/items/${serumId}`).set(auth(token));
    expect(saved()).toEqual({ total: 250.5, lines: [250.5] });
  });

  test('si el precio del producto cambia el carrito se recalcula al leerlo', async () => {
    await add(serumId, 1);
    getDb().prepare('UPDATE Producto SET precio = 350 WHERE idProducto = ?').run(serumId);
    expect((await cart()).body.subtotal).toBe(350);
    expect(saved()).toEqual({ total: 350, lines: [350] });
  });
});
