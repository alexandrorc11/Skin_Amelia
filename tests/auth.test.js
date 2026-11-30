const jwt = require('jsonwebtoken');
const request = require('supertest');
const { createApp } = require('../src/app');
const { getDb } = require('../src/config/db');
const { api, resetDb, CLIENT, registerClient, adminToken, auth } = require('./helpers');

beforeEach(() => resetDb());

describe('hu-01 registro de cliente', () => {
  test('registra un cliente valido y no muestra la contraseña ni el hash', async () => {
    const res = await registerClient();
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ nombre: CLIENT.nombre, correo: CLIENT.correo });
    expect(JSON.stringify(res.body)).not.toMatch(/contrasena|hash/i);
  });

  test('guarda la contraseña como hash y nunca en texto plano', async () => {
    await registerClient();
    const row = getDb().prepare('SELECT contrasena FROM Cliente WHERE correo = ?').get(CLIENT.correo);
    expect(row.contrasena).not.toContain(CLIENT.contrasena);
    // los hash de bcrypt empiezan con $2
    expect(row.contrasena.startsWith('$2')).toBe(true);
  });

  test('pasa el correo a minusculas', async () => {
    const res = await registerClient({ ...CLIENT, correo: '  ANA@Example.COM ' });
    expect(res.status).toBe(201);
    expect(res.body.correo).toBe('ana@example.com');
  });

  test('rechaza un correo repetido con 409', async () => {
    await registerClient();
    const res = await registerClient();
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/inicia sesión/i);
  });

  test.each([
    ['correo invalido', { correo: 'no-es-correo' }, 'correo'],
    ['contraseña corta', { contrasena: 'Ab1' }, 'contrasena'],
    ['contraseña sin numero', { contrasena: 'SoloLetrasAqui' }, 'contrasena'],
    ['contraseña sin letra', { contrasena: '1234567890' }, 'contrasena'],
    ['nombre vacio', { nombre: ' ' }, 'nombre'],
    ['telefono invalido', { telefono: 'abc' }, 'telefono']
  ])('rechaza %s con 400 y dice cual campo falla', async (_name, change, field) => {
    const res = await registerClient({ ...CLIENT, ...change });
    expect(res.status).toBe(400);
    expect(res.body.detalles.map((d) => d.campo)).toContain(field);
  });

  test('rechaza campos que no existen (nadie se puede poner rol admin)', async () => {
    const res = await registerClient({ ...CLIENT, rol: 'admin' });
    expect(res.status).toBe(400);
  });
});

describe('hu-02 inicio de sesion', () => {
  const login = (data) => api().post('/api/auth/login').send(data);

  test('con datos correctos regresa token y rol cliente', async () => {
    await registerClient();
    const res = await login({ correo: CLIENT.correo, contrasena: CLIENT.contrasena });
    expect(res.status).toBe(200);
    expect(res.body.rol).toBe('cliente');
    const payload = jwt.decode(res.body.token);
    // el token tiene que expirar
    expect(payload.exp).toBeGreaterThan(payload.iat);
  });

  test('contraseña incorrecta y correo inexistente dan el mismo 401', async () => {
    await registerClient();
    const a = await login({ correo: CLIENT.correo, contrasena: 'Incorrecta1' });
    const b = await login({ correo: 'nadie@example.com', contrasena: 'Incorrecta1' });
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body.error).toBe(b.body.error);
  });

  test('sin contraseña responde 400', async () => {
    const res = await login({ correo: CLIENT.correo });
    expect(res.status).toBe(400);
  });

  test('la administradora entra con rol admin', async () => {
    const token = await adminToken();
    const res = await api().get('/api/auth/profile').set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.rol).toBe('admin');
  });

  test('bloquea la ip despues de varios intentos fallidos (rs-07)', async () => {
    const limited = createApp({ loginLimit: 3 });
    await registerClient();
    const bad = { correo: CLIENT.correo, contrasena: 'Incorrecta1' };
    for (let i = 0; i < 3; i++) expect((await request(limited).post('/api/auth/login').send(bad)).status).toBe(401);
    expect((await request(limited).post('/api/auth/login').send(bad)).status).toBe(429);
  });

  test('los inicios de sesion correctos no cuentan para el bloqueo', async () => {
    const limited = createApp({ loginLimit: 2 });
    await registerClient();
    const good = { correo: CLIENT.correo, contrasena: CLIENT.contrasena };
    for (let i = 0; i < 5; i++) expect((await request(limited).post('/api/auth/login').send(good)).status).toBe(200);
  });
});

describe('autenticacion con token', () => {
  test('perfil sin token responde 401', async () => {
    expect((await api().get('/api/auth/profile')).status).toBe(401);
  });

  test('perfil con token falso responde 401', async () => {
    expect((await api().get('/api/auth/profile').set(auth('abc.def.ghi'))).status).toBe(401);
  });

  test('perfil con un esquema distinto a bearer responde 401', async () => {
    expect((await api().get('/api/auth/profile').set('Authorization', 'Basic abc')).status).toBe(401);
  });

  test('un token vencido responde 401', async () => {
    await registerClient();
    const expired = jwt.sign({ rol: 'cliente' }, process.env.JWT_SECRET, { subject: '1', expiresIn: -10 });
    expect((await api().get('/api/auth/profile').set(auth(expired))).status).toBe(401);
  });

  test('un token firmado con otra llave responde 401', async () => {
    await registerClient();
    const fake = jwt.sign({ rol: 'cliente' }, 'otra-llave-distinta-0123456789-abcdef', { subject: '1' });
    expect((await api().get('/api/auth/profile').set(auth(fake))).status).toBe(401);
  });

  test('un token sin firma (alg none) responde 401', async () => {
    const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const unsigned = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: '1', rol: 'admin' })}.`;
    expect((await api().get('/api/auth/profile').set(auth(unsigned))).status).toBe(401);
  });

  test('un token de una cuenta que ya no existe responde 401', async () => {
    const ghost = jwt.sign({ rol: 'cliente' }, process.env.JWT_SECRET, { subject: '999' });
    expect((await api().get('/api/auth/profile').set(auth(ghost))).status).toBe(401);
  });
});
