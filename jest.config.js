// usamos jest porque trae todo en una sola herramienta
// corre los tests los asserts y la cobertura sin instalar nada mas
// y con resetmodules podemos hacer como si el servidor se reiniciara
// la explicacion completa esta en el readme
module.exports = {
  testEnvironment: 'node',
  setupFiles: ['<rootDir>/tests/setup-env.js'],
  collectCoverageFrom: ['src/**/*.js', '!src/server.js'],
  coverageReporters: ['text', 'text-summary', 'lcov'],
  // la entrega final pide minimo 90% de cobertura y si baja de eso npm run test:cov falla
  coverageThreshold: {
    global: { statements: 90, branches: 90, functions: 90, lines: 90 }
  },
  testMatch: ['<rootDir>/tests/**/*.test.js']
};
