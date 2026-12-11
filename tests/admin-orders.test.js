const notifications = require('../src/services/notification.service');
const { api, resetDb, auth, clientToken, adminToken, baseCatalog, insertProduct, OTHER_CLIENT, buy } = require('./helpers');

let admin;
let client;
let order;

afterEach(() => jest.restoreAllMocks());

beforeEach(async () => {
  resetDb();
  admin = await adminToken();
  client = await clientToken();
  const ids = baseCatalog();
  const productId = insertProduct(ids.categoryId, ids.brandId, { name: 'Serum', price: 300, stock: 10 });
  order = (await buy(client, productId, 1)).body;
});

const setStatus = (id, status) => api().patch(`/api/admin/orders/${id}/status`).set(auth(admin)).send({ status });

describe('cu-12 pedidos en el panel de la administradora', () => {
  test('lista los pedidos de todos los clientes con su cliente y productos', async () => {
    const res = await api().get('/api/admin/orders').set(auth(admin));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({ client: { email: 'ana@example.com' }, items: [{ name: 'Serum' }] });
  });

  test('filtra por estado', async () => {
    expect((await api().get('/api/admin/orders?status=preparacion').set(auth(admin))).body).toHaveLength(1);
    expect((await api().get('/api/admin/orders?status=enviado').set(auth(admin))).body).toHaveLength(0);
    expect((await api().get('/api/admin/orders?status=perdido').set(auth(admin))).status).toBe(400);
  });

  test('el estado avanza en orden y la cliente ve el cambio', async () => {
    expect((await setStatus(order.id, 'enviado')).body.status).toBe('enviado');
    expect((await setStatus(order.id, 'entregado')).body.status).toBe('entregado');
    const mine = await api().get(`/api/orders/${order.id}`).set(auth(client));
    expect(mine.body.status).toBe('entregado');
  });

  test('no se puede saltar ni regresar un estado (409)', async () => {
    expect((await setStatus(order.id, 'entregado')).status).toBe(409);
    await setStatus(order.id, 'enviado');
    expect((await setStatus(order.id, 'preparacion')).status).toBe(409);
  });

  test('un pedido que no existe da 404 y un estado inventado da 400', async () => {
    expect((await setStatus(9999, 'enviado')).status).toBe(404);
    expect((await setStatus(order.id, 'perdido')).status).toBe(400);
  });

  test('una cliente no puede cambiar estados (403)', async () => {
    const other = await clientToken(OTHER_CLIENT);
    const res = await api().patch(`/api/admin/orders/${order.id}/status`).set(auth(other)).send({ status: 'enviado' });
    expect(res.status).toBe(403);
  });
});

describe('hu-11 notificacion al cliente', () => {
  test('cada cambio de estado manda un aviso con el numero de pedido y el estado', async () => {
    const send = jest.spyOn(notifications, 'send');
    await setStatus(order.id, 'enviado');
    expect(send).toHaveBeenCalledWith('ana@example.com', `Tu pedido #${order.id} ahora está: Enviado`);
  });

  test('si el aviso falla el cambio de estado no se revierte', async () => {
    jest.spyOn(notifications, 'send').mockImplementation(() => {
      throw new Error('el servicio de correo no responde');
    });
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const res = await setStatus(order.id, 'enviado');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('enviado');
    expect(console.error).toHaveBeenCalled();
  });
});
