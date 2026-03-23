/**
 * GPSTrackTech: append `key` + `accessCode` (+ `access_code`) query params.
 * - POST: CORS-safe duplicate auth on the URL.
 * - §4.3 iframe: vendor SPA cannot use headers; it must read these from the iframe URL.
 */
export function appendGpstracktechAuthQuery(url: string, apiKey: string, accessCode: string): string {
  const k = String(apiKey || '').trim();
  const ac = String(accessCode || k).trim();
  if (!k) return url;
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}key=${encodeURIComponent(k)}&accessCode=${encodeURIComponent(
    ac
  )}&access_code=${encodeURIComponent(ac)}`;
}

/**
 * GPSTrackTech Video API `param.device` expects 11 digits; for 12+ digit IDs, skip the first character.
 * Same rule as §4.3 iframe — use for `timingPhotoSet.terminalNo` and `videoapi/real` param.
 */
export function normalizeGpstracktechVendorDeviceId(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 11) return digits;
  if (digits.length >= 12) return digits.slice(1, 12);
  return digits;
}
