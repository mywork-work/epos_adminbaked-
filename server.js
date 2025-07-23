import http from 'http'
import app from './src/app.js'
import connectDB from './src/config/db.js'
import config from './src/config/config.js'
import { initSocket } from './src/config/socket.js'

const PORT = config.port

;(async () => {
  try {
    await connectDB()

    const server = http.createServer(app)

    // Initialize Socket.IO
    initSocket(server)

    server.listen(PORT, () => {
      console.log(`🚀 Server listening on port ${PORT}`)
      console.log(`📘 Swagger Docs: http://localhost:${PORT}/api-docs`)
    })
  } catch (error) {
    console.error('❌ Failed to start server:', error)
    process.exit(1)
  }
})()
