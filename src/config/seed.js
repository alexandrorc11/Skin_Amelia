const { getDb } = require('./db');
const categoryModel = require('../models/category.model');
const brandModel = require('../models/brand.model');
const productModel = require('../models/product.model');

// orden: nombre categoria marca precio ingredientes tipos de piel y stock
// nombre, categoria, marca, precio, ingredientes, tipos de piel, stock, modo de uso, beneficios
const SAMPLES = [
  ['Gel limpiador espumoso de té verde', 'Limpiadores', 'DermaFlora', 420, 'Agua, extracto de té verde, centella asiática', ['grasa', 'mixta'], 20,
    'Aplica sobre el rostro húmedo mañana y noche, masajea un minuto y enjuaga.', ['limpieza', 'control-grasa']],
  ['Limpiador facial suave', 'Limpiadores', 'SKIN Botanicals', 220, 'Agua, glicerina, ácido hialurónico', ['seca', 'sensible'], 15,
    'Usa por la noche para retirar maquillaje y suciedad. Enjuaga con agua tibia.', ['limpieza', 'calmante']],
  ['Serum botánico de hidratación profunda', 'Serums', 'SKIN Botanicals', 680, 'Ácido hialurónico, escualano vegetal, romero', ['seca', 'normal', 'sensible'], 12,
    'Aplica 3 gotas sobre la piel limpia antes de la crema hidratante.', ['hidratacion', 'calmante']],
  ['Serum de niacinamida', 'Serums', 'AuraLab', 390, 'Niacinamida, zinc', ['grasa', 'mixta', 'normal'], 4,
    'Aplica 2 o 3 gotas por la noche. No lo mezcles con vitamina C en la misma rutina.', ['control-grasa', 'antimanchas']],
  ['Bloqueador mineral invisible FPS 50', 'Bloqueadores', 'AuraLab', 690, 'Óxido de zinc, niacinamida, vitamina E', ['todas'], 25,
    'Aplica 15 minutos antes de salir al sol y vuelve a aplicar cada 2 horas.', ['proteccion-solar', 'antimanchas']],
  ['Crema contorno de ojos con péptidos', 'Contorno de ojos', 'SKIN Botanicals', 530, 'Péptidos, cafeína, bakuchiol', ['todas'], 6,
    'Da toques suaves con el dedo anular alrededor del ojo mañana y noche.', ['antiedad', 'hidratacion']],
  ['Parches hidrogel de cafeína y algas', 'Parches', 'GlowCare', 390, 'Cafeína verde, espirulina, colágeno', ['seca', 'normal'], 30,
    'Coloca los parches bajo los ojos por 20 minutos y masajea el resto del gel.', ['hidratacion', 'antiedad']]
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

  for (const [name, category, brand, price, ingredients, skinTypes, stock, usage, benefits] of SAMPLES) {
    productModel.create({
      name, price, ingredients, skinTypes, stock, usage, benefits,
      categoryId: categoryIds[category], brandId: brandIds[brand]
    });
  }
  return SAMPLES.length;
}

module.exports = { seedDemo };
