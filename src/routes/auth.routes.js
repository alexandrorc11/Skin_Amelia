const { Router } = require('express');
const validate = require('../middlewares/validate');
const { authenticate } = require('../middlewares/auth');
const { loginLimiter } = require('../middlewares/rateLimiters');
const validator = require('../validators/auth.validator');
const controller = require('../controllers/auth.controller');

// recibe el limite de login para poder cambiarlo en las pruebas
module.exports = ({ loginLimit }) => {
  const router = Router();
  router.post('/register', validate(validator.register), controller.register);
  router.post('/login', loginLimiter(loginLimit), validate(validator.login), controller.login);
  router.get('/profile', authenticate, controller.profile);
  return router;
};
