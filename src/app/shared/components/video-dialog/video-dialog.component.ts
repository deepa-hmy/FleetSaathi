import {
  AfterViewInit,
  Component,
  ElementRef,
  Inject,
  OnDestroy,
  ViewChild,
  NgZone,
} from '@angular/core';
import { DashcamVideoComponent } from 'src/app/shared/components/dashcam-video/dashcam-video.component';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Jt1078Service } from 'src/app/shared/services/jt1078.service';
import { io, Socket } from 'socket.io-client';
import { Device } from 'mediasoup-client';
import { environment } from 'src/environments/environment';
import {
  appendGpstracktechAuthQuery,
  normalizeGpstracktechVendorDeviceId,
} from 'src/app/shared/utils/gpstracktech-vendor-url';
import { buildGpstracktechVendorHttpHeaders } from 'src/app/shared/utils/gpstracktech-vendor-headers';
import {
  gpstracktechHttpHeadersToRecord,
  logGpstracktechOutboundRequest,
} from 'src/app/shared/utils/gpstracktech-vendor-request-log';

@Component({
  selector: 'app-video-dialog',
  templateUrl: './video-dialog.component.html',
  styleUrls: ['./video-dialog.component.scss'],
})
export class VideoDialogComponent implements AfterViewInit, OnDestroy {
  @ViewChild(DashcamVideoComponent) dashcam?: DashcamVideoComponent;
  @ViewChild('videoPlayerCh1', { static: true })
  videoRefCh1!: ElementRef<HTMLVideoElement>;
  @ViewChild('videoPlayerCh2', { static: true })
  videoRefCh2!: ElementRef<HTMLVideoElement>;
  @ViewChild('videoContainer') videoContainerRef!: ElementRef<HTMLElement>;
  /** Fullscreen state for the video container (aligned with reference player options). */
  isFullscreen = false;
  hlsInstanceCh1: any;
  hlsInstanceCh2: any;
  playing = false;
  talking = false;
  isLoadingCh1 = true;
  isLoadingCh2 = true;
  isErrorCh1 = false;
  isErrorCh2 = false;
  retryCount = 0;
  readonly maxRetries = 20;
  readonly retryIntervalMs = 3000;
  // default device ID (hard-coded fallback)
  private readonly DEFAULT_DEVICE_ID = '846062404842';
  loadingStream = false;
  /** Exposed for template (`app-dashcam-video` initialDeviceId). */
  deviceId: string;
  private mediaStream: MediaStream | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private isDestroyed = false; // Track if component is destroyed
  /** Browser `setTimeout` returns `number`; Node uses `NodeJS.Timeout` — use ReturnType for both. */
  private streamReadyTimeouts: ReturnType<typeof setTimeout>[] = [];
  /** Cleanup for live stall recovery listeners (waiting/playing) per channel */
  private _liveStallCleanup: { 1?: () => void; 2?: () => void } = {};
  private audioContext: AudioContext | null = null;
  private audioChunks: Blob[] = [];
  /** Intercom: ScriptProcessor for PCM capture; device expects G.711 A-law (alaw), not Opus. */
  private intercomScriptProcessor: ScriptProcessorNode | null = null;
  private intercomAlawBuffer: number[] = [];
  private intercomSourceNode: MediaStreamAudioSourceNode | null = null;
  /** Resample ratio when context is not 8kHz (e.g. 48000/8000 = 6). */
  private intercomResampleStep = 1;
  private lastFragTimeoutWarning: { [channel: number]: number } = {}; // Throttle fragment timeout warnings
  private lastBufferStallWarning: { [channel: number]: number } = {}; // Throttle buffer stall warnings
  /** Throttle actual skip-to-live on buffer stall (avoid pause/load loop): max once per 2.5s per channel for faster recovery */
  private lastBufferStallRecovery: { [channel: number]: number } = {};
  /** Throttle live-edge seek from periodic recovery interval (same as stall recovery to avoid double-trigger) */
  private lastLiveEdgeSeek: { [channel: number]: number } = {};
  private lastNonFatalFragParsingSkip: { [channel: number]: number } = {}; // Throttle skip-to-live on non-fatal fragParsingError
  private static readonly BUFFER_STALL_RECOVERY_MIN_MS = 2500;
  /** Wait for this much buffer ahead before first play (avoids play 1–2s then stall loop). */
  private static readonly MIN_BUFFER_AHEAD_BEFORE_PLAY_S = 12;
  private static readonly MAX_WAIT_FOR_BUFFER_MS = 18000;
  private _startBufferCheckTimeout: { 1?: ReturnType<typeof setTimeout>; 2?: ReturnType<typeof setTimeout> } = {};
  private _startBufferCheckStarted: { 1?: number; 2?: number } = {};

  // Channel mode (default Cabin ch2 only to reduce load and avoid black road camera under high packet loss)
  channelMode: 'cabin' | 'road' | 'both' = 'cabin';
  /** Reflects mute state for the Unmute/Mute button (videos start muted for autoplay). */
  audioMuted = true;

  // WebRTC
  private socket!: Socket;
  private device!: Device;
  private consumerTransport: any;
  private isCreatingTransport = false;
  private consumers: Map<string, any> = new Map();
  private socketUrl: string; // API/Socket base (from service or data)
  /** Vendor-provided media URLs keyed by channel (1=Road, 2=Cabin). */
  private vendorMediaByChannel: Record<number, { url: string }> = {};

  // ---------------- Vendor demo (iframe) UI mode ----------------
  /**
   * Vendor API key comes from `environment.gpstracktechVendorApiKey`.
   * Note: any value here is still bundled into the browser JS — for production, proxy vendor
   * calls through your backend and keep the real key server-side only.
   */
  /** Mock mode: channel controls log only (vendor UI mock is in `DashcamVideoComponent`). */
  isMockMode = false;
  /** Vendor demo UI + GPSTrackTech iframe (`app-dashcam-video`); skips internal HLS/WebRTC in this dialog. */
  useVendorDemoUi = true;

  terminalNo = '';

  /**
   * 11-digit device id for GPSTrackTech iframe + APIs (drops first digit when IMEI is 12+ digits).
   * FleetSaathi `deviceId` / JT808 paths may still use the raw id elsewhere.
   */
  get vendorGpstrackDeviceId(): string {
    return normalizeGpstracktechVendorDeviceId(
      String(this.terminalNo || this.deviceId || this.DEFAULT_DEVICE_ID)
    );
  }

  /** Channel selection for vendor mode. Default: Cabin (Ch2) only. */
  vendorChannelMode: 'cabin' | 'road' | 'both' = 'cabin';
  /** Which vendor channels are currently enabled (timingPhotoSet). */
  private vendorChannelStates: Record<number, 0 | 1> = {
    1: 0,
    2: 1,
    3: 0,
    4: 0,
    5: 0,
  };
  private _vendorChannelsInitialized = false;

  vendorChannels = [1, 2]; // used only for template toggles
  lastVendorToggleMessage: string | null = null;
  lastVendorToggleError: string | null = null;
  private _noVideoRetriedCh1 = false;
  private _noVideoRetriedCh2 = false;
  private hasPlayed: { [channel: number]: boolean } = {};
  private lastStallRecoverAt: { [channel: number]: number } = {}; // throttle retries per channel
  /** Limit retries for 503/manifestLoadError so we don't spin forever when a channel is unavailable */
  private _manifestLoadErrorRetries: { [channel: number]: number } = {};
  /** Throttle fragParsingError reloads: max count per channel in a 45s window (avoid loop on bad segments). */
  private _fragParsingReloadCount: { [channel: number]: number } = {};
  private _fragParsingReloadWindowStart: { [channel: number]: number } = {};
  /** For fragParsingError on first segment (_000.ts): retry once without skip-to-live so playlist can catch up. */
  private _fragParsingFirstSegmentRetry: { [channel: number]: boolean } = {};
  /** Throttle other media-error reloads (bufferAppendError, recover failure): max 4 per channel per 45s. */
  private _mediaErrorReloadCount: { [channel: number]: number } = {};
  private _mediaErrorReloadWindowStart: { [channel: number]: number } = {};
  /** Throttle default-fatal reload: one retry per channel per 45s before showing error. */
  private _defaultErrorReloadCount: { [channel: number]: number } = {};
  private _defaultErrorReloadWindowStart: { [channel: number]: number } = {};
  /** After this many consecutive /ready failures (e.g. 502, CORS), try loading stream anyway (optimistic load). */
  private readonly OPTIMISTIC_LOAD_AFTER_FAILURES = 50;
  /** Returns true if we're allowed one more media-error reload (max 4 per channel per 45s); increments count. */
  private allowMediaErrorReload(channel: number): boolean {
    const now = Date.now();
    let start = this._mediaErrorReloadWindowStart[channel] ?? 0;
    if (now - start > 45000) {
      start = now;
      this._mediaErrorReloadWindowStart[channel] = now;
      this._mediaErrorReloadCount[channel] = 0;
    }
    const count = (this._mediaErrorReloadCount[channel] ?? 0) + 1;
    this._mediaErrorReloadCount[channel] = count;
    return count <= 4;
  }

  /** Returns true if we're allowed one more default-fatal reload (max 1 per channel per 45s); increments count. */
  private allowDefaultErrorReload(channel: number): boolean {
    const now = Date.now();
    let start = this._defaultErrorReloadWindowStart[channel] ?? 0;
    if (now - start > 45000) {
      start = now;
      this._defaultErrorReloadWindowStart[channel] = now;
      this._defaultErrorReloadCount[channel] = 0;
    }
    const count = (this._defaultErrorReloadCount[channel] ?? 0) + 1;
    this._defaultErrorReloadCount[channel] = count;
    return count <= 1;
  }

  /** Safe play: catch AbortError when play() is interrupted by pause() so it doesn't surface as uncaught. */
  private safePlay(video: HTMLVideoElement): void {
    video.play().then(() => { this.ngZone.run(() => { this.playing = true; }); }).catch((e: unknown) => {
      if (e && typeof e === 'object' && (e as { name?: string }).name === 'AbortError') return;
      if (!this.isDestroyed) console.warn('VideoDialog: play failed', e);
    });
  }

  /** Start play only when we have enough buffer ahead (reduces play 1–2s then stall). Resumes after stall still use safePlay. */
  private tryStartWhenBuffered(video: HTMLVideoElement, channel: 1 | 2): void {
    if (this.isDestroyed || !video.paused) return;
    if (this._startBufferCheckStarted[channel] == null) this._startBufferCheckStarted[channel] = Date.now();
    const bufferedAhead = video.buffered.length > 0 ? video.buffered.end(0) - video.currentTime : 0;
    const waited = Date.now() - (this._startBufferCheckStarted[channel] ?? 0);
    const giveUp = waited >= VideoDialogComponent.MAX_WAIT_FOR_BUFFER_MS;
    if (bufferedAhead >= VideoDialogComponent.MIN_BUFFER_AHEAD_BEFORE_PLAY_S || giveUp) {
      if (this._startBufferCheckTimeout[channel]) {
        clearTimeout(this._startBufferCheckTimeout[channel]);
        this._startBufferCheckTimeout[channel] = undefined;
      }
      this.safePlay(video);
      return;
    }
    if (this._startBufferCheckTimeout[channel]) return; // already scheduled
    this._startBufferCheckTimeout[channel] = setTimeout(() => {
      this._startBufferCheckTimeout[channel] = undefined;
      if (!this.isDestroyed && video.paused) this.tryStartWhenBuffered(video, channel);
    }, 400);
  }
  /** Set when startTalk was used this session; only then do we call stopTalk on destroy (avoids 404 if server has no/audio or device disconnected). */
  private _intercomStarted = false;
  /** Shown when the app cannot reach the dashcam server (timeout, CORS, connection refused). */
  serverUnreachableMessage: string | null = null;

  // --- Vendor PTT: local mic (browser permission + level; vehicle uplink is via GPSTrackTech iframe) ---
  /** MediaStream from `getUserMedia` while PTT is held — parent page only. */
  vendorPttMicStream: MediaStream | null = null;
  /** When mic permission / capture fails. */
  vendorPttMicError: string | null = null;
  /** 0–100 input level from AnalyserNode (bar moves when you speak). */
  vendorPttMicLevelPercent = 0;
  private _vendorPttAudioCtx: AudioContext | null = null;
  private _vendorPttAnalyser: AnalyserNode | null = null;
  private _vendorPttLevelInterval: ReturnType<typeof setInterval> | null = null;

