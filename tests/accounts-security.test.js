// esto es lo que pide el documento para las cuentas: telefono obligatorio (diccionario de datos)
// telefono cifrado (rs-10) y bloqueo de la cuenta despues de 5 fallos (hu-02 y rs-07)
const { getDb } = require('../src/config/db');
const { encrypt, decrypt } = require('../src/utils/crypto');
const { api, resetDb, CLIENT, registerClient } = require('./helpers');

beforeEach(() => resetDb());
afterEach(() => jest.restoreAllMocks());

const login = (password) => api().post('/api/auth/login').send({ email: CLIENT.email, password });

describe('telefono del cliente', () => {
  test('es obligatorio al registrarse', async () => {
    const { phone, ...withoutPhone } = CLIENT;
    const res = await registerClient(withoutPhone);
    expect(res.status).toBe(400);
    expect(res.body.details[0].field).toBe('phone');
  });

  test('se guarda cifrado y la api lo regresa normal', async () => {
    const res = await registerClient();
    expect(res.status).toBe(201);
    expect(res.body.phone).toBe(CLIENT.phone);
    const saved = getDb().prepare('SELECT telefono FROM Cliente').get().telefono;
    expect(saved).not.toContain(CLIENT.phone);
    expect(decrypt(saved)).toBe(CLIENT.phone);
  });

  test('cada cifrado sale distinto aunque el texto sea igual', () => {
    expect(encrypt('4491234567')).not.toBe(encrypt('4491234567'));
  });

  test('si alguien cambia el texto cifrado ya no se puede leer', () => {
    const [iv, tag] = encrypt('4491234567').split('.');
    expect(() => decrypt(`${iv}.${tag}.${Buffer.from('otro').toString('base64')}`)).toThrow();
  });
});

describe('bloqueo de cuenta por intentos fallidos', () => {
  test('despues de 5 fallos seguidos la cuenta se bloquea aunque la contrasena sea correcta', async () => {
    await registerClient();
    for (let i = 0; i < 5; i += 1) expect((await login('Incorrecta1')).status).toBe(401);
    const res = await login(CLIENT.password);
    expect(res.status).toBe(429);
    expect(res.body.error).toMatch(/bloqueada/);
  });

  test('pasados 15 minutos se puede entrar otra vez', async () => {
    await registerClient();
    for (let i = 0; i < 5; i += 1) await login('Incorrecta1');
    const now = Date.now();
    jest.spyOn(Date, 'now').mockReturnValue(now + 16 * 60 * 1000);
    expect((await login(CLIENT.password)).status).toBe(200);
  });

  test('un inicio de sesion correcto reinicia el conteo', async () => {
    await registerClient();
    for (let i = 0; i < 4; i += 1) await login('Incorrecta1');
    expect((await login(CLIENT.password)).status).toBe(200);
    for (let i = 0; i < 4; i += 1) await login('Incorrecta1');
    expect((await login(CLIENT.password)).status).toBe(200);
  });

  test('tambien cuenta correos que no existen (no revela que correos estan registrados)', async () => {
    const attempt = () => api().post('/api/auth/login').send({ email: 'nadie@example.com', password: 'Incorrecta1' });
    for (let i = 0; i < 5; i += 1) expect((await attempt()).status).toBe(401);
    expect((await attempt()).status).toBe(429);
  });
});
