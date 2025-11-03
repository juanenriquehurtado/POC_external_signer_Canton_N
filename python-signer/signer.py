from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import base64
import uvicorn
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from cryptography.hazmat.primitives import serialization

app = FastAPI()

# Fixed Ed25519 private key for POC (in production, load from secure storage)
# Create a consistent 32-byte seed (exactly 32 bytes!)
FIXED_SEED = b'canton-external-signer-poc!!' + b'\x00\x00\x00\x00' # pad to 32 bytes
assert len(FIXED_SEED) == 32, f"Seed must be 32 bytes, got {len(FIXED_SEED)}"
private_key = Ed25519PrivateKey.from_private_bytes(FIXED_SEED)
public_key = private_key.public_key()

# Get public key in base64 STANDARD format for SDK (not base64url)
public_key_bytes = public_key.public_bytes(
    encoding=serialization.Encoding.Raw,
    format=serialization.PublicFormat.Raw
)
PUBLIC_KEY_BASE64 = base64.b64encode(public_key_bytes).decode('ascii')

print(f"✅ Python Signer started")
print(f"📝 Public Key (base64): {PUBLIC_KEY_BASE64}")
print(f"⚠️  Update .env with: PUBLIC_KEY_BASE64URL={PUBLIC_KEY_BASE64}")

class SignRequest(BaseModel):
    hashBase64Url: str

class SignResponse(BaseModel):
    signatureBase64Url: str


def base64url_decode(s: str) -> bytes:
    # base64url to bytes
    padding = '=' * (-len(s) % 4)
    return base64.urlsafe_b64decode(s + padding)


def base64_standard_encode(b: bytes) -> str:
    # Returns base64 STANDARD encoding (with + and /) not base64url
    return base64.b64encode(b).decode('ascii')


@app.post("/sign", response_model=SignResponse)
async def sign(req: SignRequest):
    print(f"📥 Received hash (base64url): {req.hashBase64Url}")
    try:
        hash_bytes = base64url_decode(req.hashBase64Url)
        print(f"📥 Decoded hash bytes length: {len(hash_bytes)}")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"bad base64url: {e}")

    # Sign with Ed25519 private key
    signature_bytes = private_key.sign(hash_bytes)
    print(f"✍️  Signature bytes length: {len(signature_bytes)}")
    
    # Return as base64 STANDARD (not base64url) because SDK expects standard base64
    sig_b64 = base64_standard_encode(signature_bytes)
    print(f"📤 Returning signature (base64): {sig_b64}")
    return {"signatureBase64Url": sig_b64}


@app.get("/health")
async def health():
    return {"status": "ok", "publicKey": PUBLIC_KEY_BASE64}


if __name__ == '__main__':
    uvicorn.run(app, host='0.0.0.0', port=8443)
