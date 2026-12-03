// tabla de acceso. cada ruta de admin debe pedir sesion (401) y rol admin (403)
const { api, resetDb, auth, clientToken, adminToken } = require('./helpers');

const ADMIN_ROUTES = [
  ['get', '/api/admin/products'],
  ['post', '/api/admin/products'],
  ['put', '/api/admin/products/1'],
  ['patch', '/api/admin/products/1/status'],
  ['post', '/api/admin/categories'],
  ['put', '/api/admin/categories/1'],
  ['post', '/api/admin/brands'],
  ['put', '/api/admin/brands/1']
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

describe('rutas publicas', () => {
  test.each(['/api/products', '/api/categories', '/api/brands'])('%s no pide sesion', async (route) => {
    expect((await api().get(route)).status).toBe(200);
  });
});
