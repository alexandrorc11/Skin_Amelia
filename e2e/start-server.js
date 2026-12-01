// arranca el servidor para la prueba e2e con una base nueva cada vez
const fs = require('fs');

// se borra la base anterior (y sus archivos wal) para empezar limpios
for (const suffix of ['', '-wal', '-shm']) fs.rmSync(process.env.DB_PATH + suffix, { force: true });

require('../src/server');
