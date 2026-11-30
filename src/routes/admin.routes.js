const { Router } = require('express');
const validate = require('../middlewares/validate');
const { authenticate, onlyAdmin } = require('../middlewares/auth');
const { idParam } = require('../validators/common.validator');
const validator = require('../validators/product.validator');
const productController = require('../controllers/product.controller');
const lookupController = require('../controllers/lookup.controller');
const { categoria, marca } = require('../models/lookup.model');

const categories = lookupController(categoria, 'Categoría');
const brands = lookupController(marca, 'Marca');

const router = Router();

// todo lo que cuelga de /api/admin pide sesion y rol de administradora
// se pone una sola vez aqui para que ninguna ruta nueva se nos olvide proteger
router.use(authenticate, onlyAdmin);

router.get('/products', validate(validator.listQuery, 'query'), productController.listAdmin);
router.post('/products', validate(validator.product), productController.create);
router.put('/products/:id', validate(idParam, 'params'), validate(validator.product), productController.update);
router.patch('/products/:id/status', validate(idParam, 'params'), validate(validator.productStatus), productController.setStatus);

router.post('/categories', validate(validator.lookupName), categories.create);
router.put('/categories/:id', validate(idParam, 'params'), validate(validator.lookupName), categories.update);
router.post('/brands', validate(validator.lookupName), brands.create);
router.put('/brands/:id', validate(idParam, 'params'), validate(validator.lookupName), brands.update);

module.exports = router;
