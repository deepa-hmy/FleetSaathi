# GPSTrackTech API — §4.3 playback (dummy / connectivity test)

This matches **section 4.3** in `API_EN (1).pdf`: use the **playback resource** APIs to obtain a **`previewPath`** MP4 URL and confirm the client can reach the vendor API host with a valid `key` header.

## Endpoints (same as `src/app/modules/gps/server.js`)

| Step | Method | Path | Purpose |
|------|--------|------|---------|
| 1 | `POST` | `/video/devRecordQuery` | Query recording window for the device (sanity check). |
| 2 | `POST` | `/multi/list` | List multimedia; read **`previewPath`** for video items. |

### Common request window

- `startTime` / `endTime`: UTC strings `yyyy-MM-dd HH:mm:ss` (see `formatVendorUtcTimestamp` in server).
- Lookback: configurable via `gpstracktechVendorPlaybackLookbackMin` (Angular) / `VENDOR_VIDEO_PLAYBACK_LOOKBACK_MIN` (Node).

### Headers (all requests)

- `key` — API key  
- `version` — e.g. `1.0`  
- `Accept-Language` — e.g. `en`  
- `Content-Type` — `application/json` for POST bodies  

### Bodies (aligned with server)

Include **`accessCode`** (and optionally duplicate **`access_code`**) in the JSON body (same value as the `key` / `accessCode` headers). Without it, the API may return `Access code missing` even when headers are set.

If you still see `subCode: "access.code.mission"`, the vendor account may require a **separate “mission” access** enabled on their side, or a different credential than the API key — confirm with GPSTrackTech support.

**`devRecordQuery`**

```json
{
  "accessCode": "YOUR_API_KEY",
  "key": "YOUR_API_KEY",
  "startTime": "2026-01-26 10:00:00",
  "endTime": "2026-01-26 12:00:00",
  "queryType": 1,
  "queryParam": "DEVICE_TERMINAL_ID"
}
```

**`multi/list`**

```json
{
  "accessCode": "YOUR_API_KEY",
  "key": "YOUR_API_KEY",
  "startTime": "...",
  "endTime": "...",
  "pageNumber": 1,
  "pageSize": 60,
  "queryParams": ["DEVICE_TERMINAL_ID"],
  "queryType": 1,
  "type": 1
}
```

`type: 1` = video. Response items include **`previewPath`** (often a full HTTPS URL to an MP4).

## Angular mock mode

`VideoDialogComponent` calls these endpoints in **mock mode** and sets the `<video>` `src` to the chosen `previewPath` — **no Big Buck Bunny sample** unless you set `vendorDummyVideoFallbackUrl` after a failed or empty response.

## CORS

If the browser blocks `POST` to `y.gpstracktech.com`, use a **server proxy** (same as keeping the API key secret) or test from an environment that allows the vendor’s CORS policy.
