const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const env = require('./env');

// una sola conexion que se reutiliza en toda la app
let db = null;

function getDb() {
  if (!db) {
    if (env.dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(env.dbPath), { recursive: true });
    }
    db = new Database(env.dbPath);
    db.pragma('journal_mode = WAL');
    // sin esto sqlite ignora las llaves foraneas
    db.pragma('foreign_keys = ON');
    // crea las tablas si todavia no existen
    db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
  }
  return db;
}

function closeDb() {
  if (db) {
    db.close();
    db = null;
  }
}

// solo para pruebas: vacia las tablas entre una prueba y otra
function resetDb() {
  if (!env.isTest) throw new Error('resetDb solo se puede usar en pruebas');
  getDb().exec(`
    DELETE FROM Producto; DELETE FROM Categoria; DELETE FROM Marca;
    DELETE FROM Cliente; DELETE FROM Administrador;
    DELETE FROM sqlite_sequence;
  `);
}

module.exports = { getDb, closeDb, resetDb };
