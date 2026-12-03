const { api, resetDb, auth, clientToken, adminToken, baseCatalog } = require('./helpers');

let admin;

beforeEach(async () => {
  resetDb();
  admin = await adminToken();
  baseCatalog();
});

describe('hu-17 categorias y marcas', () => {
  test('crea y edita categorias y el nombre no se repite sin importar mayusculas', async () => {
    const duplicate = await api().post('/api/admin/categories').set(auth(admin)).send({ name: 'limpiadores' });
    expect(duplicate.status).toBe(409);

    const created = await api().post('/api/admin/categories').set(auth(admin)).send({ name: 'Serums' });
    expect(created.status).toBe(201);

    const edited = await api().put(`/api/admin/categories/${created.body.id}`).set(auth(admin)).send({ name: 'Cremas' });
    expect(edited.body.name).toBe('Cremas');

    const list = await api().get('/api/categories');
    expect(list.body.map((c) => c.name)).toEqual(expect.arrayContaining(['Limpiadores', 'Cremas']));
  });

  test('crea y edita marcas y editar una que no existe da 404', async () => {
    const created = await api().post('/api/admin/brands').set(auth(admin)).send({ name: 'Otra Marca' });
    expect(created.status).toBe(201);
    expect((await api().get('/api/brands')).body).toHaveLength(2);
    expect((await api().put('/api/admin/brands/9999').set(auth(admin)).send({ name: 'Xy Zeta' })).status).toBe(404);
  });

  test('un nombre vacio o con campos extra da 400', async () => {
    expect((await api().post('/api/admin/brands').set(auth(admin)).send({ name: ' ' })).status).toBe(400);
    expect((await api().post('/api/admin/brands').set(auth(admin)).send({ name: 'Marca Nueva', id: 5 })).status).toBe(400);
  });

  test('un cliente no puede crear categorias ni marcas', async () => {
    const client = await clientToken();
    expect((await api().post('/api/admin/categories').set(auth(client)).send({ name: 'Hack' })).status).toBe(403);
    expect((await api().post('/api/admin/brands').set(auth(client)).send({ name: 'Hack' })).status).toBe(403);
  });
});
