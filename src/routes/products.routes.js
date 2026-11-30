const { Router } = require('express');
const validate = require('../middlewares/validate');
const { idParam } = require('../validators/common.validator');
const { productFilters } = require('../validators/product.validator');
const controller = require('../controllers/product.controller');

// rutas publicas. cualquiera las puede ver sin iniciar sesion
const router = Router();
router.get('/products', validate(productFilters, 'query'), controller.listPublic);
router.get('/products/:id', validate(idParam, 'params'), controller.getPublic);

module.exports = router;
