# AI Chatbot: Where to Put Your Token & Setup

## Current behavior (Gradio – no token in the app)

The chatbot uses your **FleetSaathi Navigator** Gradio Space:

- **URL:** `https://viditshah36-fleetsaathi.hf.space/gradio_api`
- **Endpoint:** `fleet_saathi_bot`

This Space is **public**, so **you do not put any token in the Angular app** for the chatbot. No API key is required in `environment.ts` or `environment.development.ts` for this path.

---

## When a token is needed

### 1. Firebase Cloud Functions (optional fallback)

If you use the **Firebase** path (when `gradioSpaceUrl` is not set), the backend calls the Hugging Face Inference API. Put the token **only on the server**, never in the frontend:

**Location:** `functions/.env` (file is gitignored; create it if it doesn’t exist)

```bash
# functions/.env
HF_API_KEY=hf_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

Or set it in Firebase config (production):

```bash
cd functions
firebase functions:config:set hf.apikey="hf_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
```

The Angular app never sees this key; only the Cloud Function uses it.

### 2. Direct Hugging Face Inference (optional, not recommended)

There is an optional fallback that calls the Hugging Face API **from the browser** when the Firebase callable fails. That path reads:

**Location:** `src/environments/environment.ts` (and similar env files)

```ts
huggingFaceApiKey: '',  // Optional: set only for local/dev; never commit real key.
```

- **Development:** You can set a HF token here for local testing if you disable or don’t use Gradio. **Do not commit a real token**; use env-specific files or leave it empty.
- **Production:** Leave this empty. Use the Gradio Space (no token) or Firebase (token in `functions/.env` / Firebase config) instead.

---

## Summary

| How you run the chatbot | Where to put token |
|-------------------------|--------------------|
| **Gradio Space** (current default) | **No token** – public Space |
| **Firebase (aiChat / aiChatHttp)** | **`functions/.env`** → `HF_API_KEY=hf_...` (or Firebase config in prod) |
| **Direct HF from browser** (fallback only) | **`environment*.ts`** → `huggingFaceApiKey: 'hf_...'` (dev only; do not commit) |

For normal use with the FleetSaathi Navigator Space, you don’t need to put a token anywhere.
