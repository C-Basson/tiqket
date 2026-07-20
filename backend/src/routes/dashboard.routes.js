const router = require('express').Router()
const { protect } = require('../middleware/auth')
const ctrl = require('../controllers/dashboard.controller')

router.get('/', protect, ctrl.stats)

module.exports = router
