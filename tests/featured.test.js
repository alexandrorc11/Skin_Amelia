const productModel = require('../src/models/product.model');
const { api, resetDb, auth, clientToken, baseCatalog, insertProduct, OTHER_CLIENT, buy } = require('./helpers');

let ids;

beforeEach(() => {
  resetDb();
  ids = baseCatalog();
});

const featured = () => api().get('/api/products/featured');

describe('hu-03 productos destacados', () => {
  test('sin ventas ni resenas las dos listas salen vacias', async () => {
    const res = await featured();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ topSellers: [], topRated: [] });
  });

  test('ordena por piezas vendidas y por mejor calificacion', async () => {
    const a = insertProduct(ids.categoryId, ids.brandId, { name: 'Producto A', stock: 50 });
    const b = insertProduct(ids.categoryId, ids.brandId, { name: 'Producto B', stock: 50 });
    insertProduct(ids.categoryId, ids.brandId, { name: 'Producto sin ventas', stock: 50 });

    const ana = await clientToken();
    const bety = await clientToken(OTHER_CLIENT);
    await buy(ana, a, 1);
    await buy(bety, b, 3);
    await api().post(`/api/products/${a}/reviews`).set(auth(ana)).send({ rating: 5 });
    await api().post(`/api/products/${b}/reviews`).set(auth(bety)).send({ rating: 3 });

    const res = await featured();
    expect(res.body.topSellers.map((p) => [p.name, p.sold])).toEqual([['Producto B', 3], ['Producto A', 1]]);
    expect(res.body.topRated.map((p) => [p.name, p.rating])).toEqual([['Producto A', 5], ['Producto B', 3]]);
  });

  test('un producto dado de baja no se destaca', async () => {
    const a = insertProduct(ids.categoryId, ids.brandId, { name: 'Producto A', stock: 50 });
    await buy(await clientToken(), a, 1);
    productModel.setActive(a, false);
    expect((await featured()).body.topSellers).toEqual([]);
  });
});
