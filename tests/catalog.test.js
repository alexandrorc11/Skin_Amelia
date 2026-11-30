const { api, resetDb } = require('./helpers');
const products = require('../src/models/product.model');
const { categoria, marca } = require('../src/models/lookup.model');

let ids;

beforeEach(() => {
  resetDb();
  ids = { limpiadores: categoria.create('Limpiadores'), serums: categoria.create('Serums'), a: marca.create('Marca A'), b: marca.create('Marca B') };
  const add = (nombre, precio, tipo, idCategoria, idMarca) =>
    products.create({ nombre, precio, ingredientes: 'Agua', tipoPielRecomendado: tipo, stock: 5, idCategoria, idMarca });
  add('Limpiador suave', 200, 'seca', ids.limpiadores, ids.a);
  add('Gel de grasa', 150, 'grasa', ids.limpiadores, ids.b);
  add('Serum vitamina C', 450, 'todas', ids.serums, ids.a);
});

describe('hu-03 hu-05 hu-06 catalogo publico', () => {
  test('lista los productos sin iniciar sesion', async () => {
    const res = await api().get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(3);
    expect(res.body.items[0]).toHaveProperty('categoria');
  });

  test('busca por nombre', async () => {
    const res = await api().get('/api/products?q=serum');
    expect(res.body.items.map((p) => p.nombre)).toEqual(['Serum vitamina C']);
  });

  test('busca por nombre de marca', async () => {
    const res = await api().get('/api/products?q=Marca B');
    expect(res.body.total).toBe(1);
  });

  test('filtra por tipo de piel e incluye los de todas las pieles', async () => {
    const res = await api().get('/api/products?tipoPiel=grasa');
    expect(res.body.items.map((p) => p.nombre).sort()).toEqual(['Gel de grasa', 'Serum vitamina C']);
  });

  test('filtra por categoria y por marca', async () => {
    const res = await api().get(`/api/products?idCategoria=${ids.limpiadores}&idMarca=${ids.a}`);
    expect(res.body.items.map((p) => p.nombre)).toEqual(['Limpiador suave']);
  });

  test('filtra por rango de precio', async () => {
    const res = await api().get('/api/products?precioMin=180&precioMax=300');
    expect(res.body.items.map((p) => p.nombre)).toEqual(['Limpiador suave']);
  });

  test('pagina los resultados', async () => {
    const res = await api().get('/api/products?limit=2&page=2');
    expect(res.body.items).toHaveLength(1);
    expect(res.body.totalPages).toBe(2);
  });

  test('un texto sin resultados regresa lista vacia con 200', async () => {
    const res = await api().get('/api/products?q=zzzz');
    expect(res.status).toBe(200);
    expect(res.body.items).toEqual([]);
  });

  test('un texto con el signo porcentaje se rechaza', async () => {
    const res = await api().get('/api/products?q=%25');
    expect(res.status).toBe(400);
  });

  test('un intento de inyeccion sql se rechaza', async () => {
    const res = await api().get("/api/products?q=' OR 1=1 --");
    expect(res.status).toBe(400);
  });

  test.each([
    ['tipo de piel invalido', 'tipoPiel=escamosa'],
    ['precio minimo mayor que el maximo', 'precioMin=500&precioMax=100'],
    ['pagina cero', 'page=0'],
    ['limite muy grande', 'limit=500']
  ])('rechaza %s con 400', async (_name, query) => {
    expect((await api().get(`/api/products?${query}`)).status).toBe(400);
  });

  test('no muestra productos dados de baja', async () => {
    products.setActive(1, false);
    const list = await api().get('/api/products');
    expect(list.body.total).toBe(2);
    expect((await api().get('/api/products/1')).status).toBe(404);
  });
});

describe('hu-04 detalle del producto', () => {
  test('regresa el detalle con 200', async () => {
    const res = await api().get('/api/products/1');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ nombre: 'Limpiador suave', categoria: 'Limpiadores', marca: 'Marca A' });
  });

  test('un producto que no existe responde 404', async () => {
    expect((await api().get('/api/products/999')).status).toBe(404);
  });

  test('un id que no es numero responde 400', async () => {
    expect((await api().get('/api/products/abc')).status).toBe(400);
  });
});

describe('categorias y marcas publicas', () => {
  test.each(['/api/categories', '/api/brands'])('%s no pide sesion', async (route) => {
    const res = await api().get(route);
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
  });
});
