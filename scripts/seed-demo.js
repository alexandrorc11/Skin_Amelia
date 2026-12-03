// carga productos de ejemplo para la demo con: npm run seed
// necesita el archivo .env con la llave del token igual que el servidor
const { seedDemo } = require('../src/config/seed');

const count = seedDemo();
console.log(count ? `Se cargaron ${count} productos de ejemplo` : 'Ya hay productos. No se cargan los de ejemplo');
