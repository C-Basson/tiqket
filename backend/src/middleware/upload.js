const crypto = require('crypto')
const path = require('path')
const multer = require('multer')
const { sendError } = require('../utils/response')

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads')
const MAX_FILE_SIZE = 15 * 1024 * 1024 // 15MB

// Extension is trusted only for display/storage naming — the stored file name is
// always a fresh UUID, never derived from user input, to rule out path traversal.
const ALLOWED_MIME_TYPES = new Set([
  'image/png', 'image/jpeg', 'image/gif', 'image/webp',
  'application/pdf',
  'text/plain', 'text/csv',
  'application/zip',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
])

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).slice(0, 10)
    cb(null, `${crypto.randomUUID()}${ext}`)
  },
})

const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(new Error('File type not allowed'))
    }
    cb(null, true)
  },
})

function uploadSingle(req, res, next) {
  upload.single('file')(req, res, (err) => {
    if (!err) return next()
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? `File exceeds the ${MAX_FILE_SIZE / (1024 * 1024)}MB limit`
      : err.message
    sendError(res, message, 400)
  })
}

module.exports = { uploadSingle, UPLOAD_DIR, MAX_FILE_SIZE }
