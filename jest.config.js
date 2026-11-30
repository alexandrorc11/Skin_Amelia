// usamos jest porque trae todo en una sola herramienta
// correr tests + asserts + cobertura sin instalar nada mas
// y con resetmodules podemos simular que el servidor se reinicia
// la explicacion completa esta en el readme
module.exports = {
  testEnvironment: 'node',
  setupFiles: ['<rootDir>/tests/setup-env.js'],
  collectCoverageFrom: ['src/**/*.js', '!src/server.js'],
  coverageReporters: ['text', 'text-summary', 'lcov'],
  testMatch: ['<rootDir>/tests/**/*.test.js']
};
