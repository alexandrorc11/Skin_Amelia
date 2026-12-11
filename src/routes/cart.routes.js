const { Router } = require('express');
const validate = require('../middlewares/validate');
const { authenticate, clientOnly } = require('../middlewares/authenticate');
const schemas = require('../validators/cart.validator');
const controller = require('../controllers/cart.controller');

// todo el carrito pide sesion de cliente (401 sin sesion y 403 si es la administradora)
const router = Router();
router.use(authenticate, clientOnly);

router.get('/', controller.get);
router.post('/items', validate(schemas.addItem), controller.addItem);
router.put('/items/:productId', validate(schemas.productParam, 'params'), validate(schemas.updateItem), controller.updateItem);
router.delete('/items/:productId', validate(schemas.productParam, 'params'), controller.removeItem);

module.exports = router;
