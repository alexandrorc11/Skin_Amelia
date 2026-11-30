const { getDb } = require('../config/db');

module.exports = {
  list() {
    return getDb()
      .prepare('SELECT idMarca AS id, nombre AS name FROM Marca ORDER BY nombre COLLATE NOCASE')
      .all();
  },

  findById(id) {
    return getDb()
      .prepare('SELECT idMarca AS id, nombre AS name FROM Marca WHERE idMarca = ?')
      .get(id);
  },

  create(name) {
    const result = getDb().prepare('INSERT INTO Marca (nombre) VALUES (?)').run(name);
    return Number(result.lastInsertRowid);
  },

  // devuelve true si encontro la marca y la cambio
  update(id, name) {
    const result = getDb().prepare('UPDATE Marca SET nombre = ? WHERE idMarca = ?').run(name, id);
    return result.changes > 0;
  }
};
