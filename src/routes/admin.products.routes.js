const { Router } = require('express');
const validate = require('../middlewares/validate');
const { idParam } = require('../validators/common.validator');
const schemas = require('../validators/product.validator');
const controller = require('../controllers/product.controller');

// ya estan protegidas por admin.routes.js
const router = Router();
router.get('/products', validate(schemas.productFilters, 'query'), controller.listAdmin);
router.post('/products', validate(schemas.product), controller.create);
router.put('/products/:id', validate(idParam, 'params'), validate(schemas.product), controller.update);
router.patch('/products/:id/status', validate(idParam, 'params'), validate(schemas.productStatus), controller.setActive);

module.exports = router;
