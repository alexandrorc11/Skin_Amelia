const { getDb } = require('./db');
const categoryModel = require('../models/category.model');
const brandModel = require('../models/brand.model');
const productModel = require('../models/product.model');

// orden: nombre categoria marca precio ingredientes tipos de piel y stock
const SAMPLES = [
  ['Limpiador facial suave', 'Limpiadores', 'Marca Demo A', 220, 'Agua, glicerina, ácido hialurónico', ['seca', 'sensible'], 15],
  ['Gel limpiador control de grasa', 'Limpiadores', 'Marca Demo B', 180, 'Agua, ácido salicílico, té verde', ['grasa', 'mixta'], 20],
  ['Serum de vitamina C', 'Serums', 'Marca Demo A', 450, 'Ácido ascórbico, ácido ferúlico', ['todas'], 8],
  ['Serum de niacinamida', 'Serums', 'Marca Demo B', 390, 'Niacinamida, zinc', ['grasa', 'mixta', 'normal'], 12],
  ['Bloqueador solar FPS 50', 'Bloqueadores', 'Marca Demo A', 320, 'Filtros UVA y UVB, vitamina E', ['todas'], 25],
  ['Contorno de ojos con cafeína', 'Contorno de ojos', 'Marca Demo B', 350, 'Cafeína, péptidos', ['todas'], 6],
  ['Parches hidratantes de ojos', 'Parches', 'Marca Demo B', 260, 'Colágeno, ácido hialurónico', ['seca', 'normal'], 30]
];

// carga productos de ejemplo solo si la tabla esta vacia
// regresa cuantos productos creo (0 si ya habia)
function seedDemo() {
  if (getDb().prepare('SELECT COUNT(*) AS n FROM Producto').get().n > 0) return 0;

  // primero las categorias y marcas porque cada producto necesita las suyas
  const categoryIds = {};
  const brandIds = {};
  for (const [, category, brand] of SAMPLES) {
    if (!categoryIds[category]) categoryIds[category] = categoryModel.create(category);
    if (!brandIds[brand]) brandIds[brand] = brandModel.create(brand);
  }

  for (const [name, category, brand, price, ingredients, skinTypes, stock] of SAMPLES) {
    productModel.create({
      name, price, ingredients, skinTypes, stock,
      categoryId: categoryIds[category], brandId: brandIds[brand]
    });
  }
  return SAMPLES.length;
}

module.exports = { seedDemo };
