const { getDb } = require('../src/config/db');
const { api, resetDb, baseCatalog, insertProduct } = require('./helpers');

let ids;
let otherCategoryId;
let otherBrandId;

// los productos se crean directo en la base para que estos tests no dependan de las rutas de admin
beforeEach(() => {
  resetDb();
  ids = baseCatalog();
  otherCategoryId = require('../src/models/category.model').create('Serums');
  otherBrandId = require('../src/models/brand.model').create('Otra Marca');

  insertProduct(ids.categoryId, ids.brandId, { name: 'Limpiador espumoso', price: 150, skinTypes: ['grasa'] });
  insertProduct(ids.categoryId, ids.brandId, { name: 'Limpiador cremoso', price: 300, skinTypes: ['seca'] });
  insertProduct(otherCategoryId, otherBrandId, { name: 'Serum de vitamina C', price: 500, skinTypes: ['todas'] });
  const hiddenId = insertProduct(otherCategoryId, otherBrandId, { name: 'Serum oculto', price: 100 });
  require('../src/models/product.model').setActive(hiddenId, false);
});

const names = (res) => res.body.items.map((p) => p.name);

describe('hu-03 hu-04 hu-05 hu-06 catalogo publico', () => {
  test('lista solo productos activos ordenados por nombre con precio marca y categoria', async () => {
    const res = await api().get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(3);
    expect(names(res)).toEqual(['Limpiador cremoso', 'Limpiador espumoso', 'Serum de vitamina C']);
    expect(res.body.items[0]).toEqual(expect.objectContaining({ price: 300, brand: expect.any(Object), category: expect.any(Object) }));
  });

  test('el detalle muestra ingredientes tipos de piel y stock', async () => {
    const list = await api().get('/api/products?q=cremoso');
    const res = await api().get(`/api/products/${list.body.items[0].id}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual(expect.objectContaining({
      ingredients: expect.any(String), skinTypes: ['seca'], stock: 10
    }));
  });

  test('el detalle de un producto que no existe da 404', async () => {
    expect((await api().get('/api/products/9999')).status).toBe(404);
  });

  test('busca por nombre marca y categoria sin importar mayusculas', async () => {
    expect((await api().get('/api/products?q=LIMPIADOR')).body.total).toBe(2);
    expect((await api().get('/api/products?q=otra marca')).body.total).toBe(1);
    expect((await api().get('/api/products?q=serums')).body.total).toBe(1);
  });

  test('una busqueda sin resultados da lista vacia con 200', async () => {
    const res = await api().get('/api/products?q=inexistente');
    expect(res.status).toBe(200);
    expect(res.body.items).toEqual([]);
  });

  test('rechaza caracteres peligrosos con 400 y la tabla sigue igual', async () => {
    const res = await api().get('/api/products').query({ q: "'; DROP TABLE Producto; --" });
    expect(res.status).toBe(400);
    expect(getDb().prepare('SELECT COUNT(*) n FROM Producto').get().n).toBe(4);
  });

  test('un texto con comillas pero sin caracteres peligrosos se trata como texto y no como sql', async () => {
    const res = await api().get('/api/products').query({ q: "' OR 1 OR '" });
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(0); // si fuera inyeccion saldria todo el catalogo
  });

  test('los comodines % y _ no se aceptan', async () => {
    expect((await api().get('/api/products').query({ q: 'Limpiador_espumoso' })).status).toBe(400);
    expect((await api().get('/api/products').query({ q: '%' })).status).toBe(400);
  });

  test('filtra por tipo de piel e incluye los de todas las pieles', async () => {
    const res = await api().get('/api/products?skinType=grasa');
    expect(names(res)).toEqual(['Limpiador espumoso', 'Serum de vitamina C']);
  });

  test('filtra por precio categoria y marca', async () => {
    expect(names(await api().get('/api/products?minPrice=200&maxPrice=400'))).toEqual(['Limpiador cremoso']);
    expect((await api().get(`/api/products?categoryId=${ids.categoryId}`)).body.total).toBe(2);
    expect((await api().get(`/api/products?brandId=${ids.brandId}`)).body.total).toBe(2);
  });

  test('combina varios filtros y todos se cumplen', async () => {
    const res = await api().get(`/api/products?categoryId=${ids.categoryId}&skinType=seca&maxPrice=350&q=limpiador`);
    expect(names(res)).toEqual(['Limpiador cremoso']);
  });

  test('rechaza filtros no validos con 400', async () => {
    expect((await api().get('/api/products?minPrice=500&maxPrice=100')).status).toBe(400);
    expect((await api().get('/api/products?skinType=escamosa')).status).toBe(400);
    expect((await api().get('/api/products?minPrice=-5')).status).toBe(400);
    expect((await api().get('/api/products?limit=1000')).status).toBe(400);
  });

  test('pagina los resultados', async () => {
    const page1 = await api().get('/api/products?limit=2&page=1');
    const page2 = await api().get('/api/products?limit=2&page=2');
    expect(page1.body.items).toHaveLength(2);
    expect(page2.body.items).toHaveLength(1);
    expect(page1.body.totalPages).toBe(2);
  });

  test('las listas de categorias y marcas son publicas', async () => {
    expect((await api().get('/api/categories')).body.map((c) => c.name)).toEqual(['Limpiadores', 'Serums']);
    expect((await api().get('/api/brands')).body.map((b) => b.name)).toEqual(['Marca Demo', 'Otra Marca']);
  });
});
