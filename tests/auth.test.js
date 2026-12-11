const jwt = require('jsonwebtoken');
const request = require('supertest');
const { createApp } = require('../src/app');
const { getDb } = require('../src/config/db');
const { api, resetDb, CLIENT, auth, registerClient, clientToken, adminToken } = require('./helpers');

beforeEach(() => resetDb());

describe('hu-01 registro de cliente', () => {
  test('registra un cliente y no regresa la contrasena', async () => {
    const res = await registerClient();
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ name: CLIENT.name, email: CLIENT.email });
    expect(JSON.stringify(res.body)).not.toMatch(/password|hash|contrasena/i);
  });

  test('guarda la contrasena con hash y no en texto plano', async () => {
    await registerClient();
    const row = getDb().prepare('SELECT contrasena FROM Cliente WHERE correo = ?').get(CLIENT.email);
    expect(row.contrasena).not.toContain(CLIENT.password);
    expect(row.contrasena.startsWith('$2')).toBe(true); // asi empiezan los hash de bcrypt
  });

  test('guarda el correo en minusculas', async () => {
    const res = await registerClient({ ...CLIENT, email: '  ANA@Example.COM ' });
    expect(res.status).toBe(201);
    expect(res.body.email).toBe('ana@example.com');
  });

  test('un correo repetido da 409 y pide iniciar sesion', async () => {
    await registerClient();
    const res = await registerClient();
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/inicia sesión/i);
  });

  test.each([
    ['correo no valido', { email: 'no-es-correo' }, 'email'],
    ['contrasena corta', { password: 'Ab1' }, 'password'],
    ['contrasena sin numero', { password: 'SoloLetrasAqui' }, 'password'],
    ['contrasena sin letra', { password: '1234567890' }, 'password'],
    ['nombre vacio', { name: ' ' }, 'name'],
    ['telefono no valido', { phone: 'abc' }, 'phone']
  ])('rechaza %s con 400 y dice cual campo', async (_title, change, field) => {
    const res = await registerClient({ ...CLIENT, ...change });
    expect(res.status).toBe(400);
    expect(res.body.details.map((d) => d.field)).toContain(field);
  });

  test('rechaza campos que no esperamos (nadie se puede registrar como admin)', async () => {
    const res = await registerClient({ ...CLIENT, role: 'admin' });
    expect(res.status).toBe(400);
  });
});

describe('hu-02 inicio de sesion', () => {
  const login = (email, password) => api().post('/api/auth/login').send({ email, password });

  test('con datos correctos da token y rol client', async () => {
    await registerClient();
    const res = await login(CLIENT.email, CLIENT.password);
    expect(res.status).toBe(200);
    expect(res.body.role).toBe('client');
    const payload = jwt.decode(res.body.token);
    expect(payload.exp).toBeGreaterThan(payload.iat); // el token se vence
  });

  test('contrasena mala y correo que no existe dan el mismo 401', async () => {
    await registerClient();
    const wrongPassword = await login(CLIENT.email, 'Incorrecta1');
    const wrongEmail = await login('nadie@example.com', 'Incorrecta1');
    expect(wrongPassword.status).toBe(401);
    expect(wrongEmail.status).toBe(401);
    expect(wrongPassword.body.error).toBe(wrongEmail.body.error);
  });

  test('sin contrasena da 400', async () => {
    const res = await api().post('/api/auth/login').send({ email: CLIENT.email });
    expect(res.status).toBe(400);
  });

  test('la administradora entra con rol admin', async () => {
    const token = await adminToken();
    const res = await api().get('/api/auth/profile').set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.role).toBe('admin');
  });

  // aqui tambien se ve el factory method porque hacemos una app nueva con limite de 3 intentos
  test('limita los intentos de login por ip (429)', async () => {
    const limitedApp = createApp({ loginLimit: 3 });
    const attempt = () => request(limitedApp).post('/api/auth/login').send({ email: 'x@example.com', password: 'Algo1234' });
    for (let i = 0; i < 3; i++) expect((await attempt()).status).toBe(401);
    expect((await attempt()).status).toBe(429);
  });
});

describe('revision del token', () => {
  const profile = (headers) => api().get('/api/auth/profile').set(headers);

  test('sin token da 401', async () => {
    expect((await api().get('/api/auth/profile')).status).toBe(401);
  });

  test('con un token inventado da 401', async () => {
    expect((await profile(auth('abc.def.ghi'))).status).toBe(401);
  });

  test('con un esquema distinto a bearer da 401', async () => {
    expect((await profile({ Authorization: 'Basic abc' })).status).toBe(401);
  });

  test('un token vencido da 401', async () => {
    await registerClient();
    const expired = jwt.sign({ role: 'client' }, process.env.JWT_SECRET, { subject: '1', expiresIn: -10 });
    expect((await profile(auth(expired))).status).toBe(401);
  });

  test('un token firmado con otra llave da 401', async () => {
    await registerClient();
    const fake = jwt.sign({ role: 'client' }, 'otra-llave-distinta-0123456789-abcdef', { subject: '1' });
    expect((await profile(auth(fake))).status).toBe(401);
  });

  test('un token sin firma (alg none) da 401', async () => {
    const encode = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
    const unsigned = `${encode({ alg: 'none', typ: 'JWT' })}.${encode({ sub: '1', role: 'admin' })}.`;
    expect((await profile(auth(unsigned))).status).toBe(401);
  });

  test('un token de una cuenta que ya no existe da 401', async () => {
    const token = await clientToken();
    getDb().prepare('DELETE FROM Cliente').run();
    expect((await profile(auth(token))).status).toBe(401);
  });
});

describe('rs-04 panel de admin protegido', () => {
  // la ruta no existe pero el guard corre antes que el 404
  test('sin sesion da 401 y un cliente da 403', async () => {
    expect((await api().get('/api/admin/cualquier-cosa')).status).toBe(401);
    const token = await clientToken();
    expect((await api().get('/api/admin/cualquier-cosa').set(auth(token))).status).toBe(403);
  });

  test('un cliente no puede hacerse pasar por admin cambiando el rol del token', async () => {
    await registerClient();
    const tampered = jwt.sign({ role: 'admin' }, 'llave-adivinada-0123456789-abcdefghijk', { subject: '1' });
    expect((await api().get('/api/admin/cualquier-cosa').set(auth(tampered))).status).toBe(401);
  });

  test('una administradora pasa el guard y llega al 404', async () => {
    const token = await adminToken();
    expect((await api().get('/api/admin/cualquier-cosa').set(auth(token))).status).toBe(404);
  });
});
