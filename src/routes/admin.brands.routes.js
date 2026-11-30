const { Router } = require('express');
const validate = require('../middlewares/validate');
const { idParam } = require('../validators/common.validator');
const { nameBody } = require('../validators/name.validator');
const controller = require('../controllers/brand.controller');

// ya estan protegidas por admin.routes.js
const router = Router();
router.post('/brands', validate(nameBody), controller.create);
router.put('/brands/:id', validate(idParam, 'params'), validate(nameBody), controller.update);

module.exports = router;
