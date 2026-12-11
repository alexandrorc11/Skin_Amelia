const productModel = require('../src/models/product.model');
const { api, resetDb, auth, clientToken, adminToken, baseCatalog, insertProduct, OTHER_CLIENT, buy } = require('./helpers');

let token;
let productId;

beforeEach(async () => {
  resetDb();
  token = await clientToken();
  const ids = baseCatalog();
  productId = insertProduct(ids.categoryId, ids.brandId, { name: 'Serum', price: 300, stock: 10 });
});

const review = (who, body) => api().post(`/api/products/${productId}/reviews`).set(auth(who)).send(body);

describe('hu-12 calificar un producto comprado', () => {
  test('quien lo compro puede calificarlo con comentario y responde 201', async () => {
    await buy(token, productId);
    const res = await review(token, { rating: 5, comment: 'Me encantó' });
    expect(res.status).toBe(201);
    expect(res.body.items[0]).toMatchObject({ rating: 5, comment: 'Me encantó', clientName: 'Ana Prueba' });
  });

  test('el comentario es opcional', async () => {
    await buy(token, productId);
    const res = await review(token, { rating: 4 });
    expect(res.status).toBe(201);
    expect(res.body.items[0].comment).toBeNull();
  });

  test('si no lo compro da 403', async () => {
    const res = await review(token, { rating: 5 });
    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/compraste/);
  });

  test('solo una resena por producto (409)', async () => {
    await buy(token, productId);
    await review(token, { rating: 5 });
    expect((await review(token, { rating: 1 })).status).toBe(409);
  });

  test.each([
    ['calificacion 0', { rating: 0 }],
    ['calificacion 6', { rating: 6 }],
    ['calificacion con decimales', { rating: 4.5 }],
    ['sin calificacion', { comment: 'hola' }],
    ['comentario muy largo', { rating: 5, comment: 'x'.repeat(501) }]
  ])('rechaza %s con 400', async (_title, body) => {
    await buy(token, productId);
    expect((await review(token, body)).status).toBe(400);
  });

  test('sin sesion da 401 y la administradora no puede calificar (403)', async () => {
    expect((await api().post(`/api/products/${productId}/reviews`).send({ rating: 5 })).status).toBe(401);
    const admin = await adminToken();
    expect((await review(admin, { rating: 5 })).status).toBe(403);
  });

  test('un producto dado de baja o que no existe da 404', async () => {
    productModel.setActive(productId, false);
    expect((await api().get(`/api/products/${productId}/reviews`)).status).toBe(404);
    expect((await api().get('/api/products/9999/reviews')).status).toBe(404);
  });
});

describe('hu-13 promedio de calificaciones', () => {
  test('sin resenas el promedio es null para mostrar "sin calificaciones"', async () => {
    const res = await api().get(`/api/products/${productId}/reviews`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ average: null, count: 0, items: [] });
    expect((await api().get(`/api/products/${productId}`)).body).toMatchObject({ rating: null, reviewCount: 0 });
  });

  test('el promedio se actualiza con cada resena y tiene un decimal', async () => {
    const other = await clientToken(OTHER_CLIENT);
    await buy(token, productId);
    await buy(other, productId);
    await review(token, { rating: 5 });
    const res = await review(other, { rating: 4 });
    expect(res.body).toMatchObject({ average: 4.5, count: 2 });

    // el catalogo tambien muestra el promedio y cuantas resenas tiene
    const list = await api().get('/api/products');
    expect(list.body.items[0]).toMatchObject({ rating: 4.5, reviewCount: 2 });
  });

  test('ver las resenas es publico y no muestra el correo de nadie', async () => {
    await buy(token, productId);
    await review(token, { rating: 3 });
    const res = await api().get(`/api/products/${productId}/reviews`);
    expect(JSON.stringify(res.body)).not.toMatch(/@/);
  });
});
