const { getDb } = require('../config/db');

// factory method: crea el modelo de una tabla de cuentas
// cliente y administrador necesitan las mismas consultas y solo cambian la tabla y el id
// asi no repetimos el mismo codigo dos veces (ver readme seccion factory)
// los nombres de tabla y columna son fijos en el codigo y nunca vienen del usuario
function createAccountModel({ table, idColumn, hasPhone }) {
  const selectBase = `SELECT *, ${idColumn} AS id FROM ${table}`;

  return {
    create({ nombre, correo, telefono, contrasenaHash }) {
      const columns = ['nombre', 'correo', 'contrasena'];
      const values = [nombre, correo, contrasenaHash];
      if (hasPhone) {
        columns.push('telefono');
        values.push(telefono ?? null);
      }
      const marks = columns.map(() => '?').join(', ');
      const result = getDb().prepare(`INSERT INTO ${table} (${columns.join(', ')}) VALUES (${marks})`).run(...values);
      return Number(result.lastInsertRowid);
    },

    findByEmail(correo) {
      return getDb().prepare(`${selectBase} WHERE correo = ?`).get(correo);
    },

    findById(id) {
      return getDb().prepare(`${selectBase} WHERE ${idColumn} = ?`).get(id);
    }
  };
}

module.exports = {
  cliente: createAccountModel({ table: 'Cliente', idColumn: 'idCliente', hasPhone: true }),
  administrador: createAccountModel({ table: 'Administrador', idColumn: 'idAdmin', hasPhone: false })
};
