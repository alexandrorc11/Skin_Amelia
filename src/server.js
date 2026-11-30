const env = require('./config/env');
const { getDb } = require('./config/db');
const { createApp } = require('./app');
const { createInitialAdmin } = require('./services/auth.service');
const { seedDemo } = require('./config/seed');

async function main() {
  // abre la base y crea las tablas si no existen
  getDb();

  // crea la administradora inicial si ya llenamos las variables en el .env
  if (await createInitialAdmin()) console.log('Administradora inicial creada');

  // carga productos de ejemplo si la base esta vacia y la variable de seed demo es true
  if (env.seedDemo && seedDemo()) console.log('Productos de ejemplo cargados');

  createApp().listen(env.port, () => console.log(`Skin Amelia API escuchando en el puerto ${env.port}`));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
