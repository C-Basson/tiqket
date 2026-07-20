require('dotenv').config()
const http = require('http')
const { Server } = require('socket.io')
const jwt = require('jsonwebtoken')
const app = require('./app')
const sequelize = require('./config/database')
const { connectRedis } = require('./config/redis')
const { init: initRealtime } = require('./services/realtimeService')

const PORT = process.env.PORT || 4000

async function start() {
  try {
    await sequelize.authenticate()
    console.log('[DB] PostgreSQL connected')

    const redisClient = await connectRedis()

    const server = http.createServer(app)
    const io = new Server(server, {
      cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:5173',
        credentials: true,
      },
    })

    io.use((socket, next) => {
      const token = socket.handshake.auth?.token
      if (!token) return next(new Error('Authentication required'))
      try {
        socket.user = jwt.verify(token, process.env.JWT_SECRET)
        next()
      } catch {
        next(new Error('Invalid token'))
      }
    })

    io.on('connection', (socket) => {
      const { id, client_id } = socket.user
      socket.join(`client:${client_id}`)
      socket.join(`user:${id}`)
      console.log(`[Socket] User ${id} connected`)
      socket.on('disconnect', () => console.log(`[Socket] User ${id} disconnected`))
    })

    initRealtime(io, redisClient)

    server.listen(PORT, () => {
      console.log(`[Server] Tiqket API running on port ${PORT}`)
      console.log(`[Server] Health: http://localhost:${PORT}/health`)
    })
  } catch (err) {
    console.error('[Server] Failed to start:', err.message)
    process.exit(1)
  }
}

start()
