// mock-server.mjs
import express from 'express'
const app = express()
app.use(express.json())

// Log all requests
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`)
  next()
})

// Ledger API endpoints
app.get('/v2/version', (req, res) => {
  res.json({ version: '3.3.0' })
})

app.get('/v2/parties', (req, res) => {
  res.json({ partyDetails: [] })
})

app.get('/v2/parties/participant-id', (req, res) => {
  res.json({ participantId: 'PAR::mock-participant::1234567890abcdef' })
})

app.get('/v2/state/connected-synchronizers', (req, res) => {
  res.json({ 
    connectedSynchronizers: [{
      synchronizerId: 'global-domain::1234567890abcdef',
      name: 'Mock Synchronizer'
    }]
  })
})

app.post('/v2/interactive-submission/prepare', (req, res) => {
  // Mock prepare submission response
  // Generate a valid 32-byte hash in base64 STANDARD format (with padding)
  const mockHash = Buffer.from('0'.repeat(64), 'hex').toString('base64')
  res.json({
    preparedTransaction: 'bW9jay1wcmVwYXJlZC10cmFuc2FjdGlvbg==', // base64 "mock-prepared-transaction"
    preparedTransactionHash: mockHash // base64 with padding
  })
})

app.post('/v2/interactive-submission/execute', (req, res) => {
  // Mock execute submission response
  res.json({
    completionOffset: '1000',
    transactionId: 'mock-tx-id-' + Date.now(),
    status: 'success'
  })
})

// Validator API endpoints for topology/party management
app.post('/v2/topology/generate-external-party', (req, res) => {
  // Return a mock hash to sign
  res.json({ 
    multiHash: 'mockHashToSign123', 
    partyId: 'party::mock-party-id-123',
    displayName: req.body.displayName || 'Mock Party'
  })
})

app.post('/v2/topology/allocate-external-party', (req, res) => {
  // Return allocated party confirmation
  res.json({ 
    partyId: 'party::mock-party-id-123',
    allocated: true
  })
})

// Scan Proxy endpoints
app.get('/v0/scan-proxy/amulet-rules', (req, res) => {
  res.json({ 
    amulet_rules: {
      contract: {
        contractId: 'mock-contract-id',
        payload: {
          dso: 'DSO::mock-dso',
          configSchedule: {
            initialValue: {
              decentralizedSynchronizer: {
                activeSynchronizer: 'global-domain::1234567890abcdef'
              }
            },
            futureValues: []
          }
        }
      }
    }
  })
})

const PORT = process.env.PORT ? Number(process.env.PORT) : 3000

process.on('uncaughtException', (err) => {
	console.error('uncaughtException', err)
	process.exit(1)
})
process.on('unhandledRejection', (reason) => {
	console.error('unhandledRejection', reason)
	process.exit(1)
})

console.log(`Starting mock server - Node ${process.version} PID ${process.pid} (PORT=${PORT})`)
// Bind explicitly to IPv4 0.0.0.0 so localhost and 127.0.0.1 can connect reliably on Windows
app.listen(PORT, '0.0.0.0', function () {
	const a = this.address()
	console.log('✅ Mock Canton API running; server.address():', a)
	console.log(`✅ Mock Canton API running on http://0.0.0.0:${PORT}`)
})
