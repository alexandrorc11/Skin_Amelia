const { resetDb } = require('./helpers');
const { seedDemo } = require('../src/config/seed');
const { api } = require('./helpers');

beforeEach(() => resetDb());

describe('productos de ejemplo (seed)', () => {
  test('carga los productos cuando la base esta vacia', async () => {
    expect(seedDemo()).toBe(7);
    const res = await api().get('/api/products?limit=50');
    expect(res.body.total).toBe(7);
  });

  test('no repite los productos si ya existen', () => {
    seedDemo();
    expect(seedDemo()).toBe(0);
  });
});
