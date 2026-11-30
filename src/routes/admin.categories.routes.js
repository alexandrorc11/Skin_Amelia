const { Router } = require('express');
const validate = require('../middlewares/validate');
const { idParam } = require('../validators/common.validator');
const { nameBody } = require('../validators/name.validator');
const controller = require('../controllers/category.controller');

// ya estan protegidas por admin.routes.js
const router = Router();
router.post('/categories', validate(nameBody), controller.create);
router.put('/categories/:id', validate(idParam, 'params'), validate(nameBody), controller.update);

module.exports = router;
