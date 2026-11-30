// prueba que la app truena solo cuando falta la variable critica (la llave del token)
const loadEnv = () => {
  jest.resetModules();
  return () => require('../src/config/env');
};

describe('variables de entorno', () => {
  const saved = { ...process.env };
  afterEach(() => {
    process.env = { ...saved };
  });

  test('truena si falta JWT_SECRET (variable critica)', () => {
    delete process.env.JWT_SECRET;
    expect(loadEnv()).toThrow(/JWT_SECRET/);
  });

  test('no truena si faltan las variables que no son criticas', () => {
    delete process.env.PORT;
    delete process.env.DB_PATH;
    delete process.env.CORS_ORIGINS;
    delete process.env.ADMIN_CORREO;
    delete process.env.ADMIN_CONTRASENA;
    const env = loadEnv()();
    expect(env.port).toBe(3000);
    expect(env.corsOrigins).toEqual([]);
  });

  test('en produccion exige una llave de al menos 32 caracteres', () => {
    process.env.NODE_ENV = 'production';
    process.env.JWT_SECRET = 'corta';
    expect(loadEnv()).toThrow(/32/);
  });
});
