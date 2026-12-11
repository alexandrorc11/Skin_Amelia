const { Router } = require('express');
const { authenticate, adminOnly } = require('../middlewares/authenticate');

const router = Router();

// todo lo que empieza con /api/admin pasa primero por aqui
// pide sesion (401 si no hay) y rol admin (403 si es cliente)
router.use(authenticate, adminOnly);

router.use(require('./admin.products.routes'));
router.use(require('./admin.categories.routes'));
router.use(require('./admin.brands.routes'));
router.use(require('./admin.orders.routes'));
router.use(require('./admin.inventory.routes'));

module.exports = router;
