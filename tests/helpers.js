const request = require('supertest');
const bcrypt = require('bcryptjs');
const { createApp } = require('../src/app');
const db = require('../src/config/db');
const authService = require('../src/services/auth.service');

// borra la base y tambien los bloqueos de cuenta que se guardan en memoria
// el if es porque el bloqueo llega en el pr 6 y este archivo llega antes (pr 1)
const resetDb = () => {
  db.resetDb();
  if (authService.resetLocks) authService.resetLocks();
};

const app = createApp();
const api = () => request(app);

const CLIENT = { name: 'Ana Prueba', email: 'ana@example.com', phone: '4491234567', password: 'Segura123' };
const ADMIN = { name: 'Admin Prueba', email: 'admin@example.com', password: 'Admin12345' };

const auth = (token) => ({ Authorization: `Bearer ${token}` });

function registerClient(data = CLIENT) {
  return api().post('/api/auth/register').send(data);
}

async function clientToken(data = CLIENT) {
  await registerClient(data);
  const res = await api().post('/api/auth/login').send({ email: data.email, password: data.password });
  return res.body.token;
}

// los require de aqui estan dentro de las funciones a proposito
// asi este archivo carga aunque un modulo todavia no este en la rama (por los prs)
async function adminToken() {
  const adminModel = require('../src/models/admin.model');
  adminModel.create({ name: ADMIN.name, email: ADMIN.email, passwordHash: bcrypt.hashSync(ADMIN.password, 4) });
  const res = await api().post('/api/auth/login').send({ email: ADMIN.email, password: ADMIN.password });
  return res.body.token;
}

// crea una categoria y una marca directo en la base y devuelve sus ids
function baseCatalog() {
  const categoryModel = require('../src/models/category.model');
  const brandModel = require('../src/models/brand.model');
  return { categoryId: categoryModel.create('Limpiadores'), brandId: brandModel.create('Marca Demo') };
}

// datos validos de un producto. se pueden cambiar con extra
const validProduct = (categoryId, brandId, extra = {}) => ({
  name: 'Limpiador facial suave',
  price: 250,
  ingredients: 'Agua, glicerina, acido hialuronico',
  skinTypes: ['seca', 'sensible'],
  usage: 'Aplicar sobre el rostro humedo y enjuagar',
  benefits: ['limpieza', 'hidratacion'],
  stock: 10,
  categoryId,
  brandId,
  ...extra
});

// crea un producto directo en la base (sin pasar por la api)
function insertProduct(categoryId, brandId, extra = {}) {
  const productModel = require('../src/models/product.model');
  return productModel.create(validProduct(categoryId, brandId, extra));
}

// segunda cliente para probar que nadie ve lo de otra persona
const OTHER_CLIENT = { name: 'Bety Prueba', email: 'bety@example.com', phone: '4497654321', password: 'Segura456' };

// tarjetas de prueba de la pasarela simulada y datos de un checkout valido
const CARDS = { approved: '4242 4242 4242 4242', rejected: '4000 0000 0000 0002' };
const checkoutData = (extra = {}) => ({
  address: 'Av. Universidad 940, Aguascalientes',
  cardHolder: 'Ana Prueba',
  cardNumber: CARDS.approved,
  ...extra
});

// agrega un producto al carrito y paga. devuelve la respuesta del checkout
async function buy(token, productId, quantity = 1) {
  await api().post('/api/cart/items').set(auth(token)).send({ productId, quantity });
  return api().post('/api/orders').set(auth(token)).send(checkoutData());
}

module.exports = {
  api, app, resetDb, CLIENT, OTHER_CLIENT, ADMIN, CARDS, auth,
  registerClient, clientToken, adminToken, baseCatalog, validProduct, insertProduct,
  checkoutData, buy
};
