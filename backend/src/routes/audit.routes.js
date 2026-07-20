const router = require('express').Router()
const { protect, authorize } = require('../middleware/auth')
const ctrl = require('../controllers/audit.controller')

router.get('/', protect, authorize(100), ctrl.list)

module.exports = router
