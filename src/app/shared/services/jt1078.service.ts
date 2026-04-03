import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, switchMap, timeout } from 'rxjs/operators';
import { environment } from 'src/environments/environment';

export interface JTDevice {
  id: string;
  imei?: string;
  name?: string;
  status?: 'online' | 'connected' | 'offline' | string;
  hlsUrl?: string;
  serverPlatform?: string;
}

@Injectable({
  providedIn: 'root',
})
export class Jt1078Service {
  /** Base URL only (no port) – ports have different significance; port comes from hlsServerPort when set. */
  private static readonly DEFAULT_HLS_BASE =
    String((environment as { hlsServer?: string }).hlsServer || '').trim() || 'https://fs-dashcam.fleetsaathi.com';
  private static effectiveBase(base: string, port?: number): string {
    if (!base) return Jt1078Service.DEFAULT_HLS_BASE;
    if (port && port > 0 && !/:\d+(\/|$)/.test(base)) return `${base.replace(/\/$/, '')}:${port}`;
    return base.replace(/\/$/, '');
  }
  private API_BASE = Jt1078Service.effectiveBase(environment?.hlsServer || Jt1078Service.DEFAULT_HLS_BASE, (environment as any)?.hlsServerPort);
  private EXTERNAL_API_BASE = Jt1078Service.effectiveBase(environment?.hlsServer || Jt1078Service.DEFAULT_HLS_BASE, (environment as any)?.hlsServerPort);
  /** Fallback when primary fails (e.g. direct IP). Prefer HTTPS; set in env. */
  private readonly FALLBACK_BASE = (environment as any)?.hlsServerFallback || '';
  // Default device id fallback (used when deviceId is not provided)
  private readonly DEFAULT_DEVICE_ID = '846062404842';

  constructor(private http: HttpClient) {}

  /** API/Socket base URL for video server (used by video dialog for WebRTC and start/stop). */
  getApiBase(): string {
    return this.EXTERNAL_API_BASE;
  }

  /** Fallback base (direct IP) when domain fails. Empty if not configured. */
  getFallbackBase(): string {
    return this.FALLBACK_BASE;
  }

  /** True if request error warrants retry with fallback (503, 502, CORS, network, timeout). */
  private shouldRetryWithFallback(err: any): boolean {
    if (!this.FALLBACK_BASE) return false;
    const status = err?.status;
    const message = (err?.message || err?.error?.message || '').toLowerCase();
    return (
      status === 502 ||
      status === 503 ||
      status === 408 ||
      status === 0 ||
      message.includes('failed to fetch') ||
      message.includes('network') ||
      message.includes('cors') ||
      message.includes('timeout')
    );
  }

  /** Try primary request; on retryable failure, retry with fallback base. */
  private tryWithFallback<T>(
    primary: () => Observable<T>,
    fallback: () => Observable<T>
  ): Observable<T> {
    return primary().pipe(
      catchError((err) => {
        if (this.shouldRetryWithFallback(err)) {
          console.warn('Jt1078Service: Primary failed, retrying with fallback IP:', err?.status || err?.message);
          return fallback();
        }
        throw err;
      })
    );
  }

  constructorLog() {
    // Log the effective API base at runtime to help debug CORS/proxy issues
    // Note: kept as a method to avoid side-effects during unit tests; called from components
    console.log('Jt1078Service API_BASE:', this.API_BASE);
  }

  getDevices(): Observable<JTDevice[]> {
    return this.http.get<JTDevice[]>(`${this.API_BASE}/devices`);
  }

  /**
   * Start video for a device (multi-device: use passed deviceId).
   * Server expects JT808 device ID (e.g. phone 846062404842).
   * Retries with fallback IP if primary (domain) fails with 502/503/CORS.
   */
  startVideo(deviceId?: string, channels: number[] = [2]): Observable<any> {
    const id = this.getEffectiveDeviceId(deviceId);
    const body = { dataType: 0, streamType: 0, channels };
    const primary = () => this.http.post(`${this.EXTERNAL_API_BASE}/video/${id}/start`, body);
    const fallback = () => this.http.post(`${this.FALLBACK_BASE}/video/${id}/start`, body);
    return this.tryWithFallback(primary, fallback);
  }

