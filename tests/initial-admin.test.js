const { resetDb } = require('../src/config/db');

beforeEach(() => resetDb());

describe('administradora inicial con variables de entorno', () => {
  // se recarga el modulo para que lea las variables nuevas
  const load = (correo, contrasena) => {
    jest.resetModules();
    process.env.ADMIN_CORREO = correo;
    process.env.ADMIN_CONTRASENA = contrasena;
    return require('../src/services/auth.service');
  };

  afterEach(() => {
    delete process.env.ADMIN_CORREO;
    delete process.env.ADMIN_CONTRASENA;
  });

  test('no crea nada si las variables estan vacias', async () => {
    const service = load('', '');
    expect(await service.createInitialAdmin()).toBe(false);
  });

  test('crea la cuenta con hash y no la repite al reiniciar', async () => {
    const service = load('Admin@Example.com', 'ClaveInicial1');
    expect(await service.createInitialAdmin()).toBe(true);
    expect(await service.createInitialAdmin()).toBe(false);
    const { getDb } = require('../src/config/db');
    const rows = getDb().prepare('SELECT correo, contrasena FROM Administrador').all();
    expect(rows).toHaveLength(1);
    expect(rows[0].correo).toBe('admin@example.com');
    expect(rows[0].contrasena).not.toContain('ClaveInicial1');
  });
});
