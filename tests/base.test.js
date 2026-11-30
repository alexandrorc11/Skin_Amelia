const request = require('supertest');
const { createApp } = require('../src/app');
const { api } = require('./helpers');

describe('base del proyecto: seguridad general y errores', () => {
  test('GET /api/health responde 200', async () => {
    const res = await api().get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.estado).toBe('ok');
  });

  test('manda cabeceras de seguridad y no revela el framework', async () => {
    const res = await api().get('/api/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  test('una ruta que no existe responde 404 en json', async () => {
    const res = await api().get('/api/no-existe');
    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
  });

  test('un json mal escrito responde 400', async () => {
    const res = await api().post('/api/auth/login').set('Content-Type', 'application/json').send('{"a": ');
    expect(res.status).toBe(400);
  });

  test('un cuerpo demasiado grande responde 413', async () => {
    const res = await api().post('/api/auth/login').send({ texto: 'x'.repeat(20000) });
    expect(res.status).toBe(413);
  });

  test('limita las solicitudes generales por ip (rate limit)', async () => {
    const limited = createApp({ generalLimit: 3 });
    for (let i = 0; i < 3; i++) expect((await request(limited).get('/api/health')).status).toBe(200);
    expect((await request(limited).get('/api/health')).status).toBe(429);
  });
});
