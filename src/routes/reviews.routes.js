const { Router } = require('express');
const validate = require('../middlewares/validate');
const { authenticate, clientOnly } = require('../middlewares/authenticate');
const { idParam } = require('../validators/common.validator');
const { review } = require('../validators/review.validator');
const controller = require('../controllers/review.controller');

// ver las resenas es publico pero escribir una pide sesion de cliente
const router = Router();
router.get('/products/:id/reviews', validate(idParam, 'params'), controller.list);
router.post('/products/:id/reviews', authenticate, clientOnly, validate(idParam, 'params'), validate(review), controller.create);

module.exports = router;
