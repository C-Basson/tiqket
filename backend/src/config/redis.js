const redis = require('redis')

let client = null

async function connectRedis() {
  if (!process.env.REDIS_URL) {
    console.warn('[Redis] REDIS_URL not set — realtime pub/sub disabled')
    return null
  }
  try {
    client = redis.createClient({
      url: process.env.REDIS_URL,
      socket: {
        connectTimeout: 3000,
        reconnectStrategy: false, // fail fast on startup; don't retry indefinitely
      },
    })
    client.on('error', () => {}) // suppress noisy error events after initial failure
    await client.connect()
    console.log('[Redis] Connected')
    return client
  } catch (err) {
    console.warn('[Redis] Unavailable — realtime pub/sub disabled:', err.message)
    client = null
    return null
  }
}

const getClient = () => client

module.exports = { connectRedis, getClient }
