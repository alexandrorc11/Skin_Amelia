const { api, resetDb, clientToken, adminToken, auth, validProduct, baseCatalog } = require('./helpers');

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
    const res = await create(validProduct(ids.idCategoria, ids.idMarca));
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      nombre: 'Limpiador facial suave',
      precio: 250,
      tipoPielRecomendado: 'seca',
      activo: true,
      categoria: 'Limpiadores',
      marca: 'Marca Demo'
    });
  });

  test('sin sesion responde 401', async () => {
    const res = await api().post('/api/admin/products').send(validProduct(ids.idCategoria, ids.idMarca));
    expect(res.status).toBe(401);
  });

  test('un cliente recibe 403', async () => {
    const token = await clientToken();
    const res = await api().post('/api/admin/products').set(auth(token)).send(validProduct(ids.idCategoria, ids.idMarca));
    expect(res.status).toBe(403);
  });

  test('con datos incompletos responde 400 y dice los campos', async () => {
    const res = await create({ nombre: 'Solo nombre' });
    expect(res.status).toBe(400);
    const fields = res.body.detalles.map((d) => d.campo);
    expect(fields).toEqual(expect.arrayContaining(['precio', 'ingredientes', 'tipoPielRecomendado', 'idCategoria', 'idMarca']));
  });

  test.each([
    ['precio cero', { precio: 0 }],
    ['precio negativo', { precio: -5 }],
    ['precio como texto', { precio: '250' }],
    ['stock negativo', { stock: -1 }],
    ['stock con decimales', { stock: 1.5 }],
    ['tipo de piel invalido', { tipoPielRecomendado: 'escamosa' }],
    ['nombre muy largo', { nombre: 'x'.repeat(121) }]
  ])('rechaza %s con 400', async (_name, change) => {
    const res = await create(validProduct(ids.idCategoria, ids.idMarca, change));
    expect(res.status).toBe(400);
  });

  test('rechaza campos que no existen (por ejemplo activo)', async () => {
    const res = await create(validProduct(ids.idCategoria, ids.idMarca, { activo: false }));
    expect(res.status).toBe(400);
  });

  test('rechaza una categoria o marca que no existe', async () => {
    expect((await create(validProduct(999, ids.idMarca))).status).toBe(400);
    expect((await create(validProduct(ids.idCategoria, 999))).status).toBe(400);
  });
});

describe('hu-15 editar producto', () => {
  test('actualiza los datos', async () => {
    const created = await create(validProduct(ids.idCategoria, ids.idMarca));
    const id = created.body.idProducto;
    const res = await api().put(`/api/admin/products/${id}`).set(auth(admin))
      .send(validProduct(ids.idCategoria, ids.idMarca, { nombre: 'Nuevo nombre', precio: 300, stock: 3 }));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ nombre: 'Nuevo nombre', precio: 300, stock: 3 });
  });

  test('un producto que no existe responde 404', async () => {
    const res = await api().put('/api/admin/products/999').set(auth(admin)).send(validProduct(ids.idCategoria, ids.idMarca));
    expect(res.status).toBe(404);
  });
});

describe('hu-16 dar de baja y reactivar', () => {
  test('desactiva un producto y desaparece del catalogo publico', async () => {
    const created = await create(validProduct(ids.idCategoria, ids.idMarca));
    const id = created.body.idProducto;
    const res = await api().patch(`/api/admin/products/${id}/status`).set(auth(admin)).send({ activo: false });
    expect(res.status).toBe(200);
    expect(res.body.activo).toBe(false);
    expect((await api().get(`/api/products/${id}`)).status).toBe(404);
    // la administradora si lo sigue viendo
    const adminList = await api().get('/api/admin/products').set(auth(admin));
    expect(adminList.body.total).toBe(1);
  });

  test('un valor que no es booleano responde 400', async () => {
    const created = await create(validProduct(ids.idCategoria, ids.idMarca));
    const res = await api().patch(`/api/admin/products/${created.body.idProducto}/status`).set(auth(admin)).send({ activo: 'si' });
    expect(res.status).toBe(400);
  });
});

describe('hu-17 categorias y marcas', () => {
  test.each(['categories', 'brands'])('crea y edita en %s', async (kind) => {
    const created = await api().post(`/api/admin/${kind}`).set(auth(admin)).send({ nombre: 'Nueva' });
    expect(created.status).toBe(201);
    const edited = await api().put(`/api/admin/${kind}/${created.body.id}`).set(auth(admin)).send({ nombre: 'Editada' });
    expect(edited.status).toBe(200);
    expect(edited.body.nombre).toBe('Editada');
  });

  test('un nombre repetido (sin importar mayusculas) responde 409', async () => {
    await api().post('/api/admin/brands').set(auth(admin)).send({ nombre: 'Marca X' });
    const res = await api().post('/api/admin/brands').set(auth(admin)).send({ nombre: 'marca x' });
    expect(res.status).toBe(409);
  });

  test('editar algo que no existe responde 404', async () => {
    const res = await api().put('/api/admin/categories/999').set(auth(admin)).send({ nombre: 'Algo' });
    expect(res.status).toBe(404);
  });
});
