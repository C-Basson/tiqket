const router = require('express').Router()

router.use('/auth',      require('./auth.routes'))
router.use('/requests',  require('./requests.routes'))
router.use('/sla',       require('./sla.routes'))
router.use('/audit',     require('./audit.routes'))
router.use('/dashboard', require('./dashboard.routes'))
router.use('/users',     require('./users.routes'))

module.exports = router