  /**
   * Stop video for a device (multi-device).
   * Retries with fallback IP if primary fails.
   */
  stopVideo(deviceId?: string, channels?: number[]): Observable<any> {
    const id = this.getEffectiveDeviceId(deviceId);
    const body = { closeType: 0, ...(channels?.length ? { channels } : {}) };
    const primary = () => this.http.post(`${this.EXTERNAL_API_BASE}/video/${id}/stop`, body);
    const fallback = () => this.http.post(`${this.FALLBACK_BASE}/video/${id}/stop`, body);
    return this.tryWithFallback(primary, fallback);
  }

  /**
   * Get HLS stream URL for a device (multi-device: use passed deviceId).
   * @param deviceId JT808 device ID (e.g. phone); falls back to default if invalid.
   * @param channel Channel number (1 for road, 2 for cabin). Defaults to 1.
   * @param useFallback If true, use fallback IP base when configured.
   */
  getStreamUrl(deviceId?: string, channel = 1, useFallback = false) {
    const id = this.getEffectiveDeviceId(deviceId);
    const m3u8File = channel === 1 ? 'stream_ch1.m3u8' : 'stream_ch2.m3u8';
    const base = useFallback && this.FALLBACK_BASE ? this.FALLBACK_BASE : this.EXTERNAL_API_BASE;
    return `${base}/streams/${id}/${m3u8File}`;
  }

  /**
   * Check if stream is ready (m3u8 exists and valid) for a device (multi-device).
   * Retries with fallback IP if primary fails with 502/503/CORS.
   */
  /** Request timeout for ready/stream checks (ms); avoids long hangs when server is unreachable. */
  private readonly READY_TIMEOUT_MS = 15000;

  checkStreamReady(
    deviceId?: string,
    channel = 1
  ): Observable<{
    ready: boolean;
    exists?: boolean;
    size?: number;
    channel?: number;
    hasExtM3U?: boolean;
    hasSegments?: boolean;
    contentLength?: number;
  }> {
    const id = this.getEffectiveDeviceId(deviceId);
    const path = `/streams/${id}/ready?channel=${channel}`;
    const primary = () => this.http.get<any>(`${this.EXTERNAL_API_BASE}${path}`).pipe(timeout(this.READY_TIMEOUT_MS));
    const fallback = () => this.http.get<any>(`${this.FALLBACK_BASE}${path}`).pipe(timeout(this.READY_TIMEOUT_MS));
    return this.tryWithFallback(primary, fallback);
  }

  /**
   * Start intercom audio for a device (multi-device).
   */
  startTalk(deviceId?: string): Observable<any> {
    const id = this.getEffectiveDeviceId(deviceId);
    const primary = () =>
      this.http.post(`${this.EXTERNAL_API_BASE}/audio/${id}/start-intercom`, {});
    const fallback = () =>
      this.http.post(`${this.FALLBACK_BASE}/audio/${id}/start-intercom`, {});
    return this.tryWithFallback(primary, fallback);
  }

  /**
   * Stop audio for a device (multi-device).
   */
  stopTalk(deviceId?: string): Observable<any> {
    const id = this.getEffectiveDeviceId(deviceId);
    const primary = () =>
      this.http.post(`${this.EXTERNAL_API_BASE}/audio/${id}/stop-audio`, {});
    const fallback = () =>
      this.http.post(`${this.FALLBACK_BASE}/audio/${id}/stop-audio`, {});
    return this.tryWithFallback(primary, fallback);
  }

  /**
   * Return the effective device id for the video server.
   * The server expects JT808 device IDs (numeric phone, e.g. 846062404842).
   * If the passed id is a Firebase UID or other non-JT808 id, we use DEFAULT_DEVICE_ID
   * so that at least one connected device stream works.
   */
  getEffectiveDeviceId(deviceId?: string): string {
    if (!deviceId) return this.DEFAULT_DEVICE_ID;
    // JT808 device IDs are typically 10–12 digit phone numbers
    if (/^\d{10,14}$/.test(deviceId.trim())) return deviceId.trim();
    return this.DEFAULT_DEVICE_ID;
  }
}
