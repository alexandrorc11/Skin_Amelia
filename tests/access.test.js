// tabla de acceso: cada ruta de admin debe pedir sesion (401) y rol admin (403)
const { api, resetDb, auth, clientToken, adminToken } = require('./helpers');

const ADMIN_ROUTES = [
  ['get', '/api/admin/products'],
  ['post', '/api/admin/products'],
  ['put', '/api/admin/products/1'],
  ['patch', '/api/admin/products/1/status'],
  ['post', '/api/admin/categories'],
  ['put', '/api/admin/categories/1'],
  ['post', '/api/admin/brands'],
  ['put', '/api/admin/brands/1'],
  ['get', '/api/admin/orders'],
  ['patch', '/api/admin/orders/1/status'],
  ['get', '/api/admin/inventory'],
  ['patch', '/api/admin/products/1/stock'],
  ['get', '/api/admin/reports/sales']
];

// rutas solo de clientes porque la administradora no compra
const CLIENT_ROUTES = [
  ['get', '/api/cart'],
  ['post', '/api/cart/items'],
  ['put', '/api/cart/items/1'],
  ['delete', '/api/cart/items/1'],
  ['get', '/api/orders'],
  ['post', '/api/orders'],
  ['get', '/api/orders/1'],
  ['post', '/api/products/1/reviews']
];

let client;
let admin;

beforeEach(async () => {
  resetDb();
  client = await clientToken();
  admin = await adminToken();
});

describe.each(ADMIN_ROUTES)('%s %s', (method, route) => {
  test('sin sesion da 401', async () => {
    expect((await api()[method](route).send({})).status).toBe(401);
  });

  test('con sesion de cliente da 403', async () => {
    expect((await api()[method](route).set(auth(client)).send({})).status).toBe(403);
  });

  // con datos vacios va a dar 400 o 404 pero nunca 401 ni 403
  test('con sesion de admin no la rechazan por permisos', async () => {
    const res = await api()[method](route).set(auth(admin)).send({});
    expect([401, 403]).not.toContain(res.status);
  });
});

describe.each(CLIENT_ROUTES)('cliente %s %s', (method, route) => {
  test('sin sesion da 401', async () => {
    expect((await api()[method](route).send({})).status).toBe(401);
  });

  test('con sesion de admin da 403', async () => {
    expect((await api()[method](route).set(auth(admin)).send({})).status).toBe(403);
  });

  test('con sesion de cliente no la rechazan por permisos', async () => {
    const res = await api()[method](route).set(auth(client)).send({});
    expect([401, 403]).not.toContain(res.status);
  });
});

describe('rutas publicas', () => {
  test.each(['/api/products', '/api/products/featured', '/api/categories', '/api/brands'])('%s no pide sesion', async (route) => {
    expect((await api().get(route)).status).toBe(200);
  });
});
