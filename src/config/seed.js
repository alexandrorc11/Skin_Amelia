const { getDb } = require('./db');
const { categoria, marca } = require('../models/lookup.model');
const products = require('../models/product.model');

// orden: nombre categoria marca precio ingredientes tipo de piel y stock
const SAMPLES = [
  ['Limpiador facial suave', 'Limpiadores', 'Marca Demo A', 220, 'Agua, glicerina, ácido hialurónico', 'seca', 15],
  ['Gel limpiador control de grasa', 'Limpiadores', 'Marca Demo B', 180, 'Agua, ácido salicílico, té verde', 'grasa', 20],
  ['Serum de vitamina C', 'Serums', 'Marca Demo A', 450, 'Ácido ascórbico, ácido ferúlico', 'todas', 8],
  ['Serum de niacinamida', 'Serums', 'Marca Demo B', 390, 'Niacinamida, zinc', 'mixta', 12],
  ['Bloqueador solar FPS 50', 'Bloqueadores', 'Marca Demo A', 320, 'Filtros UVA y UVB, vitamina E', 'todas', 25],
  ['Contorno de ojos con cafeína', 'Contorno de ojos', 'Marca Demo B', 350, 'Cafeína, péptidos', 'sensible', 6],
  ['Parches hidratantes de ojos', 'Parches', 'Marca Demo B', 260, 'Colágeno, ácido hialurónico', 'normal', 30]
];

// carga productos de ejemplo solo si la tabla esta vacia
// regresa cuantos productos creo (0 si ya habia)
function seedDemo() {
  if (getDb().prepare('SELECT COUNT(*) AS n FROM Producto').get().n > 0) return 0;

  const categoryIds = {};
  const brandIds = {};
  for (const [, cat, mar] of SAMPLES) {
    if (!categoryIds[cat]) categoryIds[cat] = categoria.create(cat);
    if (!brandIds[mar]) brandIds[mar] = marca.create(mar);
  }

  for (const [nombre, cat, mar, precio, ingredientes, tipoPielRecomendado, stock] of SAMPLES) {
    products.create({
      nombre, precio, ingredientes, tipoPielRecomendado, stock,
      idCategoria: categoryIds[cat], idMarca: brandIds[mar]
    });
  }
  return SAMPLES.length;
}

module.exports = { seedDemo };
