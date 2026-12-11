const { Router } = require('express');
const validate = require('../middlewares/validate');
const { idParam } = require('../validators/common.validator');
const schemas = require('../validators/admin.validator');
const controller = require('../controllers/admin.controller');

// inventario y reportes (cu-11 a cu-13) y ya estan protegidas por admin.routes.js
const router = Router();
router.get('/inventory', controller.inventory);
router.patch('/products/:id/stock', validate(idParam, 'params'), validate(schemas.stock), controller.setStock);
router.get('/reports/sales', validate(schemas.reportPeriod, 'query'), controller.salesReport);

module.exports = router;
