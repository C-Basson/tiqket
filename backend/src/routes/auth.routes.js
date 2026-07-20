const router = require('express').Router()
const { protect } = require('../middleware/auth')
const ctrl = require('../controllers/auth.controller')

router.post('/login', ctrl.login)
router.get('/me', protect, ctrl.me)

module.exports = router
