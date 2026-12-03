const { Router } = require('express');
const validate = require('../middlewares/validate');
const { authenticate } = require('../middlewares/authenticate');
const { loginLimiter } = require('../middlewares/rateLimiters');
const schemas = require('../validators/auth.validator');
const controller = require('../controllers/auth.controller');

// recibe el limite de login desde la app para poder cambiarlo en los tests
module.exports = ({ loginLimit }) => {
  const router = Router();
  router.post('/register', validate(schemas.register), controller.register);
  router.post('/login', loginLimiter(loginLimit), validate(schemas.login), controller.login);
  router.get('/profile', authenticate, controller.profile);
  return router;
};
