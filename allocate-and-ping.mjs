import 'dotenv/config'
import fetch from 'node-fetch'
import { v4 as uuidv4 } from 'uuid'
import pino from 'pino'
import {
  WalletSDKImpl,
  LedgerController,
  ValidatorController,
  TokenStandardController,
  TopologyController,
} from '@canton-network/wallet-sdk'

// --- CONFIG ---
const log = pino({ level: 'info' })
const {
  LEDGER_JSON_API,
  VALIDATOR_API,
  SCAN_PROXY,
  SIGNER_URL,
  PUBLIC_KEY_BASE64URL,
  PARTY_HINT,
} = process.env

// --- Helper to sign via your local FastAPI signer ---
async function signViaSigner(hashBase64) {
  // Convert base64 standard to base64url for the signer
  const hashBase64Url = hashBase64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
  
  const res = await fetch(`${SIGNER_URL}/sign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ hashBase64Url }),
  })
  if (!res.ok) throw new Error(`Signer error: ${res.status}`)
  const data = await res.json()
  // signatureBase64Url is actually base64 standard from Python signer
  return data.signatureBase64Url
}

// --- MAIN FLOW ---
async function main() {
  log.info('🚀 Starting Canton DevNet external signer POC (no OIDC mode)')

  // Dummy auth factory (DevNet: no login required)
  const authFactory = () => {
    const fakeAuth = {
      userId: "enrique-devnet",
      getAccessToken: async () => "",
      getUserToken: async () => "",
      getAdminToken: async () => "",
      getUserId: () => "enrique-devnet",
    }
    return fakeAuth
  }

  const ledgerFactory = (u, a) =>
    new LedgerController(u, new URL(LEDGER_JSON_API), undefined, false, a)
  const validatorFactory = (u, a) =>
    new ValidatorController(u, new URL(VALIDATOR_API), a)
  const tokenStandardFactory = (u, a) =>
    new TokenStandardController(
      u,
      new URL(LEDGER_JSON_API),
      new URL(VALIDATOR_API),
      undefined,
      a
    )
  const topologyFactory = (u, a, syncId) =>
    new TopologyController(
      'localhost:3000', // adminApiUrl - mock server (will be ignored, gRPC not mocked)
      new URL(VALIDATOR_API), // baseUrl for HTTP REST calls
      u,
      a,
      syncId
    )

  // --- configure the SDK ---
  const sdk = new WalletSDKImpl().configure({
    logger: console,
    authFactory,
    ledgerFactory,
    validatorFactory,
    tokenStandardFactory,
    topologyFactory,
  })

  await sdk.connect()
  await sdk.connectAdmin()

  try {
    await sdk.connectTopology(new URL(SCAN_PROXY))
    log.info('✅ Connected to topology')
  } catch (e) {
    console.warn("⚠️ Skipping ScanProxy connection (DevNet UI only)")
    console.error('Topology connection error:', e)
  }

  const pub = PUBLIC_KEY_BASE64URL
  log.info({ pub }, 'Using external signer public key')

  // === 1️⃣ Simulate external party preparation (skip gRPC generateTransactions)
  // In production, this would call prepareExternalPartyTopology which requires gRPC
  // For POC: we'll manually create the party structure
  log.info('🔑 Simulating external party topology preparation (gRPC not mocked)...')
  
  const { TopologyController: TC } = await import('@canton-network/wallet-sdk')
  const namespace = TC.createFingerprintFromPublicKey(pub)
  const partyId = `${PARTY_HINT}::${namespace}`
  
  // Mock prepared party (in production, this comes from prepareExternalPartyTopology)
  const mockPreparedParty = {
    partyId,
    namespace,
    combinedHash: Buffer.from('mock-combined-hash-for-poc').toString('base64'), // This would be real hash
    txHashes: [], // These would be real transaction hashes
    partyTransactions: [], // These would be real serialized transactions
  }
  
  log.info({ 
    partyId: mockPreparedParty.partyId, 
    namespace: mockPreparedParty.namespace,
  }, 'Simulated party topology')

  // === 2️⃣ Sign the combinedHash via external signer
  // mockPreparedParty.combinedHash is base64, signViaSigner will convert to base64url
  const signedHash = await signViaSigner(mockPreparedParty.combinedHash)
  log.info('✅ Topology signed via external signer')

  // === 3️⃣ Skip submitExternalPartyTopology (requires gRPC)
  // In production: await sdk.topology.submitExternalPartyTopology(signedHash, mockPreparedParty)
  log.warn('⚠️  Skipping submitExternalPartyTopology (requires gRPC admin API)')
  log.info({ partyId: mockPreparedParty.partyId }, '✅ External party simulated')
  
  const allocated = { partyId: mockPreparedParty.partyId }

  // === 4️⃣ Ping transaction test
  await sdk.setPartyId(allocated.partyId)
  log.info('Creating ping command...')
  const ping = sdk.userLedger.createPingCommand(allocated.partyId)
  const prepared = await sdk.userLedger.prepareSubmission(ping, uuidv4())
  log.info({ preparedTransactionHash: prepared.preparedTransactionHash }, 'Signing ping transaction...')
  const cmdSig = await signViaSigner(prepared.preparedTransactionHash)
  log.info('Executing ping...')
  const submissionId = uuidv4()
  const exec = await sdk.userLedger.executeSubmission(
    prepared,
    cmdSig,
    pub,
    submissionId
  )

  log.info({ exec }, '✅ Ping executed successfully!')
  log.info('🎉 External signer POC completed successfully on Canton DevNet')
}

// Run main
main().catch((err) => {
  console.error('❌ Error running allocate-and-ping.mjs')
  console.error(err)
  process.exit(1)
})
