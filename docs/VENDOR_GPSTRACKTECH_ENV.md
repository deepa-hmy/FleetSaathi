# GPSTrackTech vendor video — configuration

## Angular — **where to put the vendor API key**

`ng serve` / `npm run dev` uses the **`development`** build, which **replaces** `src/environments/environment.ts` with **`src/environments/environment.development.ts`** (`angular.json` → `fileReplacements`).  
So values you add **only** to `environment.ts` are **ignored** while serving locally.

**Use a single file:** `src/environments/environment.vendor.shared.ts` — it is merged into every environment file (`environment.ts`, `environment.development.ts`, `environment.prod.ts`, etc.) via `...gpstracktechVendorConfig`.

Set **`gpstracktechVendorApiKey`** there, then restart the dev server.

### Why Postman works but the browser “has no `key` header”

Cross-origin calls from the app (`localhost` → `https://y.gpstracktech.com`) trigger **CORS**. Unless the vendor lists `key` in `Access-Control-Allow-Headers`, the **browser may drop** custom headers on the real request — Postman/curl are not subject to CORS.

**Mitigations in this repo:**

1. **`ng serve` dev proxy** — `environment.development.ts` sets `gpstracktechVendorHttpProxyBase: '/gpstracktech-vendor'` (used **only** by `HttpClient`). `gpstracktechVendorApiBase` stays `https://y.gpstracktech.com/api` so §4.3 **iframes** load the real vendor app, not `localhost:4200` (which would show FleetSaathi). See `proxy.conf.js` → vendor `/api`.
2. **Query string** — `?key=…&accessCode=…` is appended on vendor POST URLs (same idea as the §4.3 iframe), so auth still reaches the server if headers are stripped.

### Headers + body

- **Headers:** `key`, `accessCode`, `version`, `Accept-Language`, `Content-Type` (same token for `key` and `accessCode` where applicable).
- **JSON body:** many routes require **`accessCode`** (and often **`key`**, same token) on the request JSON. If those are missing, the API may still return `{ "code": 504, "msg": "Access code missing" }`.
- **Debug:** the app logs a collapsed group `[GPSTrackTech] POST /video/devRecordQuery — exact outbound request` (and for `timingPhotoSet`) with **full URL, headers, and body** — expand it in DevTools to verify what left the browser. **Contains secrets**; remove logging when done debugging.

In **non-production** builds, the browser console logs `[VENDOR][debug] … token length=…` so you can confirm a token is attached **without** printing the full secret.

## Angular (`src/environments/environment.ts`)

These keys live in **`environment.vendor.shared.ts`** (spread into each env file):

| Key | Purpose |
|-----|---------|
| `gpstracktechVendorApiKey` | Vendor `key` header for `timingPhotoSet`, §4.3 `devRecordQuery` / `multi/list`, etc. |
| `gpstracktechVendorAccessCode` | Optional. `accessCode` header + JSON field; if empty, the API key is used for both. |
| `hlsServer` / `hlsServerFallback` | **FleetSaathi** JT1078/HLS base (not GPSTrackTech). Defined in `environment.vendor.shared.ts` — change there to move off `fs-dashcam.fleetsaathi.com`. |
| `gpstracktechVendorApiBase` | Public vendor API origin (§4.3 iframe, absolute URLs). Default `https://y.gpstracktech.com/api`. |
| `gpstracktechVendorHttpProxyBase` | Optional; dev-only path for `HttpClient` (`/gpstracktech-vendor` + proxy). **Do not** point this at localhost for iframes. |
| `gpstracktechVendorPlaybackLookbackMin` | Minutes of history for §4.3 playback queries (default `120`). |
| `vendorDummyVideoFallbackUrl` | Optional MP4 if §4.3 returns no `previewPath` (usually empty). |

Mock mode loads the test clip from **§4.3** (`devRecordQuery` + `multi/list` → `previewPath`), not a fixed sample URL. See `docs/API_SECTION_43_VENDOR_VIDEO.md`.

## Security

- Anything in `environment.ts` is **bundled into the browser** and can be read from DevTools.
- For a **secret** API key in production, **do not** rely on the Angular env file alone. Prefer:
  - A **server-side proxy** (e.g. your GPS/Node service) that adds the `key` header and forwards requests to GPSTrackTech, or
  - **Firebase Functions / Cloud Run** with the key in **runtime config** or **Secret Manager**.

## `.env` files

This project’s default Angular build does **not** load `.env` automatically. Use `environment*.ts`, or add a custom builder that injects env vars at build time if you need `.env` support.
