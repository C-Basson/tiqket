let io = null
let redisPublisher = null

function init(socketIO, redisClient) {
  io = socketIO
  redisPublisher = redisClient

  if (redisClient) {
    // Subscribe to events published by other instances
    const subscriber = redisClient.duplicate()
    subscriber.connect().then(() => {
      subscriber.subscribe('tiqket:events', (message) => {
        try {
          const { event, data } = JSON.parse(message)
          if (io && data.client_id) {
            io.to(`client:${data.client_id}`).emit(event, data)
          }
        } catch {}
      })
      subscriber.subscribe('tiqket:user-events', (message) => {
        try {
          const { userId, payload } = JSON.parse(message)
          if (io) io.to(`user:${userId}`).emit('notification', payload)
        } catch {}
      })
    })
  }
}

function emit(event, data) {
  if (io && data.client_id) {
    io.to(`client:${data.client_id}`).emit(event, data)
  }
  if (redisPublisher) {
    redisPublisher.publish('tiqket:events', JSON.stringify({ event, data })).catch(() => {})
  }
}

// Targeted, per-user push — uses the `user:{id}` room every socket already joins on connect.
function notifyUser(userId, payload) {
  if (io) io.to(`user:${userId}`).emit('notification', payload)
  if (redisPublisher) {
    redisPublisher.publish('tiqket:user-events', JSON.stringify({ userId, payload })).catch(() => {})
  }
}

module.exports = { init, emit, notifyUser }
