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
  providedIn: 'root'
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

  /** API/Socket base URL for video server (used by video dialog for WebRTC). */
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
   * Start video for the fixed device (846062404842).
   * NOTE: For now we ignore the passed deviceId because DB does not yet store it.
   */
  startVideo(_deviceId?: string): Observable<any> {
    const id = this.DEFAULT_DEVICE_ID;
    // Control endpoints hit the external host directly (bypass local proxy)
    // Request both channels 1 and 2 for dual camera setup
    return this.http.post(`${this.EXTERNAL_API_BASE}/video/${id}/start`, {
      dataType: 0,  // 0 = audio+video, 1 = video only
      streamType: 0, // 0 = main stream, 1 = sub stream
      channels: [1, 2] // Explicitly request both channels
    });
  }

  /**
   * Stop video for the fixed device (846062404842).
   */
  stopVideo(_deviceId?: string): Observable<any> {
    const id = this.DEFAULT_DEVICE_ID;
    return this.http.post(`${this.EXTERNAL_API_BASE}/video/${id}/stop`, {
      closeType: 0 // 0 = both, 1 = audio only, 2 = video only
    });
  }

  /**
   * Get HLS stream URL for the fixed device (846062404842).
   * Always use EXTERNAL_API_BASE to get the full absolute URL that works directly.
   * @param channel Channel number (1 for road, 2 for cabin). Defaults to 1 for backward compatibility.
   */
  getStreamUrl(_deviceId?: string, channel: number = 1) {
    const id = this.DEFAULT_DEVICE_ID;
    const m3u8File = channel === 1 ? 'stream_ch1.m3u8' : 'stream_ch2.m3u8';
    // Use EXTERNAL_API_BASE to always get the full absolute URL
    // This ensures the video player can access the stream directly
    return `${this.EXTERNAL_API_BASE}/streams/${id}/${m3u8File}`;
  }

  /**
   * Check if stream is ready (m3u8 file exists and is valid)
   * @param channel Channel number (1 for road, 2 for cabin). Defaults to 1.
   */
  checkStreamReady(_deviceId?: string, channel: number = 1): Observable<{ready: boolean, exists?: boolean, size?: number, channel?: number, hasExtM3U?: boolean, hasSegments?: boolean, contentLength?: number}> {
    const id = this.DEFAULT_DEVICE_ID;
    return this.http.get<{ready: boolean, exists?: boolean, size?: number, channel?: number, hasExtM3U?: boolean, hasSegments?: boolean, contentLength?: number}>(`${this.EXTERNAL_API_BASE}/streams/${id}/ready?channel=${channel}`);
  }

  /**
   * Start intercom audio for the fixed device.
   */
  startTalk(_deviceId?: string): Observable<any> {
    const id = this.DEFAULT_DEVICE_ID;
    return this.http.post(`${this.EXTERNAL_API_BASE}/audio/${id}/start-intercom`, {});
  }

  /**
   * Stop audio for the fixed device.
   */
  stopTalk(_deviceId?: string): Observable<any> {
    const id = this.DEFAULT_DEVICE_ID;
    return this.http.post(`${this.EXTERNAL_API_BASE}/audio/${id}/stop-audio`, {});
  }

  /**
   * Return the effective device id used by the service (currently hard-coded).
   */
  getEffectiveDeviceId(_deviceId?: string): string {
    return this.DEFAULT_DEVICE_ID;
  }
}
