FastAPI signer POC

This small FastAPI app provides a /sign endpoint that mirrors the JSON shape expected by `allocate-and-ping.mjs` in the parent folder.

Install:

- Create a virtualenv and activate it
- pip install -r requirements.txt

Run:

python signer.py

The server listens on port 8443 and responds to POST /sign with JSON {"signatureBase64Url": "..."} for a given {"hashBase64Url": "..."}.

Notes:
- This is a POC and uses a deterministic fake signature. Replace with real crypto signing using your private key.
