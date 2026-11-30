// revisa que la app truene solo cuando falta la variable critica
describe('variables de entorno', () => {
  const loadEnv = () => {
    jest.resetModules();
    return () => require('../src/config/env');
  };

  afterEach(() => {
    process.env.JWT_SECRET = 'secreto-solo-para-pruebas-automaticas-0123456789';
    process.env.NODE_ENV = 'test';
  });

  test('truena si falta jwt_secret (variable critica)', () => {
    delete process.env.JWT_SECRET;
    expect(loadEnv()).toThrow(/JWT_SECRET/);
  });

  test('no truena si faltan las variables que no son criticas', () => {
    delete process.env.PORT;
    delete process.env.ADMIN_EMAIL;
    delete process.env.CORS_ORIGINS;
    const env = loadEnv()();
    expect(env.port).toBe(3000);
    expect(env.corsOrigins).toEqual([]);
  });

  test('en produccion truena si la llave es muy corta', () => {
    process.env.NODE_ENV = 'production';
    process.env.JWT_SECRET = 'corta';
    expect(loadEnv()).toThrow(/32/);
  });
});
