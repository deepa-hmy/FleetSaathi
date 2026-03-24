import { HttpHeaders } from '@angular/common/http';

/**
 * GPSTrackTech global headers for JSON POSTs.
 * Sends `accessCode` plus common alternate spellings — some gateways only map kebab-case or custom names.
 * Values come from `gpstracktechVendorApiKey` / `gpstracktechVendorAccessCode` (same token if access code unset).
 */
export function buildGpstracktechVendorHttpHeaders(apiKey: string, accessCode: string): HttpHeaders {
  const k = String(apiKey || '').trim();
  const ac = String(accessCode || k).trim();
  return new HttpHeaders()
    .set('key', k)
    .set('accessCode', ac)
    .set('access-code', ac)
    .set('X-Access-Code', ac)
    .set('version', '1.0')
    .set('Accept-Language', 'en')
    .set('Content-Type', 'application/json');
}