  constructor(
    public dialogRef: MatDialogRef<VideoDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private jtService: Jt1078Service,
    private http: HttpClient,
    private ngZone: NgZone
  ) {
    // Use deviceId from opener (data.id / data.deviceId) so correct device stream is used
    this.deviceId = (this.data?.deviceId ?? this.data?.id ?? this.DEFAULT_DEVICE_ID)?.toString() || this.DEFAULT_DEVICE_ID;
    const rawBase =
      this.data?.apiBase ?? this.jtService.getApiBase?.() ?? (environment as { hlsServer?: string }).hlsServer ?? '';
    this.socketUrl = this.preferHttpsDashcamUrl(rawBase);
    const sim = !!(this.data?.simulate === true || this.data?.simulate === 'true');
    console.log('VideoDialog: deviceId=', this.deviceId, 'apiBase=', this.socketUrl, '(HLS only, no WebSocket)', sim ? '(simulate=1)' : '');

    // Default channel: Cabin (ch2) only. Override via data.defaultChannels.
    const def = this.data?.defaultChannels;
    if (Array.isArray(def) && def.includes(1) && def.includes(2)) this.channelMode = 'both';
    else if (Array.isArray(def) && def.includes(1)) this.channelMode = 'road';
    else this.channelMode = 'cabin';

    this.terminalNo =
      (this.data?.terminalNo ?? this.data?.deviceId ?? this.data?.id ?? this.deviceId)?.toString() ||
      this.DEFAULT_DEVICE_ID;
  }

