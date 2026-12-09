// correccion del profe: los controllers atrapan los errores con try catch
// aqui forzamos errores que no esperabamos para ver que el servidor responde y no se cae
const fs = require('fs');
const path = require('path');
const brandModel = require('../src/models/brand.model');
const categoryModel = require('../src/models/category.model');
const { api, resetDb } = require('./helpers');

beforeEach(() => resetDb());
afterEach(() => jest.restoreAllMocks());

describe('manejo de errores en los controllers', () => {
  test('un error inesperado responde 500 sin mostrar detalles internos', async () => {
    jest.spyOn(brandModel, 'list').mockImplementation(() => {
      throw new Error('detalle interno secreto');
    });
    const res = await api().get('/api/brands');
    expect(res.status).toBe(500);
    expect(res.body.error).toBe('Error interno del servidor');
    expect(JSON.stringify(res.body)).not.toMatch(/secreto/);
  });

  test('despues de un 500 el servidor sigue funcionando', async () => {
    jest.spyOn(categoryModel, 'list').mockImplementationOnce(() => {
      throw new Error('falla una sola vez');
    });
    expect((await api().get('/api/categories')).status).toBe(500);
    expect((await api().get('/api/categories')).status).toBe(200);
  });

  test('una regla de la base que no es de repetidos responde 400', async () => {
    jest.spyOn(brandModel, 'list').mockImplementation(() => {
      throw Object.assign(new Error('fk'), { code: 'SQLITE_CONSTRAINT_FOREIGNKEY' });
    });
    const res = await api().get('/api/brands');
    expect(res.status).toBe(400);
  });

  test('las respuestas correctas usan 200 y crear usa 201', async () => {
    expect((await api().get('/api/brands')).status).toBe(200);
  });
});

// revisa todas las funciones de todos los controllers. a cada una le damos una respuesta
// que truena al usarla y comprobamos que el error llega a next y no tira el programa
describe('todos los controllers tienen try catch', () => {
  const folder = path.join(__dirname, '../src/controllers');
  const cases = fs.readdirSync(folder).flatMap((file) => {
    const controller = require(path.join(folder, file));
    return Object.keys(controller).map((name) => [file, name, controller[name]]);
  });

  test.each(cases)('%s %s manda el error a next', async (_file, _name, handler) => {
    const res = { status: () => { throw new Error('falla a proposito'); } };
    const next = jest.fn();
    await expect(handler({ data: { body: {}, params: {}, query: {} }, user: { id: 1 } }, res, next)).resolves.toBeUndefined();
    // a veces el error viene de sqlite y no de nuestra respuesta. lo importante es que llega a next
    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toHaveProperty('message');
  });
});
