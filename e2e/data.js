// datos de mentira que usa la prueba e2e (no son secretos reales)
module.exports = {
  PORT: 3100,
  ADMIN: { email: 'admin-e2e@example.com', password: 'ClaveE2E12345' },
  CLIENT: { name: 'Ana E2E', email: 'ana-e2e@example.com', phone: '4491112233', password: 'Segura12345' },
  PRODUCT: { name: 'Serum E2E', category: 'Limpiadores E2E', brand: 'Marca E2E' },
  // tarjetas de prueba de la pasarela simulada
  CARDS: { approved: '4242 4242 4242 4242', rejected: '4000 0000 0000 0002' }
};
