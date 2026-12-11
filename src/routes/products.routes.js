const { Router } = require('express');
const validate = require('../middlewares/validate');
const { idParam } = require('../validators/common.validator');
const { productFilters } = require('../validators/product.validator');
const controller = require('../controllers/product.controller');

// rutas publicas que cualquiera puede ver sin iniciar sesion
const router = Router();
router.get('/products', validate(productFilters, 'query'), controller.listPublic);
// featured va antes de :id para que express no lo confunda con un id
router.get('/products/featured', controller.featured);
router.get('/products/:id', validate(idParam, 'params'), controller.getPublic);

module.exports = router;
