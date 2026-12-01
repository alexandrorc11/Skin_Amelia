const path = require('path');
const { defineConfig } = require('@playwright/test');
const { PORT, ADMIN } = require('./data');

module.exports = defineConfig({
  testDir: __dirname,
  testMatch: '*.spec.js',
  timeout: 30000,
  // un solo worker porque todas las pruebas comparten la misma base
  workers: 1,
  reporter: [['list']],
  use: { baseURL: `http://localhost:${PORT}`, headless: true },
  webServer: {
    command: 'node e2e/start-server.js',
    cwd: path.join(__dirname, '..'),
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: false,
    timeout: 30000,
    env: {
      NODE_ENV: 'development',
      PORT: String(PORT),
      // en false para que un .env local con productos de ejemplo no cambie la prueba
      SEED_DEMO: 'false',
      JWT_SECRET: 'secreto-solo-para-e2e-0123456789-abcdefghijklmnop',
      DB_PATH: path.join(__dirname, '../data/e2e.db'),
      ADMIN_EMAIL: ADMIN.email,
      ADMIN_PASSWORD: ADMIN.password
    }
  }
});
