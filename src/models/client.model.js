const { getDb } = require('../config/db');

// la tabla del cliente usa los nombres del diagrama (espanol)
// aqui los renombramos a ingles con as para que el resto del codigo no vea espanol
const SELECT = `
  SELECT idCliente AS id, nombre AS name, correo AS email,
         telefono AS phone, contrasena AS passwordHash
  FROM Cliente`;

module.exports = {
  create({ name, email, phone, passwordHash }) {
    const result = getDb()
      .prepare('INSERT INTO Cliente (nombre, correo, telefono, contrasena) VALUES (?, ?, ?, ?)')
      .run(name, email, phone ?? null, passwordHash);
    return Number(result.lastInsertRowid);
  },

  findByEmail(email) {
    return getDb().prepare(`${SELECT} WHERE correo = ?`).get(email);
  },

  findById(id) {
    return getDb().prepare(`${SELECT} WHERE idCliente = ?`).get(id);
  }
};
