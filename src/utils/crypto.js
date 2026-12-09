const crypto = require('crypto');
const env = require('../config/env');

// cifrado de datos personales en la base (rs-10): telefono y direccion de envio
// usamos aes-256-gcm que ademas de cifrar revisa que nadie haya cambiado el texto
// la llave sale de DATA_KEY. si no existe se saca de JWT_SECRET
// ojo: si cambian la llave los datos viejos ya no se pueden leer
const KEY = crypto.createHash('sha256').update(env.dataKey).digest();

// el resultado es iv.tag.datos en base64 separados por punto
function encrypt(text) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', KEY, iv);
  const data = Buffer.concat([cipher.update(String(text), 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((part) => part.toString('base64')).join('.');
}

function decrypt(value) {
  const [iv, tag, data] = value.split('.').map((part) => Buffer.from(part, 'base64'));
  const decipher = crypto.createDecipheriv('aes-256-gcm', KEY, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}

module.exports = { encrypt, decrypt };
