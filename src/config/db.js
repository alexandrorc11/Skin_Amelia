const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const env = require('./env');

let db = null;

// abre la base una sola vez y crea las tablas si no existen
function getDb() {
  if (!db) {
    if (env.dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(env.dbPath), { recursive: true });
    }
    db = new Database(env.dbPath);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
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

// solo para pruebas. deja las tablas vacias entre un test y otro
function resetDb() {
  if (!env.isTest) throw new Error('resetDb solo se puede usar en pruebas');
  // primero las tablas hijas y despues las que tienen llaves que otras usan
  getDb().exec(`
    DELETE FROM Resena; DELETE FROM Pago; DELETE FROM DetallePedido; DELETE FROM Pedido;
    DELETE FROM DetalleCarrito; DELETE FROM Carrito;
    DELETE FROM Producto; DELETE FROM Categoria; DELETE FROM Marca;
    DELETE FROM Cliente; DELETE FROM Administrador;
    DELETE FROM sqlite_sequence;
  `);
}

module.exports = { getDb, closeDb, resetDb };
