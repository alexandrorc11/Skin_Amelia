const { getDb } = require('../config/db');

// categoria y marca son casi iguales pero las dejamos en archivos separados
// porque son solo dos y asi cada uno se entiende sin saltar a otro archivo
module.exports = {
  list() {
    return getDb()
      .prepare('SELECT idCategoria AS id, nombre AS name FROM Categoria ORDER BY nombre COLLATE NOCASE')
      .all();
  },

  findById(id) {
    return getDb()
      .prepare('SELECT idCategoria AS id, nombre AS name FROM Categoria WHERE idCategoria = ?')
      .get(id);
  },

  create(name) {
    const result = getDb().prepare('INSERT INTO Categoria (nombre) VALUES (?)').run(name);
    return Number(result.lastInsertRowid);
  },

  // devuelve true si encontro la categoria y la cambio
  update(id, name) {
    const result = getDb().prepare('UPDATE Categoria SET nombre = ? WHERE idCategoria = ?').run(name, id);
    return result.changes > 0;
  }
};
