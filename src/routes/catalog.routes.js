const { Router } = require('express');
const validate = require('../middlewares/validate');
const { idParam } = require('../validators/common.validator');
const { listQuery } = require('../validators/product.validator');
const productController = require('../controllers/product.controller');
const lookupController = require('../controllers/lookup.controller');
const { categoria, marca } = require('../models/lookup.model');

const categories = lookupController(categoria, 'Categoría');
const brands = lookupController(marca, 'Marca');

// rutas publicas: cualquier persona puede ver el catalogo sin iniciar sesion
const router = Router();
router.get('/products', validate(listQuery, 'query'), productController.listPublic);
router.get('/products/:id', validate(idParam, 'params'), productController.getPublic);
router.get('/categories', categories.list);
router.get('/brands', brands.list);

module.exports = router;
