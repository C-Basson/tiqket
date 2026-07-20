const sendSuccess = (res, data, statusCode = 200) =>
  res.status(statusCode).json({ success: true, data })

const sendError = (res, error, statusCode = 400) =>
  res.status(statusCode).json({ success: false, error })

module.exports = { sendSuccess, sendError }
