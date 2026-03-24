# Dashcam / GPSTrackTech video (§4.1 + §4.3)

## Angular (FleetSaathi)

| Item | Location |
|------|----------|
| **apiKey** | `src/environments/environment.vendor.shared.ts` → `gpstracktechVendorApiKey`, or UI field / `localStorage.gpstracktechVendorApiKey` |
| **UI** | `src/app/shared/components/dashcam-video/` (`DashcamVideoComponent`) |
| **Embedded in** | `VideoDialogComponent` template → `<app-dashcam-video>` |

### Behaviour

- **§4.3:** Iframe `…/api/#/videoapi/demo?key=<apiKey>` via `DomSanitizer` (same idea as AngularJS `$sce.trustAsResourceUrl`).
- **Mock mode (default OFF):** `<video>` with a sample MP4 instead of the iframe.
- **§4.1:** `POST …/video/devRecordQuery` with body **only** `{ startTime, endTime, queryType, queryParam }` and headers **`key`, `version`, `Accept-Language`, `Content-Type`**.
- **Channel commands** (`timingPhotoSet`) remain on `VideoDialogComponent` with the same global headers.

### AngularJS reference (not bundled)

See `docs/reference/dashcam-video.controller.js` and `docs/reference/dashcam-video.template.html`.

### 504 “Access code missing”

Align with vendor docs: token in header `key`, optional `?key=` on iframe. Section **4.1** payload does **not** include `accessCode` in the JSON body in this implementation.
