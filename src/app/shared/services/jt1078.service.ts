import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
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
  // private API_BASE = environment?.hlsServer || 'http://173.212.240.245:9302';
   private API_BASE = environment?.hlsServer || 'http://fs-dashcam.fleetsaathi.com';
  // Explicit external control host (used for start/stop video/audio calls)
  // During development we want these control calls to hit the real host directly
  // private readonly EXTERNAL_API_BASE = 'http://173.212.240.245:9302';
    private readonly EXTERNAL_API_BASE = 'http://fs-dashcam.fleetsaathi.com';
  // Default device id fallback (used when deviceId is not provided)
  private readonly DEFAULT_DEVICE_ID = '846062404842';

  constructor(private http: HttpClient) {}

  /** API/Socket base URL for video server (used by video dialog for WebRTC and start/stop). */
  getApiBase(): string {
    return this.EXTERNAL_API_BASE;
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
   */
  startVideo(deviceId?: string, channels: number[] = [2]): Observable<any> {
    const id = this.getEffectiveDeviceId(deviceId);
    return this.http.post(`${this.EXTERNAL_API_BASE}/video/${id}/start`, {
      dataType: 0, // 0 = audio+video, 1 = video only
      streamType: 0, // 0 = main stream, 1 = sub stream
      channels: channels,
    });
  }

  /**
   * Stop video for a device (multi-device).
   */
  stopVideo(deviceId?: string, channels?: number[]): Observable<any> {
    const id = this.getEffectiveDeviceId(deviceId);
    return this.http.post(`${this.EXTERNAL_API_BASE}/video/${id}/stop`, {
      closeType: 0, // 0 = both, 1 = audio only, 2 = video only
      ...(channels && channels.length ? { channels } : {}),
    });
  }

  /**
   * Get HLS stream URL for a device (multi-device: use passed deviceId).
   * @param deviceId JT808 device ID (e.g. phone); falls back to default if invalid.
   * @param channel Channel number (1 for road, 2 for cabin). Defaults to 1.
   */
  getStreamUrl(deviceId?: string, channel = 1) {
    const id = this.getEffectiveDeviceId(deviceId);
    const m3u8File = channel === 1 ? 'stream_ch1.m3u8' : 'stream_ch2.m3u8';
    return `${this.EXTERNAL_API_BASE}/streams/${id}/${m3u8File}`;
  }

  /**
   * Check if stream is ready (m3u8 exists and valid) for a device (multi-device).
   * @param deviceId JT808 device ID; falls back to default if invalid.
   * @param channel Channel number (1 for road, 2 for cabin). Defaults to 1.
   */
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
    return this.http.get<{
      ready: boolean;
      exists?: boolean;
      size?: number;
      channel?: number;
      hasExtM3U?: boolean;
      hasSegments?: boolean;
      contentLength?: number;
    }>(`${this.EXTERNAL_API_BASE}/streams/${id}/ready?channel=${channel}`);
  }

  /**
   * Start intercom audio for a device (multi-device).
   */
  startTalk(deviceId?: string): Observable<any> {
    const id = this.getEffectiveDeviceId(deviceId);
    return this.http.post(
      `${this.EXTERNAL_API_BASE}/audio/${id}/start-intercom`,
      {}
    );
  }

  /**
   * Stop audio for a device (multi-device).
   */
  stopTalk(deviceId?: string): Observable<any> {
    const id = this.getEffectiveDeviceId(deviceId);
    return this.http.post(
      `${this.EXTERNAL_API_BASE}/audio/${id}/stop-audio`,
      {}
    );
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
