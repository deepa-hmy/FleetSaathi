import {
  AfterViewInit,
  Component,
  ElementRef,
  Inject,
  OnDestroy,
  ViewChild,
  NgZone,
} from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { Jt1078Service } from 'src/app/shared/services/jt1078.service';
import { io, Socket } from 'socket.io-client';
import { Device } from 'mediasoup-client';

@Component({
  selector: 'app-video-dialog',
  templateUrl: './video-dialog.component.html',
  styleUrls: ['./video-dialog.component.scss'],
})
export class VideoDialogComponent implements AfterViewInit, OnDestroy {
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
  private deviceId: string;
  private mediaStream: MediaStream | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private isDestroyed = false; // Track if component is destroyed
  private streamReadyTimeouts: NodeJS.Timeout[] = [];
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

  // Channel mode (default Road ch1 — most devices have it; Cabin ch2 often 503 until device sends dual channel)
  channelMode: 'cabin' | 'road' | 'both' = 'road';
  /** Reflects mute state for the Unmute/Mute button (videos start muted for autoplay). */
  audioMuted = true;

  // WebRTC
  private socket!: Socket;
  private device!: Device;
  private consumerTransport: any;
  private isCreatingTransport = false;
  private consumers: Map<string, any> = new Map();
  private socketUrl: string; // API/Socket base (from service or data)
  private _noVideoRetriedCh1 = false;
  private _noVideoRetriedCh2 = false;
  private hasPlayed: { [channel: number]: boolean } = {};
  private lastStallRecoverAt: { [channel: number]: number } = {}; // throttle retries per channel
  /** Limit retries for 503/manifestLoadError so we don't spin forever when a channel is unavailable */
  private _manifestLoadErrorRetries: { [channel: number]: number } = {};
  /** After this many consecutive /ready failures (e.g. 502, CORS), try loading stream anyway (optimistic load). */
  private readonly OPTIMISTIC_LOAD_AFTER_FAILURES = 15;
  /** Set when startTalk was used this session; only then do we call stopTalk on destroy (avoids 404 if server has no/audio or device disconnected). */
  private _intercomStarted = false;
  /** Shown when the app cannot reach the dashcam server (timeout, CORS, connection refused). */
  serverUnreachableMessage: string | null = null;

  constructor(
    public dialogRef: MatDialogRef<VideoDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private jtService: Jt1078Service,
    private ngZone: NgZone
  ) {
    // Use deviceId from opener (data.id / data.deviceId) so correct device stream is used
    this.deviceId = (this.data?.deviceId ?? this.data?.id ?? this.DEFAULT_DEVICE_ID)?.toString() || this.DEFAULT_DEVICE_ID;
    this.socketUrl = this.data?.apiBase ?? this.jtService.getApiBase?.() ?? 'http://173.212.240.245:9302';
    const sim = !!(this.data?.simulate === true || this.data?.simulate === 'true');
    console.log('VideoDialog: deviceId=', this.deviceId, 'apiBase=', this.socketUrl, '(HLS only, no WebSocket)', sim ? '(simulate=1)' : '');

    // Default channel selection: prefer Road (ch1) so dialog shows video when Ch2 returns 503
    const def = this.data?.defaultChannels;
    if (Array.isArray(def) && def.includes(1) && def.includes(2)) this.channelMode = 'both';
    else if (Array.isArray(def) && def.includes(2)) this.channelMode = 'cabin';
    else this.channelMode = 'road';
  }

