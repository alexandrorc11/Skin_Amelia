const { getDb } = require('../src/config/db');
const productModel = require('../src/models/product.model');
const payment = require('../src/services/payment.service');
const cartService = require('../src/services/cart.service');
const {
  api, resetDb, auth, clientToken, adminToken, baseCatalog, insertProduct,
  OTHER_CLIENT, CARDS, checkoutData, buy
} = require('./helpers');

let token;
let ids;
let serumId;

afterEach(() => jest.restoreAllMocks());

beforeEach(async () => {
  resetDb();
  token = await clientToken();
  ids = baseCatalog();
  serumId = insertProduct(ids.categoryId, ids.brandId, { name: 'Serum', price: 300, stock: 5 });
});

const add = (productId, quantity) => api().post('/api/cart/items').set(auth(token)).send({ productId, quantity });
const checkout = (extra) => api().post('/api/orders').set(auth(token)).send(checkoutData(extra));

describe('hu-08 y hu-09 confirmar pedido y pagar', () => {
  test('genera el pedido con el total del servidor y guarda el precio del momento', async () => {
    await add(serumId, 2);
    const res = await checkout();
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      status: 'preparacion',
      total: 699,
      shipping: 99,
      address: 'Av. Universidad 940, Aguascalientes',
      payment: { method: 'tarjeta', status: 'validado' },
      items: [{ productId: serumId, name: 'Serum', quantity: 2, unitPrice: 300, subtotal: 600 }]
    });
    expect(res.body.payment.reference).toMatch(/^SIM-/);
  });

  test('al pagar se descuenta el stock y se vacia el carrito', async () => {
    await add(serumId, 2);
    await checkout();
    expect(productModel.findById(serumId).stock).toBe(3);
    expect((await api().get('/api/cart').set(auth(token))).body.items).toEqual([]);
  });

  test('si despues cambia el precio el pedido conserva el precio de la compra (cu-10)', async () => {
    const { body: order } = await buy(token, serumId, 1);
    getDb().prepare('UPDATE Producto SET precio = 999 WHERE idProducto = ?').run(serumId);
    const res = await api().get(`/api/orders/${order.id}`).set(auth(token));
    expect(res.body.items[0].unitPrice).toBe(300);
  });

  test('nunca se guarda el numero de tarjeta (rs-09)', async () => {
    await add(serumId, 1);
    const res = await checkout();
    const saved = JSON.stringify(getDb().prepare('SELECT * FROM Pago').all());
    expect(saved).not.toMatch(/4242/);
    expect(JSON.stringify(res.body)).not.toMatch(/4242/);
  });

  test('si el pago se rechaza no hay pedido, el carrito se conserva y el stock no cambia', async () => {
    await add(serumId, 1);
    const res = await checkout({ cardNumber: CARDS.rejected });
    expect(res.status).toBe(402);
    expect(res.body.error).toMatch(/rechazado/);
    expect(getDb().prepare('SELECT COUNT(*) n FROM Pedido').get().n).toBe(0);
    expect((await api().get('/api/cart').set(auth(token))).body.items).toHaveLength(1);
    expect(productModel.findById(serumId).stock).toBe(5);
  });

  test('una tarjeta mal escrita (no pasa luhn) tambien se rechaza', async () => {
    await add(serumId, 1);
    expect((await checkout({ cardNumber: '4242 4242 4242 4241' })).status).toBe(402);
  });

  test('con el carrito vacio da 400', async () => {
    const res = await checkout();
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/vacío/);
  });

  test('si un producto ya no esta disponible dice cual y no cobra', async () => {
    await add(serumId, 3);
    getDb().prepare('UPDATE Producto SET stock = 1 WHERE idProducto = ?').run(serumId);
    const res = await checkout();
    expect(res.status).toBe(409);
    expect(res.body.details[0]).toEqual({ field: 'Serum', message: 'quedan 1 piezas' });
    expect(getDb().prepare('SELECT COUNT(*) n FROM Pago').get().n).toBe(0);
  });

  test('si el stock se acaba justo al guardar no se guarda nada (transaccion)', async () => {
    await add(serumId, 2);
    // simulamos que otra compra se llevo las piezas entre la revision y el guardado
    const realGetCart = cartService.getCart;
    jest.spyOn(cartService, 'getCart').mockImplementation((clientId) => {
      const cart = realGetCart(clientId);
      getDb().prepare('UPDATE Producto SET stock = 1 WHERE idProducto = ?').run(serumId);
      return cart;
    });
    const res = await checkout();
    expect(res.status).toBe(409);
    expect(getDb().prepare('SELECT COUNT(*) n FROM Pedido').get().n).toBe(0);
    expect(productModel.findById(serumId).stock).toBe(1);
  });

  test.each([
    ['direccion muy corta', { address: 'Calle 1' }],
    ['tarjeta con letras', { cardNumber: '4242-abcd-4242-4242' }],
    ['tarjeta muy corta', { cardNumber: '4242' }],
    ['titular vacio', { cardHolder: '' }],
    ['total mandado por el navegador', { total: 1 }]
  ])('rechaza %s con 400', async (_title, extra) => {
    await add(serumId, 1);
    expect((await checkout(extra)).status).toBe(400);
  });
});

