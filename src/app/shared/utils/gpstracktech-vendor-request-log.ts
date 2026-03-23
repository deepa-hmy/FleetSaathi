import { HttpHeaders } from '@angular/common/http';

/** Flatten `HttpHeaders` for logging (Angular may normalize names to lowercase). */
export function gpstracktechHttpHeadersToRecord(headers: HttpHeaders): Record<string, string> {
  const out: Record<string, string> = {};
  headers.keys().forEach((name) => {
    const v = headers.get(name);
    if (v != null) out[name] = v;
  });
  return out;
}

/**
 * Logs the exact outbound vendor request (URL, headers, body).
 * **Contains secrets** — use only while debugging; remove or gate if you commit noisy logs.
 */
export function logGpstracktechOutboundRequest(
  operation: string,
  req: { method: string; url: string; headers: Record<string, string>; body: unknown }
): void {
  let bodyJson = '';
  try {
    bodyJson = JSON.stringify(req.body);
  } catch {
    bodyJson = '(stringify failed)';
  }
  console.group(`[GPSTrackTech] ${operation} — exact outbound request`);
  console.log('method:', req.method);
  console.log('url:', req.url);
  console.log('headers (object):', { ...req.headers });
  console.log('body (object):', req.body);
  console.log('body (JSON string):', bodyJson);
  console.log('copy-paste JSON body:', bodyJson);
  console.groupEnd();
}