  async ngAfterViewInit() {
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

      // Load each active channel via HLS (wait for ready then loadStream)
      if (channels.includes(1)) {
        this.waitForStreamReady(200, 1000, 1)
          .then(() => new Promise((r) => setTimeout(r, 500)))
          .then(() => this.loadStream(1))
          .then(() => this.videoRefCh1.nativeElement.play().catch(() => {}))
          .catch((err) => {
            console.warn('VideoDialog: Channel 1 failed:', err);
            this.isErrorCh1 = true;
            this.isLoadingCh1 = false;
          });
      } else {
        this.isLoadingCh1 = false;
      }
      if (channels.includes(2)) {
        Promise.race([
          this.waitForStreamReady(50, 1000, 2),
          new Promise((r) => setTimeout(r, 10000)),
        ])
          .then(() => new Promise((r) => setTimeout(r, 500)))
          .then(() => this.loadStream(2))
          .then(() => this.videoRefCh2.nativeElement.play().catch(() => {}))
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

  async loadStream(channel = 1, useFallback = false) {
    const video =
      channel === 1
        ? this.videoRefCh1.nativeElement
        : this.videoRefCh2.nativeElement;
    const deviceId = this.deviceId;
    let url = this.jtService.getStreamUrl(deviceId, channel, useFallback);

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
    console.log('VideoDialog: Resolved full URL:', url);
    console.log('VideoDialog: Device ID:', deviceId);
    console.log('VideoDialog: Data object:', this.data);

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

    // Always use HLS.js for better error handling and cross-browser compatibility
    // Even if browser has native HLS support, HLS.js gives us better control
    try {
      const HlsLib = (await import('hls.js')).default;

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
        try {
          hlsInstance.destroy();
        } catch (e) {}
      }

      const newHlsInstance = new HlsLib({
        xhrSetup: (xhr: XMLHttpRequest, url: string) => {
          // Ensure CORS is handled for HLS segments
          xhr.withCredentials = false;
        },
        // Low latency configuration for live streaming
        lowLatencyMode: true,
        maxBufferLength: 10, // Maximum buffer length in seconds
        maxMaxBufferLength: 20, // Maximum max buffer length
        maxBufferSize: 60 * 1000 * 1000, // 60MB max buffer size
        maxBufferHole: 0.5, // Max buffer hole tolerance
        highBufferWatchdogPeriod: 2, // Check buffer every 2 seconds
        nudgeOffset: 0.1, // Nudge offset for live streams
        nudgeMaxRetry: 3, // Max retries for nudging
        fragLoadingTimeOut: 10000, // Fragment loading timeout (increased for slow networks)
        manifestLoadingTimeOut: 5000, // Manifest loading timeout (increased)
        levelLoadingTimeOut: 5000, // Level loading timeout (increased)
        // Live sync: channel 2 (cabin) uses 2 segments so it stays closer to live and updates more frequently
        liveSyncDurationCount: channel === 2 ? 2 : 3,
        liveMaxLatencyDurationCount: Infinity, // Max latency segments
        liveDurationInfinity: true, // Use infinite duration for live
        // Enable live playlist refresh
        enableWorker: false, // Disable worker for better compatibility
        startLevel: -1, // Auto-select best level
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
        // Wait a bit for segments to be available, then try to play
        setTimeout(() => {
          if (!this.isDestroyed && video.readyState >= 2) {
            // HAVE_CURRENT_DATA
            video
              .play()
              .then(() => {
                console.log(
                  `VideoDialog: Channel ${channel} video started playing`
                );
                this.playing = true;
              })
              .catch(err => {
                console.warn(
                  `VideoDialog: Channel ${channel} autoplay blocked or failed:`,
                  err
                );
                // Autoplay may be blocked - user will need to click play button
                // The video element has controls, so user can manually play
              });
          }
        }, 500);
      });

      // Listen for when enough data is loaded to start playing
      video.onloadeddata = () => {
        console.log(`VideoDialog: Channel ${channel} video data loaded`);
        if (!this.isDestroyed && video.paused) {
          video
            .play()
            .then(() => {
              console.log(
                `VideoDialog: Channel ${channel} video started playing (onloadeddata)`
              );
              this.playing = true;
            })
            .catch(err => {
              console.warn(
                `VideoDialog: Channel ${channel} play failed (onloadeddata):`,
                err
              );
            });
        }
      };

      // Also listen for when video can start playing
      video.oncanplay = () => {
        console.log(`VideoDialog: Channel ${channel} video can play`);
        if (!this.isDestroyed && video.paused && !this.playing) {
          video
            .play()
            .then(() => {
              console.log(
                `VideoDialog: Channel ${channel} video started playing (oncanplay)`
              );
              this.playing = true;
            })
            .catch(err => {
              console.warn(
                `VideoDialog: Channel ${channel} play failed (oncanplay):`,
                err
              );
            });
        }
      };

      // Listen for segment loading
      newHlsInstance.on(HlsLib.Events.FRAG_LOADED, () => {
        // First segment loaded - try to play if not already playing
        if (!this.isDestroyed && video.paused && !this.playing) {
          setTimeout(() => {
            if (!this.isDestroyed && video.paused) {
              video
                .play()
                .then(() => {
                  console.log(
                    `VideoDialog: Channel ${channel} video started playing (after FRAG_LOADED)`
                  );
                  this.playing = true;
                })
                .catch(err => {
                  // Silent - autoplay may be blocked
                });
            }
          }, 100);
        }
      });

      newHlsInstance.on(HlsLib.Events.ERROR, (_event: any, data: any) => {
        if (data.fatal) {
          console.error(
            `VideoDialog: Channel ${channel} HLS fatal error:`,
            data.type,
            data.details,
            data.url
          );

          // For manifest parsing errors, fetch and log the actual content
          if (
            data.type === HlsLib.ErrorTypes.NETWORK_ERROR &&
            data.details === 'manifestParsingError'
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
              // 503 / manifest load error: retry once, then show "channel unavailable"
              if (data.details === 'manifestLoadError' || data.details === 'manifestParsingError') {
                const retries = (this._manifestLoadErrorRetries[channel] || 0) + 1;
                this._manifestLoadErrorRetries[channel] = retries;
                if (retries >= 2) {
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
                console.log(
                  `VideoDialog: Channel ${channel} manifest load error (attempt ${retries}/2), retrying in 2s...`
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
                }, 2000);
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
              console.log(
                `VideoDialog: Channel ${channel} media error (${data.details}), trying to recover...`
              );
              try {
                // For bufferAppendError, try a more aggressive recovery
                if (data.details === 'bufferAppendError') {
                  console.log(
                    `VideoDialog: Channel ${channel} buffer append error - attempting recovery...`
                  );
                  // Try standard recovery first
                  try {
                    newHlsInstance.recoverMediaError();
                    // If that doesn't work, reload after a delay
                    setTimeout(() => {
                      if (!this.isDestroyed) {
                        const currentInstance =
                          channel === 1
                            ? this.hlsInstanceCh1
                            : this.hlsInstanceCh2;
                        if (currentInstance && currentInstance.media) {
                          // Check if video is still having issues
                          const video =
                            channel === 1
                              ? this.videoRefCh1.nativeElement
                              : this.videoRefCh2.nativeElement;
                          if (video.error && video.error.code === 3) {
                            console.log(
                              `VideoDialog: Channel ${channel} decode error persists - reloading stream...`
                            );
                            try {
                              currentInstance.destroy();
                            } catch (e) {}
                            // Reload the stream
                            this.loadStream(channel).catch(err => {
                              console.error(
                                `VideoDialog: Channel ${channel} failed to reload after error:`,
                                err
                              );
                            });
                          }
                        }
                      }
                    }, 2000);
                  } catch (e) {
                    console.error(
                      `VideoDialog: Channel ${channel} recovery failed:`,
                      e
                    );
                  }
                } else {
                  // Standard recovery for other media errors
                  newHlsInstance.recoverMediaError();
                }
              } catch (e) {
                console.error(
                  `VideoDialog: Channel ${channel} failed to recover:`,
                  e
                );
                // Last resort: try to reload the stream
                if (!this.isDestroyed) {
                  setTimeout(() => {
                    this.loadStream(channel).catch(err => {
                      console.error(
                        `VideoDialog: Channel ${channel} reload failed:`,
                        err
                      );
                    });
                  }, 2000);
                }
              }
              break;
            default:
              console.error(
                `VideoDialog: Channel ${channel} unrecoverable error`
              );
              if (channel === 1) {
                this.isLoadingCh1 = false;
                this.isErrorCh1 = true;
              } else {
                this.isLoadingCh2 = false;
                this.isErrorCh2 = true;
              }
              break;
          }
        } else {
          // Non-fatal errors - handle buffer stalls for live streaming
          if (data.details === 'bufferStalledError') {
            // Buffer stalled - try to recover by seeking to live edge
            // Throttle warnings to once every 10 seconds per channel
            const now = Date.now();
            const lastWarning = this.lastBufferStallWarning[channel] || 0;
            if (now - lastWarning > 10000) {
              console.warn(
                `VideoDialog: Channel ${channel} buffer stalled, attempting recovery...`
              );
              this.lastBufferStallWarning[channel] = now;
            }
            try {
              // Small delay before retry to avoid rapid retries
              setTimeout(() => {
                if (!this.isDestroyed && newHlsInstance) {
                  newHlsInstance.startLoad();
                }
              }, 500);
            } catch (e) {
              // Silent - recovery attempt
            }
          } else if (data.details === 'fragLoadTimeOut') {
            // Fragment load timeout - common in live streams, try to recover
            // Throttle warnings to once every 10 seconds per channel
            const now = Date.now();
            const lastWarning = this.lastFragTimeoutWarning[channel] || 0;
            if (now - lastWarning > 10000) {
              console.warn(
                `VideoDialog: Channel ${channel} fragment load timeout, attempting recovery...`
              );
              this.lastFragTimeoutWarning[channel] = now;
            }
            try {
              // Small delay before retry to avoid rapid retries
              setTimeout(() => {
                if (!this.isDestroyed && newHlsInstance) {
                  newHlsInstance.startLoad();
                }
              }, 500);
            } catch (e) {
              // Silent - recovery attempt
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

      // Add detailed event logging for channel 2 debugging
      if (channel === 2) {
        newHlsInstance.on(HlsLib.Events.LEVEL_LOADED, (event, data) => {
          console.log(`VideoDialog: Channel 2 level loaded:`, data);
        });
        newHlsInstance.on(HlsLib.Events.FRAG_LOADED, (event, data) => {
          console.log(
            `VideoDialog: Channel 2 fragment loaded:`,
            data.frag?.url
          );
        });
        newHlsInstance.on(HlsLib.Events.FRAG_LOADING, (event, data) => {
          console.log(
            `VideoDialog: Channel 2 fragment loading:`,
            data.frag?.url
          );
        });
        newHlsInstance.on(HlsLib.Events.ERROR, (event, data) => {
          if (data.fatal) {
            console.error(`VideoDialog: Channel 2 fatal error:`, data);
          } else {
            console.warn(
              `VideoDialog: Channel 2 non-fatal error:`,
              data.type,
              data.details
            );
          }
        });
      }

      newHlsInstance.loadSource(url);
      newHlsInstance.attachMedia(video);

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

    // Cleanup HLS instances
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

  togglePlay() {
    // Toggle play for both videos
    const videoCh1 = this.videoRefCh1.nativeElement;
    const videoCh2 = this.videoRefCh2.nativeElement;

    if (videoCh1.paused) {
      videoCh1.play();
      videoCh2.play();
      this.playing = true;
    } else {
      videoCh1.pause();
      videoCh2.pause();
      this.playing = false;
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
          video.play().catch(() => {});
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
                    if (!this.isDestroyed && video.paused) video.play().catch(() => {});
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
                      video
                        .play()
                        .catch(e2 => {
                          if (this.isDestroyed || e2?.name === 'AbortError') return;
                          console.error(
                            `VideoDialog: Retry play error ch${channel}:`,
                            e2
                          );
                        });
                    });

                  video.onloadedmetadata = () => {
                    if (!this.isDestroyed && video.paused) video.play().catch(() => {});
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

        this.talking = true;
        console.log('Intercom: Microphone started (G.711 A-law 8kHz for device)');
      } catch (micError) {
        console.error('Intercom: Failed to access microphone:', micError);
        // Still mark as talking even if mic fails (device side is active)
        this.talking = true;
        alert(
          'Microphone access denied. Please allow microphone access for intercom to work.'
        );
      }
    } catch (err) {
      console.error('Intercom: Failed to start intercom:', err);
      this.talking = false;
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

    this.talking = false;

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
