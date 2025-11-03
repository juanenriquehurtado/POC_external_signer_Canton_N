# Canton External Signer POC

Proof of concept demonstrating external signing for Canton Network, allowing clients (e.g., DBS Bank) to keep private keys in their own HSM while HydraX validator handles transaction coordination.

## 1. What It Does

### 1.1 File Structure

```
├── python-signer/           # DBS Bank HSM simulator
│   ├── signer.py           # FastAPI server with Ed25519 signing
│   └── requirements.txt    # Python dependencies
├── mock-server.mjs         # HydraX validator API simulator
├── allocate-and-ping.mjs   # Client app using Canton SDK
├── start.mjs               # Orchestrates all 3 processes
├── .env                    # Configuration (ports, keys)
└── package.json            # Node.js dependencies
```

### 1.2 Tech Stack

**Encoding:**
- Hashes: base64url (URL-safe, `-_` instead of `+/`)
- Signatures: base64 standard (with `+/=`)
- Conversion happens in `signViaSigner()` helper

**Node.js + Canton:**
- `@canton-network/wallet-sdk` v0.9.0
- LedgerController, ValidatorController, TopologyController
- Mock server simulates Ledger API (v2), Scan Proxy (v0)

**Python + Crypto:**
- FastAPI + `cryptography` library
- Ed25519 signing (fixed seed for reproducibility)
- Returns base64 signatures compatible with tweetnacl

### 1.3 Flow

1. **Party Creation:** Generate namespace from public key, simulate topology transactions
2. **Signing:** Client sends hash → Python signer → returns signature
3. **Execution:** Submit signed transaction to mock Canton APIs
4. **Success:** Ping command executed with valid Ed25519 signature

**Next Steps:**
- Replace mock-server with real HydraX Canton node
- Integrate Python signer with actual HSM (Thales/AWS CloudHSM)
- Deploy to Canton DevNet with real gRPC topology APIs

---

## 2. How to Run Locally

### Prerequisites
- Node.js v18+
- Python 3.8+
- Windows/Mac/Linux

### Setup

```bash
# 1. Install dependencies
npm install
cd python-signer && pip install -r requirements.txt && cd ..

# 2. Run the POC
node start.mjs
```

### Expected Output

```
✅ Python Signer started
📝 Public Key (base64): UuATVJd4T5BPNmxw95QERjB4VfovGKs2OrfDcFMV+iQ=
✅ Mock Canton API running on http://0.0.0.0:3000
✅ Connected to topology
📥 Received hash... ✍️ Signature bytes length: 64
✅ Topology signed via external signer
📥 Received hash... ✍️ Signature bytes length: 64
✅ Ping executed successfully!
🎉 External signer POC completed successfully on Canton DevNet
```

### Ports Used
- `3000` - Mock Canton APIs (Ledger/Validator/Scan)
- `8443` - Python external signer

### Troubleshooting

**Port in use error:**
```bash
taskkill /F /IM python.exe
taskkill /F /IM node.exe
```

**Public key mismatch:**
- `.env` contains the fixed public key (`UuATVJd4T5BP...`)
- If signer regenerates key, update `.env` with new value from console

### Files You Can Modify

- **`.env`** - Change ports or party hint
- **`python-signer/signer.py`** - Change `FIXED_SEED` for different key pair
- **`allocate-and-ping.mjs`** - Add more transaction types

---

**Architecture:** Client (Node.js) ← HTTP → Mock Canton (Express) + External Signer (Python/FastAPI)  
**Production:** Replace mock-server with real Canton node, integrate HSM with signer
