// modo de uso y beneficios del producto (rf-01 hu-04 y hu-06)
const { api, resetDb, auth, adminToken, baseCatalog, validProduct, insertProduct } = require('./helpers');

let ids;

beforeEach(() => {
  resetDb();
  ids = baseCatalog();
});

describe('modo de uso y beneficios', () => {
  test('el detalle muestra el modo de uso y los beneficios', async () => {
    const id = insertProduct(ids.categoryId, ids.brandId);
    const res = await api().get(`/api/products/${id}`);
    expect(res.body).toMatchObject({
      usage: 'Aplicar sobre el rostro humedo y enjuagar',
      benefits: ['limpieza', 'hidratacion']
    });
  });

  test('se puede filtrar por beneficio y combinarlo con otros filtros', async () => {
    insertProduct(ids.categoryId, ids.brandId, { name: 'Hidratante', benefits: ['hidratacion'], skinTypes: ['seca'] });
    insertProduct(ids.categoryId, ids.brandId, { name: 'Bloqueador', benefits: ['proteccion-solar'], skinTypes: ['seca'] });
    insertProduct(ids.categoryId, ids.brandId, { name: 'Hidratante grasa', benefits: ['hidratacion'], skinTypes: ['grasa'] });

    const res = await api().get('/api/products?benefit=hidratacion&skinType=seca');
    expect(res.body.items.map((p) => p.name)).toEqual(['Hidratante']);
  });

  test('un beneficio no coincide con parte de otro', async () => {
    insertProduct(ids.categoryId, ids.brandId, { name: 'Solo calmante', benefits: ['calmante'] });
    expect((await api().get('/api/products?benefit=limpieza')).body.items).toEqual([]);
  });

  test('un beneficio que no existe en la lista da 400', async () => {
    expect((await api().get('/api/products?benefit=magia')).status).toBe(400);
  });

  test('la administradora debe mandar modo de uso y al menos un beneficio', async () => {
    const admin = await adminToken();
    const base = validProduct(ids.categoryId, ids.brandId);
    const { usage, ...withoutUsage } = base;
    expect((await api().post('/api/admin/products').set(auth(admin)).send(withoutUsage)).status).toBe(400);
    expect((await api().post('/api/admin/products').set(auth(admin)).send({ ...base, benefits: [] })).status).toBe(400);
    expect((await api().post('/api/admin/products').set(auth(admin)).send(base)).status).toBe(201);
  });

  test('al editar se cambian el modo de uso y los beneficios', async () => {
    const admin = await adminToken();
    const id = insertProduct(ids.categoryId, ids.brandId);
    const res = await api().put(`/api/admin/products/${id}`).set(auth(admin))
      .send(validProduct(ids.categoryId, ids.brandId, { usage: 'Solo de noche', benefits: ['antiedad'] }));
    expect(res.body).toMatchObject({ usage: 'Solo de noche', benefits: ['antiedad'] });
  });
});
