const request = require('supertest');
const { createApp } = require('../src/app');
const { api } = require('./helpers');

describe('base del proyecto', () => {
  test('GET /api/health responde 200', async () => {
    const res = await api().get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  test('manda cabeceras de seguridad y no dice que usa express', async () => {
    const res = await api().get('/api/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  test('una ruta que no existe da 404 en json', async () => {
    const res = await api().get('/api/no-existe');
    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
  });

  test('un json mal escrito da 400', async () => {
    const res = await api().post('/api/health').set('Content-Type', 'application/json').send('{"a": ');
    expect(res.status).toBe(400);
  });

  test('un cuerpo muy grande da 413', async () => {
    const res = await api().post('/api/health').send({ text: 'x'.repeat(20000) });
    expect(res.status).toBe(413);
  });

  // aqui se ve por que usamos un factory method. creamos una app con limite de 3
  test('limita las solicitudes por ip (429)', async () => {
    const limitedApp = createApp({ generalLimit: 3 });
    for (let i = 0; i < 3; i++) expect((await request(limitedApp).get('/api/health')).status).toBe(200);
    expect((await request(limitedApp).get('/api/health')).status).toBe(429);
  });
});
