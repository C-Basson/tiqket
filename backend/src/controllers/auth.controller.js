const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { User } = require('../models')
const { sendSuccess, sendError } = require('../utils/response')

const STATUS_TRANSITIONS = {
  OPEN:        ['IN_PROGRESS', 'PENDING', 'CLOSED'],
  IN_PROGRESS: ['PENDING', 'RESOLVED', 'CLOSED'],
  PENDING:     ['IN_PROGRESS', 'CLOSED'],
  RESOLVED:    ['CLOSED'],
  CLOSED:      [],
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body
    if (!email || !password) return sendError(res, 'Email and password required')

    const user = await User.findOne({ where: { email: email.toLowerCase() } })
    if (!user) return sendError(res, 'Invalid credentials', 401)

    const valid = await bcrypt.compare(password, user.password)
    if (!valid) return sendError(res, 'Invalid credentials', 401)

    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name, role_level: user.role_level, client_id: user.client_id },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    )

    sendSuccess(res, {
      token,
      user: { id: user.id, name: user.name, email: user.email, role_level: user.role_level, client_id: user.client_id },
    })
  } catch (err) { next(err) }
}

async function me(req, res) {
  const user = await User.findByPk(req.user.id, {
    attributes: ['id', 'name', 'email', 'role_level', 'client_id', 'avatar_url'],
  })
  sendSuccess(res, user)
}

module.exports = { login, me }
