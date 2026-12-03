const { getDb } = require('../config/db');

// igual que el model del cliente pero con la tabla del administrador (no tiene telefono)
const SELECT = `
  SELECT idAdmin AS id, nombre AS name, correo AS email, contrasena AS passwordHash
  FROM Administrador`;

module.exports = {
  create({ name, email, passwordHash }) {
    const result = getDb()
      .prepare('INSERT INTO Administrador (nombre, correo, contrasena) VALUES (?, ?, ?)')
      .run(name, email, passwordHash);
    return Number(result.lastInsertRowid);
  },

  findByEmail(email) {
    return getDb().prepare(`${SELECT} WHERE correo = ?`).get(email);
  },

  findById(id) {
    return getDb().prepare(`${SELECT} WHERE idAdmin = ?`).get(id);
  }
};
