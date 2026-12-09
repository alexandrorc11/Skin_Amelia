const { Router } = require('express');
const validate = require('../middlewares/validate');
const { authenticate, clientOnly } = require('../middlewares/authenticate');
const { idParam } = require('../validators/common.validator');
const schemas = require('../validators/order.validator');
const controller = require('../controllers/order.controller');

// pedidos del cliente. pide sesion de cliente
const router = Router();
router.use(authenticate, clientOnly);

router.post('/', validate(schemas.checkout), controller.checkout);
router.get('/', controller.listMine);
router.get('/:id', validate(idParam, 'params'), controller.getMine);

module.exports = router;
