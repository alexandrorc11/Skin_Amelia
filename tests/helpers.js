const request = require('supertest');
const bcrypt = require('bcryptjs');
const { createApp } = require('../src/app');
const { resetDb } = require('../src/config/db');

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

module.exports = {
  api, app, resetDb, CLIENT, ADMIN, auth,
  registerClient, clientToken, adminToken, baseCatalog, validProduct, insertProduct
};
