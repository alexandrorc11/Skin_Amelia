const { Router } = require('express');
const { authenticate, adminOnly } = require('../middlewares/authenticate');

const router = Router();

// todo lo que empiece con /api/admin pasa primero por aqui
// pide sesion (401 si no hay) y rol admin (403 si es cliente)
router.use(authenticate, adminOnly);

// pr 4 (admin) agrega aqui sus tres archivos de rutas
router.use(require('./admin.products.routes'));
router.use(require('./admin.categories.routes'));
router.use(require('./admin.brands.routes'));

module.exports = router;
