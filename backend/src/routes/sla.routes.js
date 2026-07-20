const router = require('express').Router()
const { protect, authorize } = require('../middleware/auth')
const ctrl = require('../controllers/sla.controller')

router.get('/',      protect,              ctrl.list)
router.post('/',     protect, authorize(200), ctrl.create)
router.get('/:id',   protect,              ctrl.getOne)
router.patch('/:id', protect, authorize(200), ctrl.update)
router.delete('/:id',protect, authorize(100), ctrl.remove)

module.exports = router
