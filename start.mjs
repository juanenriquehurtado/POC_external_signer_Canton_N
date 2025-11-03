import { spawn } from 'child_process'
import { setTimeout as sleep } from 'timers/promises'

console.log('🚀 Starting Python signer, mock server, and client...')

// Start Python signer
const signer = spawn('python', ['python-signer/signer.py'], {
  stdio: ['ignore', 'inherit', 'inherit'],
  detached: false
})

signer.on('error', (err) => {
  console.error('Failed to start Python signer:', err)
  process.exit(1)
})

console.log(`Python signer started PID=${signer.pid}`)

await sleep(1000)

// Start mock server
const server = spawn('node', ['mock-server.mjs'], {
  stdio: ['ignore', 'inherit', 'inherit'],
  detached: false
})

server.on('error', (err) => {
  console.error('Failed to start mock server:', err)
  signer.kill()
  process.exit(1)
})

console.log(`Mock server started PID=${server.pid}`)

// Wait for server to be ready
await sleep(800)

// Run client
console.log('Running client...')
const client = spawn('node', ['allocate-and-ping.mjs'], {
  stdio: 'inherit'
})

client.on('exit', (code) => {
  console.log(`Client exited with code ${code}`)
  server.kill()
  signer.kill()
  process.exit(code)
})

process.on('SIGINT', () => {
  console.log('Shutting down...')
  server.kill()
  signer.kill()
  client.kill()
  process.exit(0)
})
