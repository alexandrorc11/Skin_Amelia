const { Router } = require('express');
const controller = require('../controllers/category.controller');

// ruta publica. sirve para llenar el filtro de categorias del catalogo
const router = Router();
router.get('/categories', controller.list);

module.exports = router;
