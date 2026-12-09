const crypto = require('crypto');

// pasarela de pago simulada (procesarPago y validarPago del diagrama)
// en un proyecto real aqui se llamaria al proveedor (stripe o mercado pago) con su llave secreta
// nunca guardamos el numero de tarjeta ni el cvv. solo regresamos una referencia y el estatus (rs-09)

// tarjetas de prueba. igual que las que dan los proveedores reales para practicar
const TEST_CARDS = {
  approved: '4242424242424242',
  rejected: '4000000000000002'
};

// algoritmo de luhn. revisa que el numero de tarjeta este bien escrito
function isValidCardNumber(number) {
  let sum = 0;
  let double = false;
  for (let i = number.length - 1; i >= 0; i -= 1) {
    let digit = Number(number[i]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
}

function charge({ cardNumber }) {
  if (!isValidCardNumber(cardNumber) || cardNumber === TEST_CARDS.rejected) {
    return { approved: false };
  }
  return {
    approved: true,
    method: 'tarjeta',
    reference: `SIM-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
  };
}

module.exports = { charge, isValidCardNumber, TEST_CARDS };
