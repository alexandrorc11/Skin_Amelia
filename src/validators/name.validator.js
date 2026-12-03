const { z, text } = require('./common.validator');

// categoria y marca solo tienen un nombre
const nameBody = z.object({ name: text(2, 80) }).strict();

module.exports = { nameBody };
