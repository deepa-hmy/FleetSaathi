/**
 * GPSTrackTech vendor settings — **single place** for local dev and default builds.
 *
 * `ng serve` uses **environment.development.ts** (see `angular.json` fileReplacements), NOT
 * `environment.ts` alone — set `gpstracktechVendorApiKey` **here**.
 *
 * Dev override (no rebuild): in DevTools console:
 * `localStorage.setItem('gpstracktechVendorApiKey','YOUR_KEY');` then reload.
 */
export const gpstracktechVendorConfig = {
  /**
   * FleetSaathi JT1078 / HLS (`startVideo`, m3u8). **Single place** to move off `fs-dashcam.fleetsaathi.com`.
   * Override per-build after spread in `environment.*.ts` if needed (e.g. local IP).
   */
  hlsServer: 'https://fs-dashcam.fleetsaathi.com',
  hlsServerPort: 0,
  hlsServerFallback: 'http://173.212.240.245:9302',

  /**
   * Header `key` + JSON fields that expect a key token.
   */
  gpstracktechVendorApiKey: '6f766a27-41b8-412e-a9f2-1556c60c06c3',
  /**
   * Header `accessCode` + JSON `accessCode` on many routes. If empty, `gpstracktechVendorApiKey` is used.
   * Dev override: `localStorage.setItem('gpstracktechVendorAccessCode','YOUR_CODE');`
   */
  gpstracktechVendorAccessCode: '6f766a27-41b8-412e-a9f2-1556c60c06c3',
  /** Public vendor origin (§4.3 iframe, absolute URLs). Never set this to a localhost path. */
  gpstracktechVendorApiBase: 'https://y.gpstracktech.com/api',
  /**
   * Optional dev-only: same-origin path for `HttpClient` only (`/gpstracktech-vendor` + proxy).
   * Leave empty in prod; set in `environment.development.ts` instead of overriding `gpstracktechVendorApiBase`.
   */
  gpstracktechVendorHttpProxyBase: 'https://y.gpstracktech.com/api',
  gpstracktechVendorPlaybackLookbackMin: 120,
  vendorDummyVideoFallbackUrl: '',
};
