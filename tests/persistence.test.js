// revisa que los datos sigan despues de reiniciar. usamos un archivo real y no memoria
const fs = require('fs');
const os = require('os');
const path = require('path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'skin-amelia-'));
process.env.DB_PATH = path.join(dir, 'test.db');

afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

test('los datos siguen despues de cerrar y volver a abrir la base', () => {
  let db = require('../src/config/db');
  let productModel = require('../src/models/product.model');
  const categoryId = require('../src/models/category.model').create('Serums');
  const brandId = require('../src/models/brand.model').create('Marca Demo');

  const id = productModel.create({
    name: 'Serum persistente', price: 400, ingredients: 'Vitamina C',
    skinTypes: ['mixta'], usage: 'Aplicar de noche', benefits: ['antimanchas'], stock: 5, categoryId, brandId
  });
  db.closeDb(); // es como apagar el servidor

  jest.resetModules(); // es como prenderlo otra vez
  db = require('../src/config/db');
  productModel = require('../src/models/product.model');
  expect(productModel.findById(id)).toMatchObject({ name: 'Serum persistente', price: 400, stock: 5 });
  db.closeDb();
});
