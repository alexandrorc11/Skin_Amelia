module.exports = {
  testEnvironment: 'node',
  // variables falsas solo para pruebas
  setupFiles: ['<rootDir>/tests/setup-env.js'],
  // la cobertura ignora server.js porque solo arranca el puerto
  collectCoverageFrom: ['src/**/*.js', '!src/server.js'],
  coverageReporters: ['text', 'text-summary', 'lcov'],
  testMatch: ['<rootDir>/tests/**/*.test.js']
};
