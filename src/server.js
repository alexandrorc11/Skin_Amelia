const env = require('./config/env');
const { getDb } = require('./config/db');
const { createApp } = require('./app');
const { createInitialAdmin } = require('./services/auth.service');
const { seedDemo } = require('./config/seed');

async function main() {
  // abre la base y crea las tablas si no existen
  getDb();
  if (await createInitialAdmin()) console.log('Administradora inicial creada');
  // sirve para demos en hosting sin disco donde la base empieza vacia en cada reinicio
  if (env.seedDemo && seedDemo()) console.log('Productos de ejemplo cargados');
  createApp().listen(env.port, () => console.log(`Skin Amelia escuchando en el puerto ${env.port}`));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
