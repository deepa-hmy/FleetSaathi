import {
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnInit,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { firstValueFrom } from 'rxjs';
import { environment } from 'src/environments/environment';
import {
  appendGpstracktechAuthQuery,
  normalizeGpstracktechVendorDeviceId,
} from 'src/app/shared/utils/gpstracktech-vendor-url';
import {
  gpstracktechHttpHeadersToRecord,
  logGpstracktechOutboundRequest,
} from 'src/app/shared/utils/gpstracktech-vendor-request-log';
import { buildGpstracktechVendorHttpHeaders } from 'src/app/shared/utils/gpstracktech-vendor-headers';

/**
 * GPSTrackTech dashcam: Section 4.3 iframe embed + Section 4.1 playback resource query.
 * (Angular equivalent of dashcam-video.controller.js + dashcam-video.template.html.)
 *
 * Global headers for API (per spec): `key`, `version`, `Accept-Language`, and
 * `Content-Type: application/json` for JSON POST bodies.
 */
@Component({
  selector: 'app-dashcam-video',
  templateUrl: './dashcam-video.component.html',
  styleUrls: ['./dashcam-video.component.scss'],
})
export class DashcamVideoComponent implements OnInit, OnChanges {
  @ViewChild('vendorIframe') vendorIframe?: ElementRef<HTMLIFrameElement>;
  /**
   * Access code — leave blank and set in `environment.vendor.shared.ts` or localStorage,
   * or type here (bound in template).
   */
  apiKey = '';
  /**
   * Optional separate access token (env / localStorage). If empty, current `apiKey` is used for `accessCode`
   * header + body so UI edits to the key still apply.
   */
  private vendorAccessCodeOverride = '';

  /** Mock mode: no real HTTP for §4.1; iframe shows dummy MP4 instead of vendor UI. Default OFF per spec. */
  isMockMode = false;

  /** Vendor demo page (§4.3) — key is appended as query param (headers cannot be sent to iframe). */
  trustedDemoUrl: SafeResourceUrl;

  /** Sample clip when mock mode is ON. */
  readonly dummyVideoUrl =
    (environment as { vendorDummyVideoFallbackUrl?: string }).vendorDummyVideoFallbackUrl ||
    'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';

  /** §4.3 iframe + any absolute vendor URL — always the real HTTPS API origin (not the dev proxy path). */
  private readonly vendorPublicBase =
    (environment as { gpstracktechVendorApiBase?: string }).gpstracktechVendorApiBase ||
    'https://y.gpstracktech.com/api';

  /** JSON POST base: dev proxy path when set, else same as `vendorPublicBase`. */
  private vendorHttpBase(): string {
    const proxy = (environment as { gpstracktechVendorHttpProxyBase?: string }).gpstracktechVendorHttpProxyBase;
    if (typeof proxy === 'string' && proxy.trim()) return proxy.replace(/\/$/, '');
    return this.vendorPublicBase.replace(/\/$/, '');
  }

  /** §4.1 form */
  queryDeviceId = '';
  queryStartLocal = ''; // datetime-local value
  queryEndLocal = '';

  queryLoading = false;
  queryError: string | null = null;
  /** Raw JSON response */
  queryResult: unknown = null;
  /** Normalized rows for display */
  queryRecords: unknown[] = [];

  @Input() initialDeviceId = '';

  /** Which channels to request in the iframe URL (Ch1=road, Ch2=cabin). */
  @Input() channelMode: 'cabin' | 'road' | 'both' = 'cabin';

  /** Compact chrome when embedded in the FleetSaathi video dialog (less dev copy, collapsible query). */
  @Input() dialogLayout = false;

  constructor(
    private http: HttpClient,
    private sanitizer: DomSanitizer
  ) {
    this.trustedDemoUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.buildRealIframeUrl());
  }

  ngOnInit(): void {
    this.apiKey = this.loadApiKey();
    this.vendorAccessCodeOverride = this.loadOptionalAccessCodeOnly();
    this.prefillDefaultWindow();
    if (this.initialDeviceId) {
      this.queryDeviceId = this.initialDeviceId;
    }
    // Build iframe URL after we have both `apiKey` and `queryDeviceId`.
    this.refreshTrustedDemoUrl();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['initialDeviceId']?.currentValue) {
      this.queryDeviceId = String(changes['initialDeviceId'].currentValue);
      this.refreshTrustedDemoUrl();
    }
    if (changes['channelMode']?.currentValue) {
      this.refreshTrustedDemoUrl();
    }
  }

  get queryResultJson(): string {
    try {
      return JSON.stringify(this.queryResult, null, 2);
    } catch {
      return String(this.queryResult);
    }
  }

  /** Same resolution as VideoDialog: localStorage overrides env. */
  private loadApiKey(): string {
    try {
      if (typeof localStorage !== 'undefined') {
        const ls = localStorage.getItem('gpstracktechVendorApiKey');
        if (ls?.trim()) return ls.trim();
      }
    } catch {
      /* ignore */
    }
    return ((environment as { gpstracktechVendorApiKey?: string }).gpstracktechVendorApiKey || '').trim();
  }

  /** Env/localStorage only — no fallback to apiKey (see `resolveVendorAccessCode()`). */
  private loadOptionalAccessCodeOnly(): string {
    try {
      if (typeof localStorage !== 'undefined') {
        const ls = localStorage.getItem('gpstracktechVendorAccessCode');
        if (ls?.trim()) return ls.trim();
      }
    } catch {
      /* ignore */
    }
    const fromEnv = (environment as { gpstracktechVendorAccessCode?: string }).gpstracktechVendorAccessCode;
    if (typeof fromEnv === 'string' && fromEnv.trim()) return fromEnv.trim();
    return '';
  }

  /**
   * Effective API key: UI first, then env/localStorage (so an empty/cleared password field
   * still uses `environment.gpstracktechVendorApiKey`).
   */
  private getEffectiveApiKey(): string {
    const fromUi = this.apiKey.trim();
    if (fromUi) return fromUi;
    return this.loadApiKey();
  }

  /**
   * Effective access code: optional env/localStorage override, else same token as `getEffectiveApiKey()`.
   * Vendor expects `key` and `accessCode` to match unless they issued a separate access code.
   */
  private getEffectiveAccessCode(): string {
    const override = this.vendorAccessCodeOverride.trim();
    if (override) return override;
    return this.getEffectiveApiKey();
  }

  /**
   * §4.3 iframe URL (vendor "real" player).
   *
   * The iframe cannot use our HTTP headers, so the vendor SPA must be given credentials via the URL.
   * Your working link uses:
   *   /#/videoapi/real?param=<JSON>&config=<JSON>&controls=...
   * where config.apiToken is the token.
   */
  private buildRealIframeUrl(): string {
    // Vendor's "real" page expects `config.apiToken` (usually the access token / accessCode).
    const token = this.getEffectiveAccessCode().trim();
    const rawDeviceId = String(this.queryDeviceId || '').trim();
    const deviceId = normalizeGpstracktechVendorDeviceId(rawDeviceId);

    const webBase = this.vendorPublicBase.replace(/\/api\/?$/, '');
    if (!token || !deviceId) return `${webBase}/#/videoapi/real`;

    // vendor expects ws endpoint like: wss://y.gpstracktech.com/videows/
    const host = webBase.replace(/^https?:\/\//, '');
    const wsUrl = `wss://${host}/videows/`;

    const channels =
      this.channelMode === 'road' ? [1] : this.channelMode === 'both' ? [1, 2] : [2];

    const param = {
      device: deviceId,
      channel: channels,
      protocolType: 1,
      codetype: 1,
      datatype: 0,
    };

    const config = {
      url: wsUrl,
      apiToken: token,
      apiName: '',
      lang: 'en',
    };

    // “Play live talk”: include `talk` in `controls` (do not reload iframe on PTT — that breaks
    // the vendor player and interrupts play(); see vendor console AbortError).
    const controls = 'talk,play,fullscreen,record,mute,screenshot,HD';
    const t = Date.now();

    return (
      `${webBase}/#/videoapi/real` +
      `?param=${encodeURIComponent(JSON.stringify(param))}` +
      `&config=${encodeURIComponent(JSON.stringify(config))}` +
      `&controls=${encodeURIComponent(controls)}` +
      `&videoFormat=98&isSleep=0&countdown=0&t=${t}`
    );
  }

  refreshTrustedDemoUrl(): void {
    const url = this.buildRealIframeUrl();
    if (!(environment as { production?: boolean }).production) {
      const token = this.getEffectiveAccessCode().trim();
      const rawDeviceId = String(this.queryDeviceId || '').trim();
      const normalizedDeviceId = normalizeGpstracktechVendorDeviceId(rawDeviceId);
      console.log('[GPSTrackTech] §4.3 iframe — debug (no headers possible from iframe)');
      console.log('  rawDeviceId:', rawDeviceId);
      console.log('  normalizedDeviceId (11 digits, skip first):', normalizedDeviceId);
      console.log('  apiToken length:', token.length);
      console.log('  iframe URL:', url);
    }
    this.trustedDemoUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  private readonly vendorIframeOrigin = 'https://y.gpstracktech.com';

  /**
   * Best-effort bridge: notify the vendor SPA without reloading the iframe (reload breaks MSE/play).
   * If the vendor listens for a specific message shape, adjust this to match their doc.
   */
  sendVendorPttBridge(active: boolean): void {
    if (this.isMockMode) return;
    const win = this.vendorIframe?.nativeElement?.contentWindow;
    if (!win) return;
    try {
      const payload = {
        source: 'fleetsaathi-embed',
        type: 'pushToTalk',
        active,
        ptt: active,
      };
      win.postMessage(payload, this.vendorIframeOrigin);
    } catch (e) {
      console.warn('[GPSTrackTech] postMessage failed', e);
    }
  }

  /** Focus the iframe so the next key/mic gesture may go to the vendor player (best-effort). */
  focusVendorIframe(): void {
    try {
      this.vendorIframe?.nativeElement?.focus();
    } catch {
      /* ignore */
    }
  }

  onApiKeyInput(): void {
    this.refreshTrustedDemoUrl();
  }

  /** Global headers — `accessCode` + `access-code` + `X-Access-Code` (value from `gpstracktechVendorAccessCode` / key). */
  private buildGlobalHeaders(): HttpHeaders {
    return buildGpstracktechVendorHttpHeaders(this.getEffectiveApiKey(), this.getEffectiveAccessCode());
  }

  /**
   * Section 4.1 — POST /video/devRecordQuery
   * Vendor also expects `accessCode` in the JSON body (HTTP 200 + code 504 "Access code missing" if omitted).
   */
  async queryVideoRecords(): Promise<void> {
    this.queryError = null;
    this.queryResult = null;
    this.queryRecords = [];

    const startTime = this.formatVendorDateTime(this.queryStartLocal);
    const endTime = this.formatVendorDateTime(this.queryEndLocal);

    const apiKeyTrim = this.getEffectiveApiKey();
    const accessCode = this.getEffectiveAccessCode();
    // Order + fields per docs/API_SECTION_43_VENDOR_VIDEO.md; `access_code` mirrors some vendor parsers.
    const payload = {
      accessCode,
      access_code: accessCode,
      key: apiKeyTrim,
      startTime,
      endTime,
      queryType: 1,
      queryParam: String(this.queryDeviceId || '').trim(),
    };

    if (this.isMockMode) {
      console.log('[§4.1 MOCK] devRecordQuery payload', payload);
      this.queryResult = {
        code: 0,
        msg: 'mock',
        data: [
          { deviceId: payload.queryParam, fileName: 'mock_recording_001.mp4', startTime: payload.startTime },
          { deviceId: payload.queryParam, fileName: 'mock_recording_002.mp4', startTime: payload.startTime },
        ],
      };
      this.queryRecords = (this.queryResult as { data: unknown[] }).data || [];
      return;
    }

    if (!this.getEffectiveApiKey()) {
      this.queryError =
        'Set apiKey (environment.vendor.shared.ts or localStorage gpstracktechVendorApiKey), or paste it in the field above.';
      return;
    }
    if (!this.getEffectiveAccessCode()) {
      this.queryError =
        'Access code is empty. Set gpstracktechVendorAccessCode / gpstracktechVendorApiKey in environment.vendor.shared.ts.';
      return;
    }
    if (!payload.queryParam) {
      this.queryError = 'Device ID (queryParam) is required.';
      return;
    }
    if (!startTime || !endTime) {
      this.queryError = 'Start and end date/time are required.';
      return;
    }

    this.queryLoading = true;
    try {
      const baseUrl = `${this.vendorHttpBase()}/video/devRecordQuery`;
      const url = appendGpstracktechAuthQuery(baseUrl, this.getEffectiveApiKey(), this.getEffectiveAccessCode());
      const headers = this.buildGlobalHeaders();
      logGpstracktechOutboundRequest('POST /video/devRecordQuery', {
        method: 'POST',
        url,
        headers: gpstracktechHttpHeadersToRecord(headers),
        body: payload,
      });
      const res: any = await firstValueFrom(this.http.post(url, payload, { headers }));

      this.queryResult = res;

      if (res && typeof res === 'object' && 'code' in res) {
        const c = (res as { code: unknown }).code;
        if (c !== 0 && c !== '0' && c !== 200 && c !== '200') {
          this.queryError = `${(res as { msg?: string }).msg || 'API error'} (${String((res as { subCode?: string }).subCode || '')})`;
          this.queryRecords = [];
          return;
        }
      }

      const data = res?.data ?? res?.rows ?? res?.list ?? res?.records;
      this.queryRecords = Array.isArray(data) ? data : data != null ? [data] : [];
    } catch (e: any) {
      const msg = e?.error?.msg || e?.message || 'Request failed';
      this.queryError = String(msg);
      this.queryResult = e?.error ?? null;
    } finally {
      this.queryLoading = false;
    }
  }

  /** `datetime-local` → `yyyy-MM-dd HH:mm:ss` (local time). */
  private formatVendorDateTime(localValue: string): string {
    if (!localValue?.trim()) return '';
    const d = new Date(localValue);
    if (isNaN(d.getTime())) return localValue.trim();
    const p = (n: number) => (n < 10 ? `0${n}` : `${n}`);
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }

  private prefillDefaultWindow(): void {
    const end = new Date();
    const start = new Date(end.getTime() - 2 * 60 * 60 * 1000);
    this.queryStartLocal = this.toDatetimeLocalValue(start);
    this.queryEndLocal = this.toDatetimeLocalValue(end);
  }

  private toDatetimeLocalValue(d: Date): string {
    const p = (n: number) => (n < 10 ? `0${n}` : `${n}`);
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  /** For *ngFor table columns. */
  objectKeys(row: unknown): string[] {
    if (row && typeof row === 'object' && !Array.isArray(row)) {
      return Object.keys(row as object);
    }
    return [];
  }

  formatCell(row: unknown, col: string): string {
    if (row && typeof row === 'object') {
      const v = (row as Record<string, unknown>)[col];
      if (v == null) return '';
      return typeof v === 'object' ? JSON.stringify(v) : String(v);
    }
    return '';
  }
}
