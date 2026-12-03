const { Router } = require('express');
const controller = require('../controllers/brand.controller');

// ruta publica. sirve para llenar el filtro de marcas del catalogo
const router = Router();
router.get('/brands', controller.list);

module.exports = router;
