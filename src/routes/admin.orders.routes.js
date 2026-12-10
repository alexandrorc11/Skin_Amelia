const { Router } = require('express');
const validate = require('../middlewares/validate');
const { idParam } = require('../validators/common.validator');
const schemas = require('../validators/order.validator');
const controller = require('../controllers/order.controller');

// pedidos de todos los clientes (cu-12) y ya estan protegidas por admin.routes.js
const router = Router();
router.get('/orders', validate(schemas.orderFilters, 'query'), controller.listAll);
router.patch('/orders/:id/status', validate(idParam, 'params'), validate(schemas.orderStatus), controller.changeStatus);

module.exports = router;
