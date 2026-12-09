const { getDb } = require('../config/db');
const { encrypt, decrypt } = require('../utils/crypto');

// la tabla del cliente usa los nombres del diagrama (espanol)
// aqui los renombramos a ingles con as para que el resto del codigo no vea espanol
const SELECT = `
  SELECT idCliente AS id, nombre AS name, correo AS email,
         telefono AS phone, contrasena AS passwordHash
  FROM Cliente`;

// el telefono se guarda cifrado (rs-10) y aqui se descifra al leerlo
const toClient = (row) => (row ? { ...row, phone: decrypt(row.phone) } : undefined);

module.exports = {
  create({ name, email, phone, passwordHash }) {
    const result = getDb()
      .prepare('INSERT INTO Cliente (nombre, correo, telefono, contrasena) VALUES (?, ?, ?, ?)')
      .run(name, email, encrypt(phone), passwordHash);
    return Number(result.lastInsertRowid);
  },

  findByEmail(email) {
    return toClient(getDb().prepare(`${SELECT} WHERE correo = ?`).get(email));
  },

  findById(id) {
    return toClient(getDb().prepare(`${SELECT} WHERE idCliente = ?`).get(id));
  }
};
