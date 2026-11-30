const request = require('supertest');
const bcrypt = require('bcryptjs');
const { createApp } = require('../src/app');
const { resetDb } = require('../src/config/db');

const app = createApp();
const api = () => request(app);

const CLIENT = { nombre: 'Ana Prueba', correo: 'ana@example.com', telefono: '4491234567', contrasena: 'Segura123' };
const ADMIN = { nombre: 'Admin Prueba', correo: 'admin@example.com', contrasena: 'Admin12345' };

const registerClient = (data = CLIENT) => api().post('/api/auth/register').send(data);

async function clientToken(data = CLIENT) {
  await registerClient(data);
  const res = await api().post('/api/auth/login').send({ correo: data.correo, contrasena: data.contrasena });
  return res.body.token;
}

async function adminToken() {
  // la administradora no se registra por la api asi que se crea directo en la base
  const { administrador } = require('../src/models/account.model');
  administrador.create({
    nombre: ADMIN.nombre,
    correo: ADMIN.correo,
    contrasenaHash: bcrypt.hashSync(ADMIN.contrasena, 4)
  });
  const res = await api().post('/api/auth/login').send({ correo: ADMIN.correo, contrasena: ADMIN.contrasena });
  return res.body.token;
}

const auth = (token) => ({ Authorization: `Bearer ${token}` });

// producto valido de ejemplo (necesita una categoria y una marca que existan)
const validProduct = (idCategoria, idMarca, extra = {}) => ({
  nombre: 'Limpiador facial suave',
  precio: 250,
  ingredientes: 'Agua, glicerina, ácido hialurónico',
  tipoPielRecomendado: 'seca',
  stock: 10,
  idCategoria,
  idMarca,
  ...extra
});

// crea una categoria y una marca directo en la base y regresa sus ids
function baseCatalog() {
  const { categoria, marca } = require('../src/models/lookup.model');
  return { idCategoria: categoria.create('Limpiadores'), idMarca: marca.create('Marca Demo') };
}

module.exports = { api, app, resetDb, CLIENT, ADMIN, registerClient, clientToken, adminToken, auth, validProduct, baseCatalog };
