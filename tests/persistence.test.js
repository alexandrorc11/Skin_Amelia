// prueba que los datos siguen ahi despues de reiniciar: usa un archivo real y no memoria
const fs = require('fs');
const os = require('os');
const path = require('path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'skin-amelia-'));
process.env.DB_PATH = path.join(dir, 'prueba.db');

afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

test('los datos siguen despues de cerrar y volver a abrir la base', () => {
  let db = require('../src/config/db');
  let { categoria, marca } = require('../src/models/lookup.model');
  let products = require('../src/models/product.model');

  const idCategoria = categoria.create('Serums');
  const idMarca = marca.create('Marca Demo');
  const id = products.create({
    nombre: 'Serum persistente', precio: 400, ingredientes: 'Vitamina C',
    tipoPielRecomendado: 'mixta', stock: 5, idCategoria, idMarca
  });
  // cerrar la base simula apagar el servidor
  db.closeDb();

  // reiniciar los modulos simula prender el servidor otra vez
  jest.resetModules();
  db = require('../src/config/db');
  products = require('../src/models/product.model');
  expect(products.findById(id)).toMatchObject({ nombre: 'Serum persistente', precio: 400, stock: 5 });
  db.closeDb();
});
