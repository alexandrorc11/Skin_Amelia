const { getDb } = require('../src/config/db');
const { api, resetDb, auth, clientToken, adminToken, baseCatalog, validProduct } = require('./helpers');

let admin;
let ids;

beforeEach(async () => {
  resetDb();
  admin = await adminToken();
  ids = baseCatalog();
});

const create = (data) => api().post('/api/admin/products').set(auth(admin)).send(data);

describe('hu-14 registrar producto', () => {
  test('crea un producto completo y responde 201', async () => {
    const res = await create(validProduct(ids.categoryId, ids.brandId));
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      name: 'Limpiador facial suave',
      price: 250,
      skinTypes: ['seca', 'sensible'],
      active: true,
      category: { name: 'Limpiadores' },
      brand: { name: 'Marca Demo' }
    });
  });

  test('con datos incompletos da 400 y dice los campos', async () => {
    const res = await create({ name: 'Solo nombre' });
    expect(res.status).toBe(400);
    const fields = res.body.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['price', 'ingredients', 'skinTypes', 'categoryId', 'brandId']));
  });

  test.each([
    ['precio cero', { price: 0 }],
    ['precio negativo', { price: -5 }],
    ['precio como texto', { price: '250' }],
    ['stock negativo', { stock: -1 }],
    ['stock con decimales', { stock: 1.5 }],
    ['tipo de piel no valido', { skinTypes: ['escamosa'] }],
    ['tipos de piel vacio', { skinTypes: [] }],
    ['nombre muy largo', { name: 'x'.repeat(121) }]
  ])('rechaza %s con 400', async (_title, change) => {
    const res = await create(validProduct(ids.categoryId, ids.brandId, change));
    expect(res.status).toBe(400);
  });

  test('rechaza campos que el cliente no debe controlar (id y active)', async () => {
    const res = await create(validProduct(ids.categoryId, ids.brandId, { id: 99, active: false }));
    expect(res.status).toBe(400);
  });

  test('rechaza una categoria o marca que no existe con 400', async () => {
    expect((await create(validProduct(9999, ids.brandId))).status).toBe(400);
    expect((await create(validProduct(ids.categoryId, 9999))).status).toBe(400);
  });

  test('el panel de admin lista todos los productos', async () => {
    await create(validProduct(ids.categoryId, ids.brandId));
    const res = await api().get('/api/admin/products').set(auth(admin));
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
  });
});

describe('hu-15 y hu-16 editar y dar de baja', () => {
  test('edita un producto y el cambio se ve en el catalogo', async () => {
    const { body: product } = await create(validProduct(ids.categoryId, ids.brandId));
    const res = await api().put(`/api/admin/products/${product.id}`).set(auth(admin))
      .send(validProduct(ids.categoryId, ids.brandId, { price: 300, name: 'Limpiador renovado' }));
    expect(res.status).toBe(200);
    const detail = await api().get(`/api/products/${product.id}`);
    expect(detail.body).toMatchObject({ name: 'Limpiador renovado', price: 300 });
  });

  test('editar un producto que no existe da 404', async () => {
    const res = await api().put('/api/admin/products/9999').set(auth(admin)).send(validProduct(ids.categoryId, ids.brandId));
    expect(res.status).toBe(404);
  });

  test('un id que no es numero da 400', async () => {
    const res = await api().put('/api/admin/products/abc').set(auth(admin)).send(validProduct(ids.categoryId, ids.brandId));
    expect(res.status).toBe(400);
  });

  test('dar de baja lo oculta al publico pero se queda en la base', async () => {
    const { body: product } = await create(validProduct(ids.categoryId, ids.brandId));
    const res = await api().patch(`/api/admin/products/${product.id}/status`).set(auth(admin)).send({ active: false });
    expect(res.status).toBe(200);
    expect(res.body.active).toBe(false);

    expect((await api().get(`/api/products/${product.id}`)).status).toBe(404);
    expect((await api().get('/api/products')).body.total).toBe(0);
    expect((await api().get('/api/admin/products').set(auth(admin))).body.total).toBe(1);
    expect(getDb().prepare('SELECT COUNT(*) n FROM Producto').get().n).toBe(1);
  });

  test('un producto dado de baja se puede reactivar', async () => {
    const { body: product } = await create(validProduct(ids.categoryId, ids.brandId));
    await api().patch(`/api/admin/products/${product.id}/status`).set(auth(admin)).send({ active: false });
    await api().patch(`/api/admin/products/${product.id}/status`).set(auth(admin)).send({ active: true });
    expect((await api().get(`/api/products/${product.id}`)).status).toBe(200);
  });

  test('cambiar el estado de un producto que no existe da 404 y un valor que no es booleano da 400', async () => {
    expect((await api().patch('/api/admin/products/9999/status').set(auth(admin)).send({ active: false })).status).toBe(404);
    const { body: product } = await create(validProduct(ids.categoryId, ids.brandId));
    expect((await api().patch(`/api/admin/products/${product.id}/status`).set(auth(admin)).send({ active: 'no' })).status).toBe(400);
  });
});

describe('un cliente no puede administrar productos', () => {
  test('recibe 403', async () => {
    const client = await clientToken();
    const res = await api().post('/api/admin/products').set(auth(client)).send(validProduct(ids.categoryId, ids.brandId));
    expect(res.status).toBe(403);
  });
});