  async ngAfterViewInit() {
    if (this.useVendorDemoUi) {
      // Vendor demo iframe / dummy video mode: do not start our internal HLS/WebRTC pipeline.
      this.loadingStream = false;
      this.isLoadingCh1 = false;
      this.isLoadingCh2 = false;
      this.isErrorCh1 = false;
      this.isErrorCh2 = false;
      if (!this._vendorChannelsInitialized) {
        this._vendorChannelsInitialized = true;
        // Default: enable only Cabin (Ch2). Users can change via UI.
        try {
          await this.setVendorChannelMode(this.vendorChannelMode);
        } catch (e) {
          // Non-fatal: iframe might still load; user will see toggle error.
          console.warn('VideoDialog: initial vendor channel set failed', e);
        }
      }
      return;
    }

    console.log('VideoDialog: ngAfterViewInit - Starting HLS flow (no WebRTC/Socket)');
    this.loadingStream = true;
    this.isLoadingCh1 = true;
    this.isLoadingCh2 = true;
    this.serverUnreachableMessage = null;

    try {
      // Start video on server (REST) so HLS playlists are created
      const channels = this.getActiveChannels();
      try {
        await firstValueFrom(this.jtService.startVideo(this.deviceId, channels));
      } catch (e: any) {
        console.warn('VideoDialog: startVideo failed (stream may already be running):', e);
        if (this.isNetworkError(e)) {
          this.serverUnreachableMessage = 'Cannot reach dashcam server. Check that it is running and port 9302 is open.';
        }
      }
      // Brief wait for FFmpeg to create playlists
      await new Promise((r) => setTimeout(r, 1500));

      // Load each active channel via HLS (wait for ready then loadStream). If /ready never returns true,
      // try loading anyway after a timeout so we don't wait forever.
      const READY_MAX_WAIT_MS = 90000; // 90s then try load anyway
      if (channels.includes(1)) {
        const ch1Done = Promise.race([
          this.waitForStreamReady(200, 1000, 1),
          new Promise<void>((r) => setTimeout(r, READY_MAX_WAIT_MS)),
        ]);
        ch1Done
          .then(() => new Promise((r) => setTimeout(r, 500)))
          .then(() => this.loadStream(1))
          .then(() => this.safePlay(this.videoRefCh1.nativeElement))
          .catch((err) => {
            console.warn('VideoDialog: Channel 1 failed:', err);
            this.isErrorCh1 = true;
            this.isLoadingCh1 = false;
          });
      } else {
        this.isLoadingCh1 = false;
      }
      if (channels.includes(2)) {
        const ch2Done = Promise.race([
          this.waitForStreamReady(150, 800, 2),
          new Promise<void>((r) => setTimeout(r, READY_MAX_WAIT_MS)),
        ]);
        ch2Done
          .then(() => new Promise((r) => setTimeout(r, 500)))
          .then(() => this.loadStream(2))
          .then(() => this.safePlay(this.videoRefCh2.nativeElement))
          .catch((err) => {
            console.warn('VideoDialog: Channel 2 failed:', err);
            this.isErrorCh2 = true;
            this.isLoadingCh2 = false;
          });
      } else {
        this.isLoadingCh2 = false;
      }
    } catch (e) {
      console.error('Error while loading HLS streams', e);
      this.isErrorCh1 = true;
      this.isErrorCh2 = true;
      this.isLoadingCh1 = false;
      this.isLoadingCh2 = false;
    } finally {
      this.loadingStream = false;
    }

    document.addEventListener('fullscreenchange', this.onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', this.onFullscreenChange);
  }

  /** Retry loading a channel after "camera unavailable" (e.g. after server restart). */
  retryChannel(channel: 1 | 2): void {
    if (channel === 1) {
      this.isErrorCh1 = false;
      this.isLoadingCh1 = true;
    } else {
      this.isErrorCh2 = false;
      this.isLoadingCh2 = true;
    }
    this._manifestLoadErrorRetries[channel] = 0;
    const video = channel === 1 ? this.videoRefCh1?.nativeElement : this.videoRefCh2?.nativeElement;
    firstValueFrom(this.jtService.startVideo(this.deviceId, [channel])).catch(() => {}).finally(() => {
      setTimeout(() => {
        if (this.isDestroyed) return;
        this.waitForStreamReady(100, 1000, channel)
          .then(() => new Promise((r) => setTimeout(r, 800)))
          .then(() => this.loadStream(channel))
          .then(() => video && this.safePlay(video))
          .catch((err) => {
            if (channel === 1) { this.isErrorCh1 = true; this.isLoadingCh1 = false; }
            else { this.isErrorCh2 = true; this.isLoadingCh2 = false; }
          });
      }, 2000);
    });
  }

  /** True if error indicates server unreachable (timeout, CORS, connection refused). */
  private isNetworkError(err: any): boolean {
    if (!err) return false;
    const status = err?.status ?? err?.statusCode;
    if (status === 0 || status === 408) return true;
    const msg = (err?.message || err?.error?.message || '').toLowerCase();
    return /timeout|cors|failed to fetch|connection refused|connection timed out|network error/i.test(msg);
  }

  async waitForStreamReady(
    maxRetries = 200,
    initialDelay = 1000,
    channel = 1
  ): Promise<void> {
    const deviceId = this.deviceId;
    let retryDelay = initialDelay;
    const maxDelay = 10000; // Maximum 10 seconds between retries
    let attemptCount = 0;
    let consecutiveFailures = 0; // network/502 errors; after OPTIMISTIC_LOAD_AFTER_FAILURES we try loadStream anyway

    while (attemptCount < maxRetries && !this.isDestroyed) {
      attemptCount++;

      // Check if component is destroyed before making request
      if (this.isDestroyed) {
        throw new Error('Component destroyed');
      }

      try {
        const result = await firstValueFrom(
          this.jtService.checkStreamReady(deviceId, channel)
        );

        consecutiveFailures = 0; // got a response; reset so we don't optimistic-load on transient errors

        // Check again after async operation
        if (this.isDestroyed) {
          throw new Error('Component destroyed');
        }

        // Log detailed response for channel 2 to debug
        if (channel === 2 && attemptCount % 10 === 0) {
          console.log(`VideoDialog: Channel 2 readiness check:`, result);
        }

        if (result.ready) {
          console.log(
            `VideoDialog: Channel ${channel} stream ready after ${attemptCount} attempts`
          );
          return;
        }

        // Exponential backoff: increase delay with each retry, but cap at maxDelay
        retryDelay = Math.min(
          maxDelay,
          initialDelay * Math.pow(1.5, attemptCount - 1)
        );
        if (attemptCount % 10 === 0) {
          // Log every 10th attempt to reduce spam
          const status = result.exists
            ? `exists but not ready (size: ${result.size || 0}, hasExtM3U: ${
                result.hasExtM3U
              }, hasSegments: ${result.hasSegments})`
            : 'does not exist';
          console.log(
            `VideoDialog: Channel ${channel} not ready yet (${status}), waiting... (attempt ${attemptCount}/${maxRetries})`
          );
        }

        // Use timeout that can be cancelled
        await new Promise<void>((resolve, reject) => {
          if (this.isDestroyed) {
            reject(new Error('Component destroyed'));
            return;
          }
          const timeout = setTimeout(() => {
            if (!this.isDestroyed) {
              resolve();
            } else {
              reject(new Error('Component destroyed'));
            }
          }, retryDelay);
          this.streamReadyTimeouts.push(timeout);
        });
      } catch (err: any) {
        // If component is destroyed, stop immediately
        if (this.isDestroyed || err?.message === 'Component destroyed') {
          throw err;
        }

        if (this.isNetworkError(err)) {
          this.serverUnreachableMessage = 'Cannot reach dashcam server. Check that it is running and port 9302 is open.';
        }

        consecutiveFailures++;
        // After many consecutive /ready failures (502, CORS, network), try loading stream anyway
        if (consecutiveFailures >= this.OPTIMISTIC_LOAD_AFTER_FAILURES) {
          console.warn(
            `VideoDialog: Channel ${channel} /ready failed ${consecutiveFailures} times (e.g. 502/CORS) - trying to load stream anyway`
          );
          return;
        }

        // If it's a 404 or the stream doesn't exist, we might need to wait longer
        // or the channel might not be available
        if (attemptCount < maxRetries && !this.isDestroyed) {
          retryDelay = Math.min(
            maxDelay,
            initialDelay * Math.pow(1.5, attemptCount - 1)
          );
          await new Promise<void>((resolve, reject) => {
            if (this.isDestroyed) {
              reject(new Error('Component destroyed'));
              return;
            }
            const timeout = setTimeout(() => {
              if (!this.isDestroyed) {
                resolve();
              } else {
                reject(new Error('Component destroyed'));
              }
            }, retryDelay);
            this.streamReadyTimeouts.push(timeout);
          });
        }
      }
    }

    // Don't throw error - let the caller handle it gracefully
    // Some devices might only have one channel
    if (!this.isDestroyed) {
      console.warn(
        `VideoDialog: Channel ${channel} stream not ready after ${attemptCount} attempts - may not be available`
      );
      throw new Error(
        `Channel ${channel} stream not ready after ${attemptCount} attempts`
      );
    } else {
      throw new Error('Component destroyed');
    }
  }

  async loadStream(channel = 1, useFallback = false, skipToLiveEdge = false) {
    const video =
      channel === 1
        ? this.videoRefCh1.nativeElement
        : this.videoRefCh2.nativeElement;
    const deviceId = this.deviceId;
    const id = this.jtService.getEffectiveDeviceId?.(deviceId) || deviceId || this.DEFAULT_DEVICE_ID;
    const m3u8File = channel === 1 ? 'stream_ch1.m3u8' : 'stream_ch2.m3u8';
    const base = useFallback && this.jtService.getFallbackBase?.() ? this.jtService.getFallbackBase() : this.socketUrl;
    let url = `${base.replace(/\/$/, '')}/streams/${id}/${m3u8File}`;

    if (channel === 1) {
      this.isLoadingCh1 = true;
      this.isErrorCh1 = false;
    } else {
      this.isLoadingCh2 = true;
      this.isErrorCh2 = false;
    }

    // Ensure URL is absolute if it's relative (for HLS.js compatibility)
    if (url && url.startsWith('/')) {
      // Relative URL - browser will resolve it relative to current origin
      // This works with Angular proxy - keep as is
    } else if (
      url &&
      !url.startsWith('http://') &&
      !url.startsWith('https://')
    ) {
      // Make it absolute if it's not already
      url = window.location.origin + (url.startsWith('/') ? url : '/' + url);
    }

    console.log('VideoDialog: Loading stream with URL:', url);

    if (!url) {
      console.error(
        `VideoDialog: No stream URL available for channel ${channel}!`
      );
      if (channel === 1) {
        this.isErrorCh1 = true;
        this.isLoadingCh1 = false;
      } else {
        this.isErrorCh2 = true;
        this.isLoadingCh2 = false;
      }
      return;
    }

    // Wait for m3u8 to be available (server may need 60s+ under packet loss) — poll up to 60s
    const m3u8PollMs = 2000;
    const m3u8MaxWaitMs = 60000;
    let m3u8Ready = false;
    for (let elapsed = 0; elapsed < m3u8MaxWaitMs && !this.isDestroyed; elapsed += m3u8PollMs) {
      try {
        const res = await fetch(url, { method: 'GET', cache: 'no-store' });
        if (res.ok) {
          m3u8Ready = true;
          if (elapsed > 0) {
            console.log(`VideoDialog: Channel ${channel} m3u8 available after ${elapsed}ms`);
          }
          break;
        }
      } catch (_) {}
      await new Promise((r) => setTimeout(r, m3u8PollMs));
    }
    if (!m3u8Ready && !this.isDestroyed) {
      console.warn(`VideoDialog: Channel ${channel} m3u8 not available after ${m3u8MaxWaitMs}ms, loading anyway (HLS will retry)`);
    }

    // Always use HLS.js for better error handling and cross-browser compatibility
    try {
      const HlsLib:any = (await import('hls.js')).default;

      // Check if HLS.js is supported
      if (!HlsLib.isSupported()) {
        // Fallback to native HLS (Safari)
        if (video.canPlayType('application/vnd.apple.mpegurl')) {
          video.src = url;
          video.onloadeddata = () => {
            console.log(
              `VideoDialog: Channel ${channel} stream loaded successfully (native HLS)`
            );
            if (channel === 1) {
              this.isLoadingCh1 = false;
            } else {
              this.isLoadingCh2 = false;
            }
          };
          video.onerror = e => {
            console.error(
              `VideoDialog: Channel ${channel} video element error`,
              e
            );
            if (channel === 1) {
              this.isLoadingCh1 = false;
              this.isErrorCh1 = true;
            } else {
              this.isLoadingCh2 = false;
              this.isErrorCh2 = true;
            }
          };
          return;
        } else {
          throw new Error('HLS not supported in this browser');
        }
      }
      const hlsInstance =
        channel === 1 ? this.hlsInstanceCh1 : this.hlsInstanceCh2;
      if (hlsInstance) {
        this._liveStallCleanup[channel as 1 | 2]?.();
        this._liveStallCleanup[channel as 1 | 2] = undefined;
        try {
          hlsInstance.destroy();
        } catch (e) {}
      }

      const ch = channel as 1 | 2;
      if (this._startBufferCheckTimeout[ch]) {
        clearTimeout(this._startBufferCheckTimeout[ch]);
        this._startBufferCheckTimeout[ch] = undefined;
      }
      this._startBufferCheckStarted[ch] = undefined;

      // HLS.js 1.6: LoadPolicies (replacing deprecated x-LoadingTimeOut/MaxRetry/RetryDelay) + low-bandwidth / stall-reduction options
      const ErrorDetails = (HlsLib as any).ErrorDetails || {};
      const manifestLoadError = ErrorDetails.MANIFEST_LOAD_ERROR || 'manifestLoadError';
      const manifestParsingError = ErrorDetails.MANIFEST_PARSING_ERROR || 'manifestParsingError';
      const bufferStalledError = ErrorDetails.BUFFER_STALLED_ERROR || 'bufferStalledError';
      const fragLoadTimeOut = ErrorDetails.FRAG_LOAD_TIMEOUT || 'fragLoadTimeOut';
      const fragParsingError = ErrorDetails.FRAG_PARSING_ERROR || 'fragParsingError';
      const bufferAppendError = ErrorDetails.BUFFER_APPEND_ERROR || 'bufferAppendError';

      const newHlsInstance = new HlsLib({
        xhrSetup: (xhr: XMLHttpRequest, url: string) => {
          xhr.withCredentials = false;
        },
        lowLatencyMode: false,
        maxBufferLength: 90,
        maxMaxBufferLength: 140,
        maxBufferSize: 90 * 1000 * 1000, // ~90MB for 90s at ~1Mbps (high packet loss / stall resilience)
        backBufferLength: Infinity,
        maxBufferHole: 0.5,
        highBufferWatchdogPeriod: 3,
        nudgeOffset: 0.5,
        nudgeMaxRetry: 16,
        liveSyncDuration: 14,
        liveMaxLatencyDuration: 30,
        liveSyncOnStallIncrease: 2.5,
        maxLiveSyncPlaybackRate: 1.1,
        startOnSegmentBoundary: true,
        detectStallWithCurrentTimeMs: 1000,
        enableWorker: false,
        startLevel: -1,
        manifestLoadPolicy: {
          default: {
            maxTimeToFirstByteMs: 15000,
            maxLoadTimeMs: 25000,
            timeoutRetry: { maxNumRetry: 3, retryDelayMs: 1000, maxRetryDelayMs: 5000 },
            errorRetry: { maxNumRetry: 10, retryDelayMs: 2000, maxRetryDelayMs: 15000, backoff: 'linear' },
          },
        },
        playlistLoadPolicy: {
          default: {
            maxTimeToFirstByteMs: 10000,
            maxLoadTimeMs: 20000,
            timeoutRetry: { maxNumRetry: 2, retryDelayMs: 1000, maxRetryDelayMs: 5000 },
            errorRetry: { maxNumRetry: 8, retryDelayMs: 1500, maxRetryDelayMs: 12000, backoff: 'linear' },
          },
        },
        fragLoadPolicy: {
          default: {
            maxTimeToFirstByteMs: 18000,
            maxLoadTimeMs: 70000,
            timeoutRetry: { maxNumRetry: 6, retryDelayMs: 1800, maxRetryDelayMs: 12000 },
            errorRetry: { maxNumRetry: 10, retryDelayMs: 2200, maxRetryDelayMs: 15000, backoff: 'linear' },
          },
        },
      });
      newHlsInstance.on(HlsLib.Events.MANIFEST_PARSED, () => {
        console.log(
          `VideoDialog: Channel ${channel} HLS manifest parsed successfully`
        );
        if (channel === 1) {
          this.isLoadingCh1 = false;
          this.hlsInstanceCh1 = newHlsInstance;
        } else {
          this.isLoadingCh2 = false;
          this.hlsInstanceCh2 = newHlsInstance;
        }
      });

      // When level is loaded, start playback only when we have enough buffer (tryStartWhenBuffered waits for MIN_BUFFER_AHEAD_BEFORE_PLAY_S)
      let levelLoadedOnce = false;
      newHlsInstance.on(HlsLib.Events.LEVEL_LOADED, () => {
        if (this.isDestroyed || levelLoadedOnce) return;
        levelLoadedOnce = true;
        const tryPlay = () => {
          if (this.isDestroyed) return;
          if (video.readyState >= 2 && video.paused) this.tryStartWhenBuffered(video, channel as 1 | 2);
        };
        setTimeout(tryPlay, 400);
        setTimeout(tryPlay, 1500);
      });

      newHlsInstance.on(HlsLib.Events.MANIFEST_PARSED, () => {
        setTimeout(() => {
          if (this.isDestroyed) return;
          if (video.readyState >= 2 && video.paused) this.tryStartWhenBuffered(video, channel as 1 | 2);
        }, 600);
      });

      video.onloadeddata = () => {
        console.log(`VideoDialog: Channel ${channel} video data loaded`);
        if (!this.isDestroyed && video.paused) this.tryStartWhenBuffered(video, channel as 1 | 2);
      };

      video.oncanplay = () => {
        console.log(`VideoDialog: Channel ${channel} video can play`);
        if (!this.isDestroyed && video.paused) this.tryStartWhenBuffered(video, channel as 1 | 2);
      };

      newHlsInstance.on(HlsLib.Events.FRAG_LOADED, () => {
        if (!this.isDestroyed && video.paused && !this.playing) {
          setTimeout(() => {
            if (!this.isDestroyed && video.paused) this.tryStartWhenBuffered(video, channel as 1 | 2);
          }, 100);
        }
      });

      // When a new fragment is buffered, keep live stream playing (resume if it paused between segments)
      newHlsInstance.on(HlsLib.Events.FRAG_BUFFERED, () => {
        if (this.isDestroyed) return;
        if (video.paused && video.readyState >= 2) {
          video
            .play()
            .then(() => {
              this.playing = true;
            })
            .catch(() => {});
        }
      });

      // When live playlist is updated (new segments), ensure we keep playing
      newHlsInstance.on(HlsLib.Events.LEVEL_UPDATED, () => {
        if (this.isDestroyed) return;
        if (video.paused && video.readyState >= 2) {
          this.safePlay(video);
        }
      });

      // If live stream stalls (e.g. waiting for next segment), retry play when we have data again
      let stallPlayTimeout: ReturnType<typeof setTimeout> | null = null;
      const tryPlayAfterStall = () => {
        if (this.isDestroyed || !video.paused) return;
        stallPlayTimeout = setTimeout(() => {
          stallPlayTimeout = null;
          if (this.isDestroyed || !video.paused) return;
          if (video.readyState >= 2) {
            this.safePlay(video);
          }
        }, 400);
      };
      const onPlaying = () => {
        if (stallPlayTimeout) {
          clearTimeout(stallPlayTimeout);
          stallPlayTimeout = null;
        }
      };
      video.addEventListener('waiting', tryPlayAfterStall);
      video.addEventListener('playing', onPlaying);

      // Live-edge recovery: only when really stuck, and throttle seeks to avoid pause/load loop
      let lastCurrentTime = 0;
      let lastStuckCheck = 0;
      const liveRecoveryInterval = setInterval(() => {
        if (this.isDestroyed) return;
        const hls = channel === 1 ? this.hlsInstanceCh1 : this.hlsInstanceCh2;
        if (!hls || video.readyState < 2) return;
        const now = Date.now();
        const ct = video.currentTime;
        const bufferedEnd = video.buffered.length > 0 ? video.buffered.end(0) : 0;
        const atEndOfBuffer = bufferedEnd > 0 && ct >= bufferedEnd - 6; // 6s from end — recover earlier to reduce stall
        const stuck = !video.paused && ct === lastCurrentTime && (now - lastStuckCheck) > 4000; // 4s no progress
        if (video.paused) {
          lastStuckCheck = now;
        } else {
          if (ct !== lastCurrentTime) lastStuckCheck = now;
          lastCurrentTime = ct;
        }
        const lastSeek = this.lastLiveEdgeSeek[channel] || 0;
        const allowSeek = (now - lastSeek) >= VideoDialogComponent.BUFFER_STALL_RECOVERY_MIN_MS;
        const livePos = (hls as any).liveSyncPosition;
        const seekToLive = typeof livePos === 'number' && livePos >= 0 ? livePos : null;
        if (stuck && allowSeek) {
          try {
            if (seekToLive !== null) {
              this.lastLiveEdgeSeek[channel] = now;
              hls.startLoad(seekToLive);
            }
            this.safePlay(video);
          } catch (e) {}
        } else if (atEndOfBuffer && allowSeek) {
          try {
            if (seekToLive !== null) {
              this.lastLiveEdgeSeek[channel] = now;
              hls.startLoad(seekToLive);
            }
            this.safePlay(video);
          } catch (e) {}
        } else if (video.paused && (now - lastStuckCheck) > 3000) {
          lastStuckCheck = now;
          this.safePlay(video);
        }
      }, 2000); // Check every 2s so we recover sooner when at end of buffer
      const onEnded = () => {
        if (this.isDestroyed) return;
        const hls = channel === 1 ? this.hlsInstanceCh1 : this.hlsInstanceCh2;
        if (!hls) return;
        try {
          const livePos = (hls as any).liveSyncPosition;
          if (typeof livePos === 'number' && livePos >= 0) hls.startLoad(livePos);
          this.safePlay(video);
        } catch (e) {}
      };
      video.addEventListener('ended', onEnded);
      const onTimeUpdate = () => { lastCurrentTime = video.currentTime; };
      video.addEventListener('timeupdate', onTimeUpdate);
      const onVideoPlay = () => this.ngZone.run(() => { this.playing = true; });
      const onVideoPause = () => this.ngZone.run(() => { this.playing = false; });
      video.addEventListener('play', onVideoPlay);
      video.addEventListener('pause', onVideoPause);

      this._liveStallCleanup[channel as 1 | 2] = () => {
        clearInterval(liveRecoveryInterval);
        const ch = channel as 1 | 2;
        if (this._startBufferCheckTimeout[ch]) {
          clearTimeout(this._startBufferCheckTimeout[ch]);
          this._startBufferCheckTimeout[ch] = undefined;
        }
        video.removeEventListener('waiting', tryPlayAfterStall);
        video.removeEventListener('playing', onPlaying);
        video.removeEventListener('ended', onEnded);
        video.removeEventListener('timeupdate', onTimeUpdate);
        video.removeEventListener('play', onVideoPlay);
        video.removeEventListener('pause', onVideoPause);
        if (stallPlayTimeout) {
          clearTimeout(stallPlayTimeout);
          stallPlayTimeout = null;
        }
      };

      newHlsInstance.on(HlsLib.Events.ERROR, (_event: any, data: any) => {
        if (data.fatal) {
          const fragUrl = data.url || data.frag?.url || '';
          if (data.type === HlsLib.ErrorTypes.MEDIA_ERROR && data.details === fragParsingError) {
            console.warn(
              `VideoDialog: Channel ${channel} corrupt segment (fragParsingError)${fragUrl ? ` — skipping and recovering: ${fragUrl.split('/').pop()}` : ' — recovering by skipping to live edge'}`
            );
          } else {
            console.error(
              `VideoDialog: Channel ${channel} HLS fatal error: ${data.type} ${data.details}${fragUrl ? ` ${fragUrl}` : ''}`
            );
          }

          // For manifest parsing errors, fetch and log the actual content
          if (
            data.type === HlsLib.ErrorTypes.NETWORK_ERROR &&
            data.details === manifestParsingError
          ) {
            console.error(
              `VideoDialog: Channel ${channel} manifest parsing error - fetching m3u8 content to debug...`
            );
            fetch(data.url || url)
              .then(response => response.text())
              .then(content => {
                console.error(
                  `VideoDialog: Channel ${channel} m3u8 file content:`,
                  content
                );
                console.error(
                  `VideoDialog: Channel ${channel} m3u8 file length:`,
                  content.length
                );
              })
              .catch(err => {
                console.error(
                  `VideoDialog: Channel ${channel} failed to fetch m3u8 content:`,
                  err
                );
              });
          }

          switch (data.type) {
            case HlsLib.ErrorTypes.NETWORK_ERROR:
              // 503 / manifest load error: retry several times (helps after server restart), then show "channel unavailable"
              const MANIFEST_LOAD_MAX_RETRIES = 12;
              if (data.details === manifestLoadError || data.details === manifestParsingError) {
                const retries = (this._manifestLoadErrorRetries[channel] || 0) + 1;
                this._manifestLoadErrorRetries[channel] = retries;
                if (retries >= MANIFEST_LOAD_MAX_RETRIES) {
                  // Before giving up, try fallback IP if configured and not yet tried
                  const fallbackBase = this.jtService.getFallbackBase?.() || '';
                  const hasFallback = !!fallbackBase;
                  if (hasFallback && !url?.includes(fallbackBase)) {
                    console.warn(`VideoDialog: Channel ${channel} primary failed, retrying with fallback IP...`);
                    this._manifestLoadErrorRetries[channel] = 0; // reset so we get one more retry
                    try {
                      newHlsInstance.destroy();
                    } catch (e) {}
                    if (channel === 1) this.hlsInstanceCh1 = null; else this.hlsInstanceCh2 = null;
                    setTimeout(() => {
                      if (!this.isDestroyed) this.loadStream(channel, true);
                    }, 500);
                    break;
                  }
                  console.warn(`VideoDialog: Channel ${channel} unavailable after ${retries} attempts (e.g. 503), giving up`);
                  this.ngZone.run(() => {
                    if (channel === 1) {
                      this.isErrorCh1 = true;
                      this.isLoadingCh1 = false;
                    } else {
                      this.isErrorCh2 = true;
                      this.isLoadingCh2 = false;
                    }
                  });
                  try {
                    newHlsInstance.destroy();
                  } catch (e) {}
                  if (channel === 1) this.hlsInstanceCh1 = null; else this.hlsInstanceCh2 = null;
                  break;
                }
                const retryDelayMs = retries <= 2 ? 2000 : 4000; // longer delay after 2nd retry (e.g. server still starting)
                console.log(
                  `VideoDialog: Channel ${channel} manifest load error (attempt ${retries}/${MANIFEST_LOAD_MAX_RETRIES}), retrying in ${retryDelayMs / 1000}s...`
                );
                setTimeout(() => {
                  if (!this.isDestroyed && newHlsInstance) {
                    try {
                      newHlsInstance.startLoad();
                    } catch (e) {
                      console.error(
                        `VideoDialog: Channel ${channel} failed to retry:`,
                        e
                      );
                    }
                  }
                }, retryDelayMs);
              } else {
                console.log(
                  `VideoDialog: Channel ${channel} network error, retrying...`
                );
                try {
                  newHlsInstance.startLoad();
                } catch (e) {
                  console.error(
                    `VideoDialog: Channel ${channel} failed to retry:`,
                    e
                  );
                }
              }
              break;
            case HlsLib.ErrorTypes.MEDIA_ERROR:
              if (data.details !== fragParsingError) {
                console.log(`VideoDialog: Channel ${channel} media error (${data.details}), trying to recover...`);
              }
              // fragParsingError = corrupt/invalid segment (e.g. from server decode errors). recoverMediaError() often fails; reload skips bad fragment.
              const isFragParsingError = data.details === fragParsingError;
              if (isFragParsingError) {
                const now = Date.now();
                let windowStart = this._fragParsingReloadWindowStart[channel] ?? 0;
                if (now - windowStart > 45000) {
                  windowStart = now;
                  this._fragParsingReloadWindowStart[channel] = now;
                  this._fragParsingReloadCount[channel] = 0;
                  this._fragParsingFirstSegmentRetry[channel] = false;
                }
                const count = (this._fragParsingReloadCount[channel] ?? 0) + 1;
                this._fragParsingReloadCount[channel] = count;
                if (count <= 4) {
                  const isFirstSegment = /_0*0\.ts$/i.test(fragUrl) || fragUrl.includes('_000.ts');
                  const tryFromStart = isFirstSegment && !this._fragParsingFirstSegmentRetry[channel];
                  if (tryFromStart) this._fragParsingFirstSegmentRetry[channel] = true;
                  console.log(
                    tryFromStart
                      ? `VideoDialog: Channel ${channel} fragParsingError on first segment — reloading from start (${count}/4)...`
                      : `VideoDialog: Channel ${channel} fragParsingError — reloading and skipping to live edge (${count}/4 in window)...`
                  );
                  try {
                    newHlsInstance.destroy();
                  } catch (e) {}
                  if (channel === 1) this.hlsInstanceCh1 = null; else this.hlsInstanceCh2 = null;
                  this._liveStallCleanup[channel as 1 | 2]?.();
                  const skipToLiveEdge = !tryFromStart;
                  setTimeout(() => {
                    if (!this.isDestroyed) {
                      this.loadStream(channel, false, skipToLiveEdge).catch(err => {
                        console.error(`VideoDialog: Channel ${channel} reload after fragParsingError failed:`, err);
                      });
                    }
                  }, 800);
                  break;
                }
              }
              try {
                // For bufferAppendError, try a more aggressive recovery
                if (data.details === bufferAppendError) {
                  console.log(
                    `VideoDialog: Channel ${channel} buffer append error - attempting recovery...`
                  );
                  try {
                    newHlsInstance.recoverMediaError();
                    setTimeout(() => {
                      if (this.isDestroyed) return;
                      const currentInstance =
                        channel === 1 ? this.hlsInstanceCh1 : this.hlsInstanceCh2;
                      if (currentInstance?.media) {
                        const videoEl =
                          channel === 1 ? this.videoRefCh1.nativeElement : this.videoRefCh2.nativeElement;
                        if (videoEl.error?.code === 3 && this.allowMediaErrorReload(channel)) {
                          console.log(
                            `VideoDialog: Channel ${channel} decode error persists - reloading and skipping to live (windowed)...`
                          );
                          try {
                            currentInstance.destroy();
                          } catch (e) {}
                          if (channel === 1) this.hlsInstanceCh1 = null; else this.hlsInstanceCh2 = null;
                          this._liveStallCleanup[channel as 1 | 2]?.();
                          this.loadStream(channel, false, true).catch(err => {
                            console.error(`VideoDialog: Channel ${channel} reload after bufferAppendError failed:`, err);
                          });
                        }
                      }
                    }, 2000);
                  } catch (e) {
                    console.error(`VideoDialog: Channel ${channel} bufferAppendError recovery failed:`, e);
                    if (this.allowMediaErrorReload(channel)) {
                      try {
                        newHlsInstance.destroy();
                      } catch (e2) {}
                      if (channel === 1) this.hlsInstanceCh1 = null; else this.hlsInstanceCh2 = null;
                      this._liveStallCleanup[channel as 1 | 2]?.();
                      setTimeout(() => {
                        if (!this.isDestroyed) this.loadStream(channel, false, true).catch(() => {});
                      }, 800);
                    }
                  }
                } else {
                  // Standard recovery for other media errors
                  newHlsInstance.recoverMediaError();
                }
              } catch (e) {
                console.error(`VideoDialog: Channel ${channel} failed to recover:`, e);
                if (!this.isDestroyed && this.allowMediaErrorReload(channel)) {
                  try {
                    newHlsInstance.destroy();
                  } catch (e2) {}
                  if (channel === 1) this.hlsInstanceCh1 = null; else this.hlsInstanceCh2 = null;
                  this._liveStallCleanup[channel as 1 | 2]?.();
                  setTimeout(() => {
                    if (!this.isDestroyed) {
                      this.loadStream(channel, false, true).catch(err => {
                        console.error(`VideoDialog: Channel ${channel} reload failed:`, err);
                      });
                    }
                  }, 800);
                }
              }
              break;
            default:
              console.warn(`VideoDialog: Channel ${channel} fatal error (${data.details}), attempting one reload...`);
              if (this.allowDefaultErrorReload(channel)) {
                try {
                  newHlsInstance.destroy();
                } catch (e) {}
                if (channel === 1) this.hlsInstanceCh1 = null; else this.hlsInstanceCh2 = null;
                this._liveStallCleanup[channel as 1 | 2]?.();
                setTimeout(() => {
                  if (!this.isDestroyed) this.loadStream(channel, false, true).catch(() => {});
                }, 800);
              } else {
                if (channel === 1) {
                  this.isLoadingCh1 = false;
                  this.isErrorCh1 = true;
                } else {
                  this.isLoadingCh2 = false;
                  this.isErrorCh2 = true;
                }
              }
              break;
          }
        } else {
          // Non-fatal errors - handle buffer stalls for live streaming
          if (data.details === bufferStalledError) {
            const now = Date.now();
            const lastWarning = this.lastBufferStallWarning[channel] || 0;
            if (now - lastWarning > 30000) {
              console.warn(`VideoDialog: Channel ${channel} buffer stalled (HLS nudge + interval will recover)`);
              this.lastBufferStallWarning[channel] = now;
            }
            // Proactive jump to live (throttled) so we recover sooner than waiting for the 2s interval
            const lastRecovery = this.lastBufferStallRecovery[channel] || 0;
            if ((now - lastRecovery) >= VideoDialogComponent.BUFFER_STALL_RECOVERY_MIN_MS) {
              this.lastBufferStallRecovery[channel] = now;
              this.lastLiveEdgeSeek[channel] = now;
              setTimeout(() => {
                if (this.isDestroyed || !newHlsInstance) return;
                try {
                  const livePos = (newHlsInstance as any).liveSyncPosition;
                  if (typeof livePos === 'number' && livePos >= 0) {
                    newHlsInstance.startLoad(livePos);
                  } else {
                    newHlsInstance.startLoad(-1);
                  }
                  this.safePlay(video);
                } catch (e) {}
              }, 200);
            }
          } else if (data.details === fragLoadTimeOut) {
            // Do NOT call startLoad(-1) here — same as bufferStalledError; let HLS retry + interval recover to avoid stall loop
            const now = Date.now();
            const lastWarning = this.lastFragTimeoutWarning[channel] || 0;
            if (now - lastWarning > 20000) {
              console.warn(`VideoDialog: Channel ${channel} fragment load timeout (HLS retry + interval will recover)`);
              this.lastFragTimeoutWarning[channel] = now;
            }
          } else if (data.details === fragParsingError) {
            // Non-fatal: corrupt segment (e.g. segment_ch2_002.ts). Skip to live edge so we don't retry the same bad fragment.
            const now = Date.now();
            const lastSkip = this.lastNonFatalFragParsingSkip[channel] || 0;
            if (now - lastSkip > 12000) {
              this.lastNonFatalFragParsingSkip[channel] = now;
              try {
                setTimeout(() => {
                  if (!this.isDestroyed && newHlsInstance) {
                    try {
                      (newHlsInstance as any).startLoad(-1);
                    } catch (e) {}
                  }
                }, 300);
              } catch (e) {}
            }
          } else {
            // Only log other non-fatal errors occasionally to reduce spam
            if (Math.random() < 0.1) {
              // Log 10% of non-fatal errors
              console.warn(
                `VideoDialog: Channel ${channel} HLS non-fatal error:`,
                data.details
              );
            }
          }
        }
      });

      // Add video element error handler as fallback
      video.onerror = e => {
        console.error(
          `VideoDialog: Channel ${channel} video element error`,
          e,
          video.error
        );
        // Try to recover using HLS.js
        if (newHlsInstance && !this.isDestroyed) {
          try {
            console.log(
              `VideoDialog: Channel ${channel} attempting recovery via HLS.js`
            );
            newHlsInstance.startLoad();
          } catch (err) {
            console.error(
              `VideoDialog: Channel ${channel} recovery failed:`,
              err
            );
            if (channel === 1) {
              this.isErrorCh1 = true;
              this.isLoadingCh1 = false;
            } else {
              this.isErrorCh2 = true;
              this.isLoadingCh2 = false;
            }
          }
        }
      };

      console.log(
        `VideoDialog: Loading HLS source for channel ${channel}:`,
        url
      );

      newHlsInstance.loadSource(url);
      newHlsInstance.attachMedia(video);
      // After fragParsingError reload, start from live edge to skip corrupt segment (e.g. segment_ch2_002.ts)
      if (skipToLiveEdge) {
        newHlsInstance.once(HlsLib.Events.LEVEL_LOADED, () => {
          if (this.isDestroyed || !newHlsInstance) return;
          setTimeout(() => {
            if (this.isDestroyed || !newHlsInstance) return;
            try {
              (newHlsInstance as any).startLoad(-1); // -1 = start from end (live edge) for live streams
            } catch (e) {}
          }, 150);
        });
      }

      if (channel === 1) {
        this.hlsInstanceCh1 = newHlsInstance;
      } else {
        this.hlsInstanceCh2 = newHlsInstance;
      }
    } catch (err) {
      console.error(
        `VideoDialog: Error loading channel ${channel} stream:`,
        err
      );
      if (channel === 1) {
        this.isLoadingCh1 = false;
        this.isErrorCh1 = true;
      } else {
        this.isLoadingCh2 = false;
        this.isErrorCh2 = true;
      }
    }
  }

  ngOnDestroy() {
    this.isDestroyed = true; // Mark as destroyed to stop all operations

    if (this.useVendorDemoUi) {
      try {
        this.dashcam?.sendVendorPttBridge(false);
      } catch {
        /* ignore */
      }
      this.stopVendorPttLocalMic();
    }

    document.removeEventListener('fullscreenchange', this.onFullscreenChange);
    document.removeEventListener('webkitfullscreenchange', this.onFullscreenChange);
    const doc = document as Document & { fullscreenElement?: Element; webkitFullscreenElement?: Element; exitFullscreen?: () => Promise<void>; webkitExitFullscreen?: () => Promise<void> };
    if (doc.fullscreenElement ?? doc.webkitFullscreenElement) {
      (doc.exitFullscreen ?? doc.webkitExitFullscreen)?.call(doc);
    }

    // Clear all pending stream ready timeouts
    this.streamReadyTimeouts.forEach(timeout => {
      try {
        clearTimeout(timeout);
      } catch (e) {
        // Ignore errors
      }
    });
    this.streamReadyTimeouts = [];

    // Immediately stop MediaRecorder if active
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      try {
        this.mediaRecorder.stop();
      } catch (e) {
        // Ignore errors when stopping
      }
      this.mediaRecorder = null;
    }

    // Stop all media tracks immediately
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => {
        try {
          track.stop();
        } catch (e) {
          // Ignore errors
        }
      });
      this.mediaStream = null;
    }

    this.talking = false;

    // Cleanup live stall recovery listeners and HLS instances
    this._liveStallCleanup[1]?.();
    this._liveStallCleanup[2]?.();
    this._liveStallCleanup = {};
    if (this.hlsInstanceCh1) {
      try {
        this.hlsInstanceCh1.destroy();
      } catch (e) {
        // Ignore errors
      }
      this.hlsInstanceCh1 = null;
    }
    if (this.hlsInstanceCh2) {
      try {
        this.hlsInstanceCh2.destroy();
      } catch (e) {
        // Ignore errors
      }
      this.hlsInstanceCh2 = null;
    }

    // WebRTC Cleanup
    if (this.socket) {
      this.socket.disconnect();
    }
    this.consumers.forEach(consumer => {
      try {
        consumer.close();
      } catch (e) {}
    });
    this.consumers.clear();
    if (this.consumerTransport) {
      try {
        this.consumerTransport.close();
      } catch (e) {}
    }

    // Stop video stream (fire and forget)
    this.jtService.stopVideo(this.deviceId).subscribe({
      next: () => {},
      error: () => {},
    });
    // Only call stop-audio if we started intercom this session (avoids 404 when server has no /audio route or device disconnected)
    if (this._intercomStarted) {
      this.jtService.stopTalk(this.deviceId).subscribe({
        next: () => {},
        error: () => {},
      });
    }
  }

  /**
   * Vendor access value: `environment.vendor` shared config, or `localStorage.gpstracktechVendorApiKey` for dev.
   */
  private getVendorApiKey(): string {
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

  /**
   * `accessCode` header + JSON — `gpstracktechVendorAccessCode` / localStorage, else same as API key.
   * Vendor returns `{ code: 504, msg: "Access code missing" }` if omitted.
   */
  private getVendorAccessCodeForRequest(): string {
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
    return this.getVendorApiKey();
  }

  /** Base URL for vendor `HttpClient` POSTs: dev proxy path when set, else public HTTPS API. */
  private getVendorApiBase(): string {
    const env = environment as {
      gpstracktechVendorHttpProxyBase?: string;
      gpstracktechVendorApiBase?: string;
    };
    const proxy = env.gpstracktechVendorHttpProxyBase;
    if (typeof proxy === 'string' && proxy.trim()) return proxy.replace(/\/$/, '');
    return (env.gpstracktechVendorApiBase || 'https://y.gpstracktech.com/api').replace(/\/$/, '');
  }

  /** Global vendor headers — includes `accessCode` + alternate spellings (`access-code`, `X-Access-Code`). */
  private buildVendorAuthHeaders(): HttpHeaders {
    return buildGpstracktechVendorHttpHeaders(this.getVendorApiKey(), this.getVendorAccessCodeForRequest());
  }

  /** Vendor JSON often returns HTTP 200 with `{ code: 504, msg: "..." }` — treat non-zero `code` as failure. */
  private vendorBusinessOk(body: unknown): boolean {
    if (body == null || typeof body !== 'object') return true;
    const b = body as Record<string, unknown>;
    if (!('code' in b)) return true;
    const c = b['code'];
    return c === 0 || c === '0' || c === 200 || c === '200';
  }

  private vendorBusinessMsg(body: unknown): string {
    if (body == null || typeof body !== 'object') return 'Request failed';
    const b = body as Record<string, unknown>;
    const sub = b['subCode'] != null ? ` (${String(b['subCode'])})` : '';
    return `${String(b['msg'] ?? b['message'] ?? 'error')}${sub}`;
  }

  /**
   * Toggle vendor camera channel on/off using timingPhotoSet.
   * When mock mode is ON: logs payload and simulates success without calling vendor.
   */
  async toggleChannel(channelNumber: number, status: number): Promise<void> {
    const ch = Number(channelNumber);
    if (![1, 2, 3, 4, 5].includes(ch)) {
      this.lastVendorToggleError = `Invalid channel: ${channelNumber}`;
      return;
    }

    const onOff = status ? 1 : 0;
    this.vendorChannelStates[ch] = onOff as 0 | 1;

    // Keep the UI mode in sync when users toggle channels individually.
    // (This is mostly relevant if you later re-enable per-channel toggles.)
    const c1 = this.vendorChannelStates[1] === 1;
    const c2 = this.vendorChannelStates[2] === 1;
    this.vendorChannelMode = c1 && c2 ? 'both' : c1 ? 'road' : 'cabin';

    await this.applyVendorChannelStates({
      message: `Channels updated: Ch1=${c1 ? 'ON' : 'OFF'}, Ch2=${c2 ? 'ON' : 'OFF'}`,
    });
  }

  async setVendorChannelMode(mode: 'cabin' | 'road' | 'both'): Promise<void> {
    this.vendorChannelMode = mode;
    // Reset 3..5 to 0, only support Ch1/Ch2 for now.
    this.vendorChannelStates[1] = mode === 'road' || mode === 'both' ? 1 : 0;
    this.vendorChannelStates[2] = mode === 'cabin' || mode === 'both' ? 1 : 0;
    this.vendorChannelStates[3] = 0;
    this.vendorChannelStates[4] = 0;
    this.vendorChannelStates[5] = 0;

    const enabled =
      mode === 'cabin' ? 'Cabin (Ch2)' : mode === 'road' ? 'Road (Ch1)' : 'Both (Ch1+Ch2)';
    await this.applyVendorChannelStates({ message: `Channel mode: ${enabled}` });
  }

  /**
   * Apply the full channel enable/disable map in a single timingPhotoSet request.
   * This avoids the previous behavior where enabling one channel would turn off the others.
   */
  private async applyVendorChannelStates({ message }: { message?: string }): Promise<void> {
    this.lastVendorToggleMessage = null;
    this.lastVendorToggleError = null;

    const termNorm = normalizeGpstracktechVendorDeviceId(
      String(this.terminalNo || this.deviceId || '')
    );
    if (!termNorm) {
      this.lastVendorToggleError = 'terminalNo is required (Device ID).';
      return;
    }

    const vendorKey = this.getVendorApiKey();
    const accessCode = this.getVendorAccessCodeForRequest();

    const payload: any = {
      accessCode,
      access_code: accessCode,
      key: vendorKey,
      terminalNo: termNorm,
      timingPhoto: {
        channelOne: this.vendorChannelStates[1] ?? 0,
        channelTwo: this.vendorChannelStates[2] ?? 0,
        channelThree: this.vendorChannelStates[3] ?? 0,
        channelFour: this.vendorChannelStates[4] ?? 0,
        channelFive: this.vendorChannelStates[5] ?? 0,
        memoryFlag: 0,
        timeInterval: 5,
        timeUnit: 0,
      },
    };

    const endpoint = appendGpstracktechAuthQuery(
      `${this.getVendorApiBase()}/command/timingPhotoSet`,
      vendorKey,
      accessCode
    );

    if (this.isMockMode) {
      console.log('[VENDOR_VIDEO:MOCK] applyVendorChannelStates payload', payload);
      this.lastVendorToggleMessage = `Mock OK: ${message || 'Channels updated'}`;
      return;
    }

    if (!vendorKey) {
      this.lastVendorToggleError =
        'Vendor API key is not set. Add gpstracktechVendorApiKey in src/environments/environment.vendor.shared.ts or localStorage (see docs).';
      return;
    }

    try {
      const headers = this.buildVendorAuthHeaders();
      logGpstracktechOutboundRequest('POST /command/timingPhotoSet', {
        method: 'POST',
        url: endpoint,
        headers: gpstracktechHttpHeadersToRecord(headers),
        body: payload,
      });
      const res: unknown = await firstValueFrom(this.http.post(endpoint, payload, { headers }));
      if (!this.vendorBusinessOk(res)) {
        this.lastVendorToggleError = `Channel apply failed: ${this.vendorBusinessMsg(res)}`;
        return;
      }
      this.lastVendorToggleMessage = `${message || 'Channels updated'} (sent)`;
    } catch (e: any) {
      const msg = e?.error?.msg || e?.error?.message || e?.message || 'Request failed';
      this.lastVendorToggleError = `Channel apply failed: ${msg}`;
      console.error('[VENDOR_VIDEO] applyVendorChannelStates error', e);
    }
  }

  togglePlay() {
    // Toggle play for both videos
    const videoCh1 = this.videoRefCh1.nativeElement;
    const videoCh2 = this.videoRefCh2.nativeElement;

    if (videoCh1.paused) {
      this.safePlay(videoCh1);
      this.safePlay(videoCh2);
    } else {
      videoCh1.pause();
      videoCh2.pause();
      this.playing = false;
    }
  }

  /** Tap on video to start playback if autoplay was blocked (no native controls for live look). */
  onVideoTap(channel: 1 | 2): void {
    const video =
      channel === 1 ? this.videoRefCh1?.nativeElement : this.videoRefCh2?.nativeElement;
    if (video && video.paused && video.readyState >= 2) {
      this.safePlay(video);
    }
  }

  toggleMute() {
    this.audioMuted = !this.audioMuted;
    const v1 = this.videoRefCh1?.nativeElement as HTMLVideoElement | undefined;
    const v2 = this.videoRefCh2?.nativeElement as HTMLVideoElement | undefined;
    const videos = [v1, v2].filter(Boolean) as HTMLVideoElement[];
    for (const v of videos) {
      v.muted = this.audioMuted;
      v.volume = 1;
      // Sync DOM attribute so native volume control can re-enable (browsers often grey it out when muted)
      if (this.audioMuted) {
        v.setAttribute('muted', '');
      } else {
        v.removeAttribute('muted');
      }
    }
  }

  /** Toggle fullscreen on the video container (like reference site options). */
  toggleFullscreen(): void {
    const el = this.videoContainerRef?.nativeElement;
    if (!el) return;
    const doc = document as Document & { fullscreenElement?: Element; webkitFullscreenElement?: Element; exitFullscreen?: () => Promise<void>; webkitExitFullscreen?: () => Promise<void> };
    const isCurrentlyFull = !!(doc.fullscreenElement ?? doc.webkitFullscreenElement);
    if (isCurrentlyFull) {
      (doc.exitFullscreen ?? doc.webkitExitFullscreen)?.call(doc);
      this.isFullscreen = false;
    } else {
      (el.requestFullscreen ?? (el as any).webkitRequestFullscreen)?.call(el);
      this.isFullscreen = true;
    }
  }

  private onFullscreenChange = (): void => {
    const doc = document as Document & { fullscreenElement?: Element; webkitFullscreenElement?: Element };
    this.isFullscreen = !!(doc.fullscreenElement ?? doc.webkitFullscreenElement);
  };

  // ---------------- WebRTC Implementation ----------------

  private async initWebRtc(): Promise<void> {
    console.log('VideoDialog: Initializing WebRTC...');
    return new Promise((resolve, reject) => {
      // Create socket connection
      this.socket = io(this.socketUrl, {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      });

      this.socket.on('connect_error', err => {
        console.error('Socket connection error:', err);
        if (
          this.socketUrl.includes('localhost') ||
          this.socketUrl.includes('127.0.0.1')
        ) {
          console.warn('Ensure the dashcam server (IP:9302 or proxy) is reachable.');
        } else {
          console.warn('You are connecting to the dashcam server. Ensure the server at the configured API base is reachable.');
        }
      });

      let isResolved = false;

      this.socket.on('connect', () => {
        console.log('VideoDialog: Socket connected, ID:', this.socket.id);
        if (!isResolved) {
          isResolved = true;
          this.loadDevice()
            .then(() => {
              // Resolve immediately after device load, don't wait for streams
              resolve();
            })
            .catch(err => {
              console.error('VideoDialog: loadDevice failed:', err);
              reject(err);
            });
        }
      });

      this.socket.on('connect_error', err => {
        console.warn('VideoDialog: Socket connection attempt failed:', err);
        // Do not reject immediately on connect_error if we are retrying
      });

      this.socket.on('disconnect', reason => {
        console.warn('VideoDialog: Socket disconnected:', reason);
      });
    });
  }

  private async loadDevice(): Promise<void> {
    return new Promise((resolve, reject) => {
      console.log('VideoDialog: Requesting router capabilities...');
      this.socket.emit(
        'getRouterRtpCapabilities',
        async (rtpCapabilities: any) => {
          console.log(
            'VideoDialog: Received router capabilities:',
            rtpCapabilities
          );
          if (!rtpCapabilities || rtpCapabilities.error) {
            reject(
              new Error(
                rtpCapabilities?.error || 'Failed to get RTP capabilities'
              )
            );
            return;
          }

          try {
            this.device = new Device();
            await this.device.load({ routerRtpCapabilities: rtpCapabilities });
            console.log('VideoDialog: Mediasoup device loaded');
            resolve();
          } catch (err) {
            console.error('VideoDialog: Failed to load Mediasoup device:', err);
            reject(err);
          }
        }
      );
    });
  }

  private _streamStartRequested = false;

  /** Prefer HTTPS dashcam domain over raw IP so stream and API use the same origin (CORS/proxy). */
  private preferHttpsDashcamUrl(url: string): string {
    const domain =
      String((environment as { hlsServer?: string }).hlsServer || '').trim() ||
      'https://fs-dashcam.fleetsaathi.com';
    if (!url || url.startsWith('https://')) return url || domain;
    if (url.startsWith('http://') && (/:9302(\/|$)/.test(url) || /\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/.test(url)))
      return domain;
    return url;
  }

  private getActiveChannels(): number[] {
    if (this.channelMode === 'both') return [1, 2];
    if (this.channelMode === 'road') return [1];
    return [2]; // cabin
  }

  async setChannelMode(mode: 'cabin' | 'road' | 'both') {
    if (this.isDestroyed) return;
    if (this.channelMode === mode) return;

    const prev = new Set(this.getActiveChannels());
    this.channelMode = mode;
    const next = new Set(this.getActiveChannels());

    const toStart: number[] = [];
    const toStop: number[] = [];
    for (const ch of [1, 2]) {
      if (!prev.has(ch) && next.has(ch)) toStart.push(ch);
      if (prev.has(ch) && !next.has(ch)) toStop.push(ch);
    }

    // Start newly enabled channels on server and load HLS
    if (toStart.length) {
      try {
        await firstValueFrom(this.jtService.startVideo(this.deviceId, Array.from(next)));
      } catch (e) {
        // ignore start errors
      }
      await new Promise((r) => setTimeout(r, 1500));
      const ordered = toStart.includes(2) ? [2, ...(toStart.filter(x => x !== 2))] : toStart;
      for (const ch of ordered) {
        if (ch === 1) this.isLoadingCh1 = true;
        if (ch === 2) this.isLoadingCh2 = true;
        try {
          await this.waitForStreamReady(50, 1000, ch);
          await new Promise((r) => setTimeout(r, 500));
          await this.loadStream(ch);
          const video = ch === 1 ? this.videoRefCh1.nativeElement : this.videoRefCh2.nativeElement;
          this.safePlay(video);
        } catch (e) {
          if (ch === 1) { this.isErrorCh1 = true; this.isLoadingCh1 = false; }
          else { this.isErrorCh2 = true; this.isLoadingCh2 = false; }
        }
      }
    }

    // Stop disabled channels on server and clear HLS
    if (toStop.length) {
      try {
        await firstValueFrom(this.jtService.stopVideo(this.deviceId, toStop));
      } catch (e) {
        // ignore stop errors
      }
      for (const ch of toStop) {
        this.clearChannelHls(ch);
      }
    }
  }

  private async closeChannelConsumers(channel: number) {
    const video = channel === 1 ? this.videoRefCh1.nativeElement : this.videoRefCh2.nativeElement;
    for (const kind of ['video', 'audio'] as const) {
      const key = `${channel}_${kind}`;
      const c = this.consumers.get(key);
      if (c) {
        try { c.close(); } catch (e) {}
        this.consumers.delete(key);
      }
    }
    try { video.pause(); } catch (e) {}
    // @ts-ignore
    video.srcObject = null;
    if (channel === 1) { this.isLoadingCh1 = false; this.isErrorCh1 = false; }
    if (channel === 2) { this.isLoadingCh2 = false; this.isErrorCh2 = false; }
  }

  /** Clear HLS and video element for a channel (used when switching channel mode). */
  private clearChannelHls(channel: number): void {
    const video = channel === 1 ? this.videoRefCh1.nativeElement : this.videoRefCh2.nativeElement;
    const hlsInstance = channel === 1 ? this.hlsInstanceCh1 : this.hlsInstanceCh2;
    if (hlsInstance) {
      try { hlsInstance.destroy(); } catch (e) {}
      if (channel === 1) this.hlsInstanceCh1 = null; else this.hlsInstanceCh2 = null;
    }
    video.pause();
    video.removeAttribute('src');
    video.load();
    if (channel === 1) { this.isLoadingCh1 = false; this.isErrorCh1 = false; }
    else { this.isLoadingCh2 = false; this.isErrorCh2 = false; }
  }

  private async loadWebRtcStream(channel: number) {
    console.log(`VideoDialog: Loading WebRTC stream for channel ${channel}`);
    if (channel === 1) this.isLoadingCh1 = true;
    else this.isLoadingCh2 = true;

    try {
      // 1. Start both channels on server once (so both producers exist before we consume)
      const simulate = !!(this.data && (this.data.simulate === true || this.data.simulate === 'true'));
      if (!this._streamStartRequested) {
        this._streamStartRequested = true;
        try {
          const channelsToStart = this.getActiveChannels();
          await firstValueFrom(this.jtService.startVideo(this.deviceId, channelsToStart));
        } catch (e) {
          console.warn(
            `VideoDialog: Failed to trigger stream start (might already be running):`,
            e
          );
        }
        const delayMs = simulate ? 2500 : 5000;
        await new Promise((r) => setTimeout(r, delayMs));
      }

      // 2. Create Consumer Transport if not exists
      if (!this.consumerTransport) {
        await this.createConsumerTransport();
      }

      // 3. Consume (retry once if producer not ready yet)
      try {
        await this.consumeStream(channel);
      } catch (err: any) {
        const msg = err?.message || '';
        if (msg.includes('producer') && msg.includes('found') && !this.isDestroyed) {
          console.warn(`VideoDialog: Producer not ready for ch${channel}, retrying in 2s...`);
          await new Promise((r) => setTimeout(r, 2000));
          await this.consumeStream(channel);
        } else {
          throw err;
        }
      }

      // Do NOT set isLoading to false here. Wait for actual video playback events.
      // if (channel === 1) this.isLoadingCh1 = false;
      // else this.isLoadingCh2 = false;
    } catch (err) {
      console.error(
        `VideoDialog: Failed to load WebRTC stream ch${channel}:`,
        err
      );
      if (channel === 1) {
        this.isErrorCh1 = true;
        this.isLoadingCh1 = false;
      } else {
        this.isErrorCh2 = true;
        this.isLoadingCh2 = false;
      }
    }
  }

  private createConsumerTransport(): Promise<void> {
    console.log('VideoDialog: Creating consumer transport...');
    // If transport already exists, reuse it!
    if (this.consumerTransport) {
      console.log('VideoDialog: Reusing existing consumer transport');
      return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
      this.socket.emit(
        'createWebRtcTransport',
        async ({ transportData, error }: any) => {
          if (error) {
            console.error('VideoDialog: createWebRtcTransport error:', error);
            return reject(new Error(error));
          }
          console.log(
            'VideoDialog: Consumer transport created on server:',
            transportData
          );

          try {
            this.consumerTransport =
              this.device.createRecvTransport(transportData);

            this.consumerTransport.on(
              'connect',
              ({ dtlsParameters }: any, callback: any, errback: any) => {
                console.log('VideoDialog: Consumer transport connecting...');
                this.socket.emit(
                  'connectWebRtcTransport',
                  {
                    transportId: this.consumerTransport.id,
                    dtlsParameters,
                  },
                  (res: any) => {
                    if (res && res.error) {
                      console.error(
                        'VideoDialog: connectWebRtcTransport error:',
                        res.error
                      );
                      errback(new Error(res.error));
                    } else {
                      console.log('VideoDialog: Consumer transport connected');
                      callback();
                    }
                  }
                );
              }
            );

            this.consumerTransport.on('connectionstatechange', (state: any) => {
              console.log('VideoDialog: Transport state:', state);
            });

            resolve();
          } catch (err) {
            console.error(
              'VideoDialog: Failed to create local consumer transport:',
              err
            );
            reject(err);
          }
        }
      );
    });
  }

  private async consumeStream(channel: number): Promise<void> {
    console.log(`VideoDialog: Consuming streams for channel ${channel}...`);

    // 1. Consume Video
    try {
      await this.consumeTrack(channel, 'video');
    } catch (e) {
      console.error(`VideoDialog: Failed to consume video ch${channel}:`, e);
      throw e;
    }

    // 2. Consume Audio (Best Effort)
    try {
      await this.consumeTrack(channel, 'audio');
    } catch (e) {
      console.warn(
        `VideoDialog: Failed to consume audio ch${channel} (might not be available):`,
        e
      );
    }
  }

  private consumeTrack(
    channel: number,
    kind: 'video' | 'audio'
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      this.socket.emit(
        'consume',
        {
          transportId: this.consumerTransport.id,
          deviceId: this.deviceId,
          channel: channel,
          rtpCapabilities: this.device.rtpCapabilities,
          kind: kind,
        },
        async ({ consumeData, error }: any) => {
          if (error) {
            return reject(new Error(error));
          }

          try {
            const consumer = await this.consumerTransport.consume(consumeData);
            console.log(
              `VideoDialog: Created ${kind} consumer for ch${channel}, id: ${consumer.id}`
            );
            this.consumers.set(`${channel}_${kind}`, consumer);

            // Resume on server
            this.socket.emit(
              'resumeConsumer',
              { consumerId: consumer.id },
              () => {
                console.log(
                  `VideoDialog: ${kind} consumer resumed for ch${channel}`
                );

                const video =
                  channel === 1
                    ? this.videoRefCh1.nativeElement
                    : this.videoRefCh2.nativeElement;
                const track = consumer.track;

                if (kind === 'video') {
                  const stream = new MediaStream([track]);
                  video.srcObject = stream;
                  video.muted = true; // Required for autoplay when data arrives; user can unmute via button
                  video.setAttribute('muted', '');
                  this.ngZone.run(() => { this.audioMuted = true; });

                  const INITIAL_WAITING_TIMEOUT_MS = 50000; // first start can take long
                  const STALL_RECOVER_TIMEOUT_MS = 8000; // after it played once, recover fast if stalled
                  let waitingTimeoutId: ReturnType<typeof setTimeout> | null = null;
                  const clearWaitingTimeout = () => {
                    if (waitingTimeoutId) {
                      clearTimeout(waitingTimeoutId);
                      waitingTimeoutId = null;
                    }
                  };

                  // Reset loading state on actual playback (skip if dialog already closed)
                  video.onplaying = () => {
                    if (this.isDestroyed) return;
                    clearWaitingTimeout();
                    this.hasPlayed[channel] = true;
                    this.ngZone.run(() => {
                      if (this.isDestroyed) return;
                      console.log(
                        `VideoDialog: Channel ${channel} started playing (WebRTC)`
                      );
                      if (channel === 1) this.isLoadingCh1 = false;
                      else this.isLoadingCh2 = false;
                    });
                  };

                  video.onwaiting = () => {
                    console.log(
                      `VideoDialog: Channel ${channel} waiting for data...`
                    );
                    if (waitingTimeoutId) return;
                    const hasPlayed = !!this.hasPlayed[channel];
                    const WAITING_TIMEOUT_MS = hasPlayed ? STALL_RECOVER_TIMEOUT_MS : INITIAL_WAITING_TIMEOUT_MS;
                    waitingTimeoutId = setTimeout(() => {
                      waitingTimeoutId = null;
                      if (this.isDestroyed) return;
                      // If it has played before and now stalled, recover quickly (throttled).
                      if (hasPlayed) {
                        const now = Date.now();
                        const last = this.lastStallRecoverAt[channel] || 0;
                        if (now - last >= 15000) {
                          this.lastStallRecoverAt[channel] = now;
                          console.warn(`VideoDialog: Ch${channel} stalled — retrying consume`);
                          this.retryConsumeVideo(channel);
                        }
                        return;
                      }

                      // Initial "no video signal" startup behavior: retry consume once.
                      const retried = channel === 1 ? this._noVideoRetriedCh1 : this._noVideoRetriedCh2;
                      if (!retried) {
                        if (channel === 1) this._noVideoRetriedCh1 = true;
                        else this._noVideoRetriedCh2 = true;
                        console.log(`VideoDialog: Ch${channel} no video signal yet (timeout) — retrying consume once...`);
                        this.retryConsumeVideo(channel);
                        return;
                      }

                      this.ngZone.run(() => {
                        if (channel === 1 && this.isLoadingCh1) {
                          this.isLoadingCh1 = false;
                          console.log(`VideoDialog: Ch1 no video signal (timeout after retry)`);
                        } else if (channel === 2 && this.isLoadingCh2) {
                          this.isLoadingCh2 = false;
                          console.log(`VideoDialog: Ch2 no video signal (timeout after retry)`);
                        }
                      });
                    }, WAITING_TIMEOUT_MS);
                  };
                  video.onstalled = () => {
                    console.log(
                      `VideoDialog: Channel ${channel} playback stalled.`
                    );
                    const now = Date.now();
                    const last = this.lastStallRecoverAt[channel] || 0;
                    if (now - last >= 15000) {
                      this.lastStallRecoverAt[channel] = now;
                      this.retryConsumeVideo(channel);
                    }
                  };

                  video.onresize = () => {
                    if (this.isDestroyed) return;
                    this.ngZone.run(() => {
                      if (this.isDestroyed) return;
                      if (video.videoWidth > 0 && video.videoHeight > 0) {
                        console.log(
                          `VideoDialog: Channel ${channel} resolution: ${video.videoWidth}x${video.videoHeight}`
                        );
                        if (channel === 1) this.isLoadingCh1 = false;
                        else this.isLoadingCh2 = false;
                      }
                    });
                  };

                  const clearLoadingAndPlay = () => {
                    if (this.isDestroyed) return;
                    clearWaitingTimeout();
                    this.ngZone.run(() => {
                      if (this.isDestroyed) return;
                      if (channel === 1) this.isLoadingCh1 = false;
                      else this.isLoadingCh2 = false;
                    });
                    if (!this.isDestroyed && video.paused) this.safePlay(video);
                  };
                  video.onloadeddata = clearLoadingAndPlay;
                  video.oncanplay = clearLoadingAndPlay;

                  // Play (ignore AbortError if dialog was closed)
                  video
                    .play()
                    .then(() => {
                      if (!this.isDestroyed) this.playing = true;
                    })
                    .catch(e => {
                      if (this.isDestroyed) return;
                      const aborted = e?.name === 'AbortError' || (e?.message && (e.message.includes('interrupted') || e.message.includes('removed from the document')));
                      if (aborted) return; // Don't log or retry when user closed dialog
                      console.warn(
                        `VideoDialog: Play error ch${channel}, trying muted:`,
                        e
                      );
                      video.muted = true;
                      video.setAttribute('muted', '');
                      this.ngZone.run(() => { this.audioMuted = true; });
                      this.safePlay(video);
                    });

                  video.onloadedmetadata = () => {
                    if (!this.isDestroyed && video.paused) this.safePlay(video);
                  };
                } else {
                  // Audio Handling
                  if (video.srcObject) {
                    (video.srcObject as MediaStream).addTrack(track);
                    console.log(
                      `VideoDialog: Added audio track to channel ${channel}`
                    );
                  } else {
                    video.srcObject = new MediaStream([track]);
                  }
                }
                resolve();
              }
            );
          } catch (err) {
            reject(err);
          }
        }
      );
    });
  }

  /** Retry consuming video for a channel after "no video signal" timeout (e.g. server recovered). */
  private async retryConsumeVideo(channel: number): Promise<void> {
    if (this.isDestroyed || !this.consumerTransport) return;
    const key = `${channel}_video`;
    const oldConsumer = this.consumers.get(key);
    if (oldConsumer) {
      try {
        oldConsumer.close();
      } catch (_) {}
      this.consumers.delete(key);
    }
    const video = channel === 1 ? this.videoRefCh1.nativeElement : this.videoRefCh2.nativeElement;
    if (video && video.srcObject) {
      (video.srcObject as MediaStream).getTracks().forEach(t => t.stop());
      video.srcObject = null;
    }
    this.ngZone.run(() => {
      if (channel === 1) this.isLoadingCh1 = true;
      else this.isLoadingCh2 = true;
    });
    try {
      await new Promise((r) => setTimeout(r, 2000));
      if (this.isDestroyed) return;
      await this.consumeTrack(channel, 'video');
    } catch (e) {
      console.warn(`VideoDialog: Retry consume video ch${channel} failed:`, e);
      this.ngZone.run(() => {
        if (channel === 1) this.isLoadingCh1 = false;
        else this.isLoadingCh2 = false;
      });
    }
  }

  goFullScreen() {
    // Fullscreen the container (both videos)
    const container = document.querySelector('.dual-video-container');
    if (container) {
      if ((container as any).requestFullscreen) {
        (container as any).requestFullscreen();
      } else if ((container as any).webkitRequestFullscreen) {
        (container as any).webkitRequestFullscreen();
      }
    }
  }

  async startTalk() {
    // kept for compatibility; prefer startAudio/stopAudio which force server endpoints
    return this.startAudio();
  }

  async stopTalk() {
    return this.stopAudio();
  }

  /**
   * GPSTrackTech PTT: notify iframe + request **local** microphone so the browser prompts and we
   * can show level (proves capture). Sending audio **to the vehicle** is done by the vendor player
   * over their WebSocket — we cannot observe that from the parent; use level bar + DevTools Network.
   */
  async onVendorPttPress(): Promise<void> {
    if (!this.useVendorDemoUi || this.isDestroyed) return;
    this.dashcam?.sendVendorPttBridge(true);
    this.dashcam?.focusVendorIframe();
    this.talking = true;
    this.vendorPttMicError = null;
    await this.ensureVendorPttLocalMic();
  }

  onVendorPttRelease(): void {
    if (!this.useVendorDemoUi || this.isDestroyed) return;
    this.dashcam?.sendVendorPttBridge(false);
    this.talking = false;
    this.stopVendorPttLocalMic();
  }

  /**
   * Opens the browser microphone for this origin (FleetSaathi) so you see the permission prompt
   * and can verify input level. This stream is not sent to GPSTrackTech by our code; their iframe
   * must use its own mic path for vehicle uplink unless they document a bridge.
   */
  private async ensureVendorPttLocalMic(): Promise<void> {
    if (this.isDestroyed || !this.talking) return;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      this.vendorPttMicError =
        'Microphone API not available (use HTTPS or localhost, and a modern browser).';
      return;
    }
    if (this.vendorPttMicStream?.getAudioTracks().some((t) => t.readyState === 'live')) {
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          channelCount: 1,
        },
        video: false,
      });
      if (this.isDestroyed || !this.talking) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      this.vendorPttMicStream = stream;
      this.startVendorPttMicLevelMonitor(stream);
      const tracks = stream.getAudioTracks();
      console.log(
        '[Vendor PTT] Local getUserMedia OK — tracks:',
        tracks.map((t) => ({ label: t.label, enabled: t.enabled, muted: t.muted, readyState: t.readyState }))
      );
    } catch (e: unknown) {
      const name = e && typeof e === 'object' && 'name' in e ? String((e as { name?: string }).name) : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        this.vendorPttMicError =
          'Microphone blocked or denied. Click the lock icon in the address bar and allow microphone for this site.';
      } else if (name === 'NotFoundError') {
        this.vendorPttMicError = 'No microphone found. Connect a mic and try again.';
      } else {
        const msg =
          e && typeof e === 'object' && 'message' in e && typeof (e as { message?: unknown }).message === 'string'
            ? String((e as { message: string }).message)
            : '';
        this.vendorPttMicError = msg || 'Could not open microphone.';
      }
      console.warn('[Vendor PTT] getUserMedia failed', e);
    }
  }

  private startVendorPttMicLevelMonitor(stream: MediaStream): void {
    this.stopVendorPttMicLevelMonitorOnly();
    try {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      const ctx = new Ctor();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      this._vendorPttAudioCtx = ctx;
      this._vendorPttAnalyser = analyser;
      const data = new Uint8Array(analyser.frequencyBinCount);

      const armLevelPolling = () => {
        this._vendorPttLevelInterval = setInterval(() => {
          if (this.isDestroyed || !this.talking || !this._vendorPttAnalyser) return;
          this._vendorPttAnalyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) sum += data[i];
          const pct = Math.min(100, Math.round((sum / data.length / 255) * 100 * 2.5));
          this.ngZone.run(() => {
            this.vendorPttMicLevelPercent = pct;
          });
        }, 120);
      };

      // AudioContext often starts suspended after async getUserMedia; resume() needs to run for levels.
      if (ctx.state === 'suspended') {
        void ctx.resume().then(() => armLevelPolling()).catch(() => armLevelPolling());
      } else {
        armLevelPolling();
      }
    } catch (e) {
      console.warn('[Vendor PTT] Level monitor failed', e);
    }
  }

  private stopVendorPttMicLevelMonitorOnly(): void {
    if (this._vendorPttLevelInterval != null) {
      clearInterval(this._vendorPttLevelInterval);
      this._vendorPttLevelInterval = null;
    }
    if (this._vendorPttAudioCtx && this._vendorPttAudioCtx.state !== 'closed') {
      try {
        void this._vendorPttAudioCtx.close();
      } catch {
        /* ignore */
      }
    }
    this._vendorPttAudioCtx = null;
    this._vendorPttAnalyser = null;
    this.vendorPttMicLevelPercent = 0;
  }

  private stopVendorPttLocalMic(): void {
    this.stopVendorPttMicLevelMonitorOnly();
    if (this.vendorPttMicStream) {
      this.vendorPttMicStream.getTracks().forEach((t) => t.stop());
      this.vendorPttMicStream = null;
    }
    this.vendorPttMicError = null;
  }

  async onIntercomPress() {
    if (!this.talking) {
      await this.startIntercom();
    }
  }

  async onIntercomRelease() {
    if (this.talking) {
      await this.stopIntercom();
    }
  }

  async startIntercom() {
    const deviceId = this.deviceId;
    console.log(
      'Intercom: Starting audio capture and transmission for id:',
      deviceId
    );

    try {
      // 1. Start intercom stream on device
      await firstValueFrom(this.jtService.startTalk(deviceId));
      this._intercomStarted = true;
      console.log('Intercom: Device intercom stream started');

      // 2. Wait a moment for device to connect to TCP media server
      // The device needs time to establish the media connection after receiving 0x9101
      await new Promise(resolve => setTimeout(resolve, 2000)); // 2 second delay
      console.log('Intercom: Waiting period complete, starting microphone');

      // 3. Request microphone access and capture as G.711 A-law (device expects this; Opus is not supported)
      try {
        this.mediaStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            sampleRate: 8000,
            echoCancellation: true,
            noiseSuppression: true,
          },
        });

        const sampleRate = 8000;
        try {
          this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate });
        } catch {
          this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        }
        const ctx = this.audioContext;
        if (ctx.state === 'suspended') await ctx.resume();
        const inputRate = ctx.sampleRate;
        this.intercomResampleStep = inputRate / sampleRate; // e.g. 48000/8000 = 6
        this.intercomAlawBuffer = [];

        this.intercomSourceNode = ctx.createMediaStreamSource(this.mediaStream);
        const bufferSize = 2048;
        this.intercomScriptProcessor = ctx.createScriptProcessor(bufferSize, 1, 1);
        this.intercomScriptProcessor.onaudioprocess = (e: AudioProcessingEvent) => {
          if (this.isDestroyed || !this.talking) return;
          const input = e.inputBuffer.getChannelData(0);
          for (let i = 0; i < input.length; i += this.intercomResampleStep) {
            const s = Math.max(-1, Math.min(1, input[i]));
            const linear = Math.floor(s * 32767);
            this.intercomAlawBuffer.push(this.linearToAlaw(linear));
          }
          this.flushIntercomAlaw(deviceId);
        };
        this.intercomSourceNode.connect(this.intercomScriptProcessor);
        this.intercomScriptProcessor.connect(ctx.destination);

        this.ngZone.run(() => { this.talking = true; });
        console.log('Intercom: Microphone started (G.711 A-law 8kHz for device)');
      } catch (micError) {
        console.error('Intercom: Failed to access microphone:', micError);
        // Still mark as talking even if mic fails (device side is active)
        this.ngZone.run(() => { this.talking = true; });
        alert(
          'Microphone access denied. Please allow microphone access for intercom to work.'
        );
      }
    } catch (err) {
      console.error('Intercom: Failed to start intercom:', err);
      this.ngZone.run(() => { this.talking = false; });
    }
  }

  async stopIntercom() {
    const deviceId = this.deviceId;
    console.log(
      'Intercom: Stopping audio capture and transmission for id:',
      deviceId
    );

    if (this.intercomScriptProcessor) {
      this.intercomScriptProcessor.disconnect();
      this.intercomScriptProcessor = null;
    }
    if (this.intercomSourceNode) {
      this.intercomSourceNode.disconnect();
      this.intercomSourceNode = null;
    }
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close();
    }
    this.audioContext = null;
    this.intercomAlawBuffer = [];

    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
      this.mediaRecorder = null;
    }

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop());
      this.mediaStream = null;
    }

    this.ngZone.run(() => { this.talking = false; });

    // Stop intercom on device
    try {
      await firstValueFrom(this.jtService.stopTalk(deviceId));
      console.log('Intercom: Device intercom stopped successfully');
    } catch (err) {
      console.error('Intercom: Failed to stop device intercom:', err);
    }
  }

  /** G.711 A-law encode one 16-bit linear sample. Device expects G.711A (alaw). */
  private linearToAlaw(linear: number): number {
    const ALAW_MAX = 0x7fff;
    const ALAW_BIAS = 0x84;
    let sign = ((~linear) >> 8) & 0x80;
    if (sign) linear = -linear;
    if (linear > ALAW_MAX) linear = ALAW_MAX;
    linear += ALAW_BIAS;
    let exponent = 7;
    for (let expMask = 0x4000; (linear & expMask) === 0 && exponent > 0; exponent--, expMask >>= 1) {}
    const mantissa = (linear >> (exponent + 3)) & 0x0f;
    const alawByte = (sign | (exponent << 4) | mantissa) ^ 0x55;
    return alawByte & 0xff;
  }

  /** Send accumulated alaw bytes in 160-byte (20ms) frames. */
  private flushIntercomAlaw(deviceId: string): void {
    const frameSize = 160;
    while (this.intercomAlawBuffer.length >= frameSize && !this.isDestroyed && this.talking) {
      const frame = this.intercomAlawBuffer.splice(0, frameSize);
      const buf = new Uint8Array(frame);
      this.sendG711ToDevice(buf.buffer, deviceId);
    }
  }

  private async sendG711ToDevice(
    arrayBuffer: ArrayBuffer,
    deviceId: string,
    retryCount = 0
  ): Promise<void> {
    if (this.isDestroyed || !this.talking || arrayBuffer.byteLength === 0) return;
    try {
      const apiBase = this.socketUrl;
      const response = await fetch(`${apiBase}/audio/${deviceId}/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/octet-stream',
          'Content-Length': arrayBuffer.byteLength.toString(),
        },
        body: arrayBuffer,
      });
      if (!response.ok) {
        const errorText = await response.text();
        let errorData: any;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { error: errorText };
        }
        if (
          (response.status === 503 || response.status === 404) &&
          retryCount < 3 &&
          !this.isDestroyed &&
          this.talking
        ) {
          await new Promise((r) => setTimeout(r, 500 * (retryCount + 1)));
          if (!this.isDestroyed && this.talking) {
            return this.sendG711ToDevice(arrayBuffer, deviceId, retryCount + 1);
          }
          return;
        }
        if (!this.isDestroyed && (retryCount >= 3 || (response.status !== 503 && response.status !== 404))) {
          console.warn('Intercom: Failed to send audio', response.status, errorData?.error || errorData?.message);
        }
      }
    } catch (err) {
      if (retryCount < 3 && !this.isDestroyed && this.talking) {
        await new Promise((r) => setTimeout(r, 500 * (retryCount + 1)));
        if (!this.isDestroyed && this.talking) {
          return this.sendG711ToDevice(arrayBuffer, deviceId, retryCount + 1);
        }
        return;
      }
      if (!this.isDestroyed) console.error('Intercom: Error sending audio', err);
    }
  }

  private async sendAudioToDevice(
    audioBlob: Blob,
    deviceId: string,
    retryCount = 0
  ): Promise<void> {
    // Legacy: blob (e.g. Opus) — device expects G.711 A-law; use startIntercom G.711 path instead
    if (this.isDestroyed || !this.talking) return;
    try {
      const arrayBuffer = await audioBlob.arrayBuffer();
      if (arrayBuffer.byteLength === 0) return;
      const apiBase = this.socketUrl;
      const response = await fetch(`${apiBase}/audio/${deviceId}/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/octet-stream',
          'Content-Length': arrayBuffer.byteLength.toString(),
        },
        body: arrayBuffer,
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { error: errorText };
        }

        // If connection is establishing (503) or not active (404), retry a few times
        // But only if component is still active and talking
        if (
          (response.status === 503 || response.status === 404) &&
          retryCount < 3 &&
          !this.isDestroyed &&
          this.talking
        ) {
          // Silent retry - only log first attempt
          if (retryCount === 0) {
            console.log(`Intercom: Media connection not ready, retrying...`);
          }
          await new Promise(resolve =>
            setTimeout(resolve, 500 * (retryCount + 1))
          ); // Exponential backoff
          // Check again before retrying
          if (!this.isDestroyed && this.talking) {
            return this.sendAudioToDevice(audioBlob, deviceId, retryCount + 1);
          }
          return; // Component destroyed or stopped talking
        }

        // Only log warning if not retrying and component is still active
        if (
          (retryCount >= 3 ||
            (response.status !== 503 && response.status !== 404)) &&
          !this.isDestroyed
        ) {
          console.warn(
            `Intercom: Failed to send audio chunk: ${response.status}`,
            errorData.error || errorData.message
          );
        }
      }
      // Silent for successful sends
    } catch (err) {
      // Retry on network errors too, but only if component is still active
      if (retryCount < 3 && !this.isDestroyed && this.talking) {
        // Silent retry
        await new Promise(resolve =>
          setTimeout(resolve, 500 * (retryCount + 1))
        );
        if (!this.isDestroyed && this.talking) {
          return this.sendAudioToDevice(audioBlob, deviceId, retryCount + 1);
        }
        return;
      }
      // Only log if component is still active
      if (!this.isDestroyed) {
        console.error('Intercom: Error sending audio:', err);
      }
    }
  }

  // Keep these for backward compatibility if needed
  async startAudio() {
    return this.startIntercom();
  }

  async stopAudio() {
    return this.stopIntercom();
  }

  // Error handling is now done per-channel in loadStream method
}