describe('hu-10 historial de pedidos', () => {
  test('sin pedidos regresa una lista vacia', async () => {
    const res = await api().get('/api/orders').set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('lista mis pedidos del mas nuevo al mas viejo con su estado', async () => {
    const first = await buy(token, serumId, 1);
    const second = await buy(token, serumId, 1);
    const res = await api().get('/api/orders').set(auth(token));
    expect(res.body.map((o) => o.id)).toEqual([second.body.id, first.body.id]);
    expect(res.body[0].status).toBe('preparacion');
  });

  test('no puedo ver el pedido de otra persona (403) y uno que no existe da 404', async () => {
    const { body: order } = await buy(token, serumId, 1);
    const other = await clientToken(OTHER_CLIENT);
    expect((await api().get(`/api/orders/${order.id}`).set(auth(other))).status).toBe(403);
    expect((await api().get('/api/orders').set(auth(other))).body).toEqual([]);
    expect((await api().get('/api/orders/9999').set(auth(token))).status).toBe(404);
  });

  test('sin sesion da 401 y la administradora usa su propio panel (403)', async () => {
    expect((await api().get('/api/orders')).status).toBe(401);
    const admin = await adminToken();
    expect((await api().post('/api/orders').set(auth(admin)).send(checkoutData())).status).toBe(403);
  });
});

describe('pasarela de pago simulada', () => {
  test('revisa los numeros con el algoritmo de luhn', () => {
    expect(payment.isValidCardNumber('4242424242424242')).toBe(true);
    expect(payment.isValidCardNumber('5555555555554444')).toBe(true);
    expect(payment.isValidCardNumber('4242424242424241')).toBe(false);
  });

  test('aprueba la tarjeta de prueba y rechaza la de rechazo', () => {
    expect(payment.charge({ cardNumber: payment.TEST_CARDS.approved }).approved).toBe(true);
    expect(payment.charge({ cardNumber: payment.TEST_CARDS.rejected }).approved).toBe(false);
  });
});

describe('lo que pide el documento para el pedido', () => {
  test('la direccion de envio se guarda cifrada (rs-10) y el cliente la ve normal', async () => {
    const { body: order } = await buy(token, serumId, 1);
    const saved = getDb().prepare('SELECT direccionEnvio FROM Pedido').get().direccionEnvio;
    expect(saved).not.toMatch(/Universidad/);
    expect(order.address).toBe('Av. Universidad 940, Aguascalientes');
  });

  test('la fecha es solo el dia (DATE) y el total ya incluye el envio', async () => {
    const { body: order } = await buy(token, serumId, 1);
    expect(order.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(order).toMatchObject({ total: 399, shipping: 99 });
  });

  test('al confirmar el pedido el total guardado del carrito vuelve a cero', async () => {
    await buy(token, serumId, 1);
    expect(getDb().prepare('SELECT total FROM Carrito').get().total).toBe(0);
  });
});
