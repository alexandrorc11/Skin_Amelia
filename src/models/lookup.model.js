const { getDb } = require('../config/db');

// factory method: categoria y marca son tablas iguales (id y nombre unico)
// con una sola funcion armamos el modelo de las dos
function createLookupModel({ table, idColumn }) {
  return {
    list() {
      return getDb().prepare(`SELECT ${idColumn} AS id, nombre FROM ${table} ORDER BY nombre`).all();
    },
    findById(id) {
      return getDb().prepare(`SELECT ${idColumn} AS id, nombre FROM ${table} WHERE ${idColumn} = ?`).get(id);
    },
    create(nombre) {
      const result = getDb().prepare(`INSERT INTO ${table} (nombre) VALUES (?)`).run(nombre);
      return Number(result.lastInsertRowid);
    },
    update(id, nombre) {
      return getDb().prepare(`UPDATE ${table} SET nombre = ? WHERE ${idColumn} = ?`).run(nombre, id).changes > 0;
    }
  };
}

module.exports = {
  categoria: createLookupModel({ table: 'Categoria', idColumn: 'idCategoria' }),
  marca: createLookupModel({ table: 'Marca', idColumn: 'idMarca' })
};
