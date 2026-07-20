function errorHandler(err, req, res, next) {
  console.error('[Error]', req.method, req.originalUrl, '-', err.message)
  if (err.sql) console.error('[Error] SQL:', err.sql)
  console.error(err.stack)
  const status = err.status || err.statusCode || 500
  res.status(status).json({
    success: false,
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  })
}

module.exports = errorHandler
