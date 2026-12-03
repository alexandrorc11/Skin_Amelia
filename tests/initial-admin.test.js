const { resetDb } = require('../src/config/db');

beforeEach(() => resetDb());

describe('administradora inicial con variables de entorno', () => {
  // las variables se leen al cargar env.js asi que reiniciamos los modulos en cada caso
  const loadService = (email, password) => {
    jest.resetModules();
    process.env.ADMIN_EMAIL = email;
    process.env.ADMIN_PASSWORD = password;
    return require('../src/services/auth.service');
  };

  afterEach(() => {
    delete process.env.ADMIN_EMAIL;
    delete process.env.ADMIN_PASSWORD;
  });

  test('no crea nada si no hay variables', async () => {
    const service = loadService('', '');
    expect(await service.createInitialAdmin()).toBe(false);
  });

  test('crea la cuenta con hash y no la duplica al reiniciar', async () => {
    const service = loadService('Admin@Example.com', 'ClaveInicial1');
    expect(await service.createInitialAdmin()).toBe(true);
    expect(await service.createInitialAdmin()).toBe(false);

    // al reiniciar los modulos se recargo la base asi que la pedimos otra vez
    const { getDb } = require('../src/config/db');
    const rows = getDb().prepare('SELECT correo, contrasena FROM Administrador').all();
    expect(rows).toHaveLength(1);
    expect(rows[0].correo).toBe('admin@example.com');
    expect(rows[0].contrasena).not.toContain('ClaveInicial1');
  });
});
