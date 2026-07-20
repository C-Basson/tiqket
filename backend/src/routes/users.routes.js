const router = require('express').Router()
const { protect } = require('../middleware/auth')
const { User } = require('../models')
const { sendSuccess } = require('../utils/response')

// Get agents/team leaders for assignee dropdown
router.get('/', protect, async (req, res, next) => {
  try {
    const users = await User.findAll({
      where: { client_id: req.clientId },
      attributes: ['id', 'name', 'email', 'role_level', 'avatar_url'],
      order: [['name', 'ASC']],
    })
    sendSuccess(res, users)
  } catch (err) { next(err) }
})

module.exports = router
