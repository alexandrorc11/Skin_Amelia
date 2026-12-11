const { getDb } = require('../src/config/db');
const { api, resetDb, auth, clientToken, adminToken, baseCatalog, insertProduct, OTHER_CLIENT, buy } = require('./helpers');

let admin;
let ids;

beforeEach(async () => {
  resetDb();
  admin = await adminToken();
  ids = baseCatalog();
});

const today = () => new Date().toISOString().slice(0, 10);

describe('cu-11 inventario', () => {
  test('lista las existencias y marca las bajas (5 o menos)', async () => {
    insertProduct(ids.categoryId, ids.brandId, { name: 'Poco', stock: 2 });
    insertProduct(ids.categoryId, ids.brandId, { name: 'Mucho', stock: 40 });
    const res = await api().get('/api/admin/inventory').set(auth(admin));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ lowStockLimit: 5, lowStockCount: 1 });
    expect(res.body.items.map((i) => [i.name, i.lowStock])).toEqual([['Poco', true], ['Mucho', false]]);
  });

  test('la administradora ajusta la existencia de un producto', async () => {
    const id = insertProduct(ids.categoryId, ids.brandId, { stock: 2 });
    const res = await api().patch(`/api/admin/products/${id}/stock`).set(auth(admin)).send({ stock: 30 });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id, stock: 30, lowStock: false });
  });

  test('la existencia nunca puede ser negativa y un producto que no existe da 404', async () => {
    const id = insertProduct(ids.categoryId, ids.brandId);
    expect((await api().patch(`/api/admin/products/${id}/stock`).set(auth(admin)).send({ stock: -1 })).status).toBe(400);
    expect((await api().patch('/api/admin/products/9999/stock').set(auth(admin)).send({ stock: 3 })).status).toBe(404);
  });

  test('al pagar un pedido la existencia baja sola', async () => {
    const id = insertProduct(ids.categoryId, ids.brandId, { stock: 6 });
    await buy(await clientToken(), id, 2);
    const res = await api().get('/api/admin/inventory').set(auth(admin));
    expect(res.body.items[0]).toMatchObject({ stock: 4, lowStock: true });
  });
});

describe('cu-13 reportes de ventas', () => {
  test('sin ventas en el periodo todo sale en cero', async () => {
    const res = await api().get('/api/admin/reports/sales').set(auth(admin));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ orders: 0, totalSales: 0, averageTicket: 0, topProducts: [] });
  });

  test('suma ventas, cuenta pedidos y arma el ranking por piezas vendidas', async () => {
    const serum = insertProduct(ids.categoryId, ids.brandId, { name: 'Serum', price: 300, stock: 50 });
    const crema = insertProduct(ids.categoryId, ids.brandId, { name: 'Crema', price: 1000, stock: 50 });
    const ana = await clientToken();
    const bety = await clientToken(OTHER_CLIENT);
    await buy(ana, serum, 3); // 900 con envio gratis
    await buy(bety, crema, 1); // 1000 con envio gratis

    const res = await api().get(`/api/admin/reports/sales?from=${today()}&to=${today()}`).set(auth(admin));
    expect(res.body).toMatchObject({ orders: 2, totalSales: 1900, averageTicket: 950 });
    expect(res.body.topProducts).toEqual([
      { id: serum, name: 'Serum', units: 3, revenue: 900 },
      { id: crema, name: 'Crema', units: 1, revenue: 1000 }
    ]);
  });

  test('los pedidos fuera del periodo no cuentan', async () => {
    const serum = insertProduct(ids.categoryId, ids.brandId, { stock: 50 });
    await buy(await clientToken(), serum, 1);
    getDb().prepare("UPDATE Pedido SET fecha = '2025-01-15'").run();
    const res = await api().get('/api/admin/reports/sales?from=2026-01-01&to=2026-12-31').set(auth(admin));
    expect(res.body.orders).toBe(0);
    const old = await api().get('/api/admin/reports/sales?from=2025-01-01&to=2025-01-31').set(auth(admin));
    expect(old.body.orders).toBe(1);
  });

  test('rechaza fechas mal escritas o un periodo al reves', async () => {
    expect((await api().get('/api/admin/reports/sales?from=15-01-2025').set(auth(admin))).status).toBe(400);
    expect((await api().get('/api/admin/reports/sales?from=2026-02-01&to=2026-01-01').set(auth(admin))).status).toBe(400);
  });
});
