const jwt = require('jsonwebtoken')

// Echo role levels: lower = more access
const ROLES = {
  SYS_ROOT:      50,
  ADMIN:        100,
  QUEUE_MANAGER:200,
  TEAM_LEADER:  300,
  TRACER:       400,
  PATROL:       450,
  EDC:          500,
}

function protect(req, res, next) {
  const authHeader = req.headers.authorization
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'No token provided' })
  }
  const token = authHeader.split(' ')[1]
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET)
    req.clientId = req.user.client_id
    next()
  } catch {
    res.status(401).json({ success: false, error: 'Invalid or expired token' })
  }
}

function authorize(maxLevel) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ success: false, error: 'Not authenticated' })
    if (req.user.role_level > maxLevel) {
      return res.status(403).json({ success: false, error: 'Insufficient permissions' })
    }
    next()
  }
}

module.exports = { protect, authorize, ROLES }
