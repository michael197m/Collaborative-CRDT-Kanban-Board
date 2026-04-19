import http from 'node:http'
import { WebSocketServer } from 'ws'
import { setupWSConnection } from 'y-websocket/bin/utils'

const port = parsePort(process.env.PORT) ?? 1234
const host = process.env.HOST ?? '127.0.0.1'

const server = http.createServer((request, response) => {
  if (request.url === '/health') {
    response.writeHead(200, { 'Content-Type': 'application/json' })
    response.end(JSON.stringify({ ok: true, port }))
    return
  }

  response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' })
  response.end('Yjs sync server is running.\n')
})

const websocketServer = new WebSocketServer({ noServer: true })

server.on('upgrade', (request, socket, head) => {
  websocketServer.handleUpgrade(request, socket, head, (connection) => {
    setupWSConnection(connection, request)
  })
})

server.listen(port, host, () => {
  console.log(`y-websocket sync server listening on http://${host}:${port}`)
})

server.on('error', (error) => {
  console.error(`sync server failed to start: ${error.message}`)
  process.exit(1)
})

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    websocketServer.close()
    server.close(() => {
      process.exit(0)
    })
  })
}

function parsePort(value) {
  if (!value) {
    return null
  }

  const parsed = Number.parseInt(value, 10)

  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`Invalid PORT value: ${value}`)
  }

  return parsed
}
