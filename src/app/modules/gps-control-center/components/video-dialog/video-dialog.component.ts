import { AfterViewInit, Component, ElementRef, Inject, OnDestroy, ViewChild } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { Jt1078Service } from '../../services/jt1078.service';
import { environment } from 'src/environments/environment';


@Component({
  selector: 'app-video-dialog',
  templateUrl: './video-dialog.component.html',
  styleUrls: ['./video-dialog.component.scss']
})
export class VideoDialogComponent implements AfterViewInit, OnDestroy {
  @ViewChild('videoPlayerCh1', { static: true }) videoRefCh1!: ElementRef<HTMLVideoElement>;
  @ViewChild('videoPlayerCh2', { static: true }) videoRefCh2!: ElementRef<HTMLVideoElement>;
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
  private lastFragTimeoutWarning: { [channel: number]: number } = {}; // Throttle fragment timeout warnings
  private lastBufferStallWarning: { [channel: number]: number } = {}; // Throttle buffer stall warnings

  constructor(
    public dialogRef: MatDialogRef<VideoDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private jtService: Jt1078Service
  ) {
    // For now, always use hard-coded device ID since device IDs are not in database yet
    this.deviceId = this.DEFAULT_DEVICE_ID;
    console.log('VideoDialogComponent initialized with deviceId:', this.deviceId, '(hard-coded for now)');
  }

  async ngAfterViewInit() {
    const videoCh1: HTMLVideoElement = this.videoRefCh1.nativeElement;
    const videoCh2: HTMLVideoElement = this.videoRefCh2.nativeElement;
    
    // Load streams independently - start channel 1 as soon as ready, channel 2 when ready
        try {
          this.loadingStream = true;
      
      // Start channel 1 loading immediately (don't wait for channel 2)
      const ch1Promise = this.waitForStreamReady(200, 1000, 1)
        .then(() => {
          console.log('VideoDialog: Channel 1 ready, starting to load...');
          // Small delay to ensure file is fully written
          return new Promise(resolve => setTimeout(resolve, 500))
            .then(() => this.loadStream(1))
            .then(() => {
              // Try to auto-play channel 1
              videoCh1.play().then(() => {
                console.log('VideoDialog: Channel 1 auto-play succeeded');
          this.playing = true;
              }).catch(() => {
                console.log('VideoDialog: Channel 1 auto-play blocked');
              });
            })
            .catch(err => {
              console.error('VideoDialog: Failed to load channel 1:', err);
              this.isErrorCh1 = true;
              this.isLoadingCh1 = false;
            });
        })
        .catch(err => {
          console.warn('VideoDialog: Channel 1 stream not ready:', err);
          this.isErrorCh1 = true;
          this.isLoadingCh1 = false;
        });
      
      // Start channel 2 loading in parallel (will start when ready or after timeout)
      const ch2Promise = Promise.race([
        this.waitForStreamReady(50, 1000, 2), // Reduced retries - try for ~50 seconds max
        new Promise(resolve => setTimeout(resolve, 10000)) // Start loading after 10 seconds regardless
      ])
        .then(() => {
          console.log('VideoDialog: Channel 2 ready or timeout reached, starting to load...');
          // Small delay to ensure file is fully written
          return new Promise(resolve => setTimeout(resolve, 500))
            .then(() => this.loadStream(2))
            .then(() => {
              // Try to auto-play channel 2
              videoCh2.play().then(() => {
                console.log('VideoDialog: Channel 2 auto-play succeeded');
              }).catch(() => {
                console.log('VideoDialog: Channel 2 auto-play blocked');
              });
            })
            .catch(err => {
              console.error('VideoDialog: Failed to load channel 2:', err);
              this.isErrorCh2 = true;
              this.isLoadingCh2 = false;
            });
        })
        .catch(err => {
          console.warn('VideoDialog: Channel 2 stream readiness check failed:', err);
          // Try to load anyway - file might exist but segments not ready yet
          console.log('VideoDialog: Attempting to load channel 2 stream anyway (file might exist)');
          return this.loadStream(2).catch(loadErr => {
            console.error('VideoDialog: Failed to load channel 2:', loadErr);
            this.isErrorCh2 = true;
            this.isLoadingCh2 = false;
          });
        });
      
      // Wait for both to complete (but they load independently)
      await Promise.allSettled([ch1Promise, ch2Promise]);
      
        } catch (e) {
      console.error('Error while loading streams', e);
      this.isErrorCh1 = true;
      this.isErrorCh2 = true;
        } finally {
          this.loadingStream = false;
        }
      }

  async waitForStreamReady(maxRetries = 200, initialDelay = 1000, channel: number = 1): Promise<void> {
    const deviceId = this.deviceId;
    let retryDelay = initialDelay;
    const maxDelay = 10000; // Maximum 10 seconds between retries
    let attemptCount = 0;
    
    while (attemptCount < maxRetries && !this.isDestroyed) {
      attemptCount++;
      
      // Check if component is destroyed before making request
      if (this.isDestroyed) {
        throw new Error('Component destroyed');
      }
      
      try {
        const result = await firstValueFrom(this.jtService.checkStreamReady(deviceId, channel));
        
        // Check again after async operation
        if (this.isDestroyed) {
          throw new Error('Component destroyed');
        }
        
        // Log detailed response for channel 2 to debug
        if (channel === 2 && attemptCount % 10 === 0) {
          console.log(`VideoDialog: Channel 2 readiness check:`, result);
        }
        
        if (result.ready) {
          console.log(`VideoDialog: Channel ${channel} stream ready after ${attemptCount} attempts`);
          return;
        }
        
        // Exponential backoff: increase delay with each retry, but cap at maxDelay
        retryDelay = Math.min(maxDelay, initialDelay * Math.pow(1.5, attemptCount - 1));
        if (attemptCount % 10 === 0) { // Log every 10th attempt to reduce spam
          const status = result.exists ? `exists but not ready (size: ${result.size || 0}, hasExtM3U: ${result.hasExtM3U}, hasSegments: ${result.hasSegments})` : 'does not exist';
          console.log(`VideoDialog: Channel ${channel} not ready yet (${status}), waiting... (attempt ${attemptCount}/${maxRetries})`);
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
        
        // If it's a 404 or the stream doesn't exist, we might need to wait longer
        // or the channel might not be available
        if (attemptCount < maxRetries && !this.isDestroyed) {
          retryDelay = Math.min(maxDelay, initialDelay * Math.pow(1.5, attemptCount - 1));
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
      console.warn(`VideoDialog: Channel ${channel} stream not ready after ${attemptCount} attempts - may not be available`);
      throw new Error(`Channel ${channel} stream not ready after ${attemptCount} attempts`);
    } else {
      throw new Error('Component destroyed');
    }
  }

  async loadStream(channel: number = 1) {
    const video = channel === 1 ? this.videoRefCh1.nativeElement : this.videoRefCh2.nativeElement;
    const deviceId = this.deviceId;
    let url = this.jtService.getStreamUrl(deviceId, channel);
    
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
    } else if (url && !url.startsWith('http://') && !url.startsWith('https://')) {
      // Make it absolute if it's not already
      url = window.location.origin + (url.startsWith('/') ? url : '/' + url);
    }

    console.log('VideoDialog: Loading stream with URL:', url);
    console.log('VideoDialog: Resolved full URL:', url);
    console.log('VideoDialog: Device ID:', deviceId);
    console.log('VideoDialog: Data object:', this.data);

    if (!url) {
      console.error(`VideoDialog: No stream URL available for channel ${channel}!`);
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
            console.log(`VideoDialog: Channel ${channel} stream loaded successfully (native HLS)`);
            if (channel === 1) {
              this.isLoadingCh1 = false;
            } else {
              this.isLoadingCh2 = false;
            }
          };
          video.onerror = (e) => {
            console.error(`VideoDialog: Channel ${channel} video element error`, e);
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
      const hlsInstance = channel === 1 ? this.hlsInstanceCh1 : this.hlsInstanceCh2;
      if (hlsInstance) { 
        try { hlsInstance.destroy(); } catch(e) {} 
      }
      
      const newHlsInstance = new HlsLib({
        xhrSetup: (xhr: XMLHttpRequest, url: string) => {
          // Ensure CORS is handled for HLS segments
          xhr.withCredentials = false;
        },
        // Low latency configuration for live streaming
        lowLatencyMode: true,
        maxBufferLength: 10,        // Maximum buffer length in seconds
        maxMaxBufferLength: 20,      // Maximum max buffer length
        maxBufferSize: 60 * 1000 * 1000,  // 60MB max buffer size
        maxBufferHole: 0.5,          // Max buffer hole tolerance
        highBufferWatchdogPeriod: 2, // Check buffer every 2 seconds
        nudgeOffset: 0.1,            // Nudge offset for live streams
        nudgeMaxRetry: 3,            // Max retries for nudging
       // maxFragLoadingTimeMs: 10000,  // Max time to load a fragment (increased for slow networks)
        fragLoadingTimeOut: 10000,    // Fragment loading timeout (increased for slow networks)
        manifestLoadingTimeOut: 5000, // Manifest loading timeout (increased)
        levelLoadingTimeOut: 5000,   // Level loading timeout (increased)
        // Live sync configuration
        liveSyncDurationCount: 3,    // Number of segments to keep in sync
        liveMaxLatencyDurationCount: Infinity, // Max latency segments
        liveDurationInfinity: true,  // Use infinite duration for live
        // Enable live playlist refresh
        enableWorker: false,         // Disable worker for better compatibility
        startLevel: -1               // Auto-select best level
      });
      newHlsInstance.on(HlsLib.Events.MANIFEST_PARSED, () => {
        console.log(`VideoDialog: Channel ${channel} HLS manifest parsed successfully`);
        if (channel === 1) {
          this.isLoadingCh1 = false;
          this.hlsInstanceCh1 = newHlsInstance;
        } else {
          this.isLoadingCh2 = false;
          this.hlsInstanceCh2 = newHlsInstance;
        }
        // Wait a bit for segments to be available, then try to play
        setTimeout(() => {
          if (!this.isDestroyed && video.readyState >= 2) { // HAVE_CURRENT_DATA
            video.play().then(() => {
              console.log(`VideoDialog: Channel ${channel} video started playing`);
              this.playing = true;
            }).catch((err) => {
              console.warn(`VideoDialog: Channel ${channel} autoplay blocked or failed:`, err);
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
          video.play().then(() => {
            console.log(`VideoDialog: Channel ${channel} video started playing (onloadeddata)`);
            this.playing = true;
          }).catch((err) => {
            console.warn(`VideoDialog: Channel ${channel} play failed (onloadeddata):`, err);
          });
        }
      };
      
      // Also listen for when video can start playing
      video.oncanplay = () => {
        console.log(`VideoDialog: Channel ${channel} video can play`);
        if (!this.isDestroyed && video.paused && !this.playing) {
          video.play().then(() => {
            console.log(`VideoDialog: Channel ${channel} video started playing (oncanplay)`);
            this.playing = true;
          }).catch((err) => {
            console.warn(`VideoDialog: Channel ${channel} play failed (oncanplay):`, err);
          });
        }
      };
      
      // Listen for segment loading
      newHlsInstance.on(HlsLib.Events.FRAG_LOADED, () => {
        // First segment loaded - try to play if not already playing
        if (!this.isDestroyed && video.paused && !this.playing) {
          setTimeout(() => {
            if (!this.isDestroyed && video.paused) {
              video.play().then(() => {
                console.log(`VideoDialog: Channel ${channel} video started playing (after FRAG_LOADED)`);
                this.playing = true;
              }).catch((err) => {
                // Silent - autoplay may be blocked
              });
            }
          }, 100);
        }
      });
      
      newHlsInstance.on(HlsLib.Events.ERROR, (_event: any, data: any) => {
        if (data.fatal) {
          console.error(`VideoDialog: Channel ${channel} HLS fatal error:`, data.type, data.details, data.url);
          
          // For manifest parsing errors, fetch and log the actual content
          if (data.type === HlsLib.ErrorTypes.NETWORK_ERROR && data.details === 'manifestParsingError') {
            console.error(`VideoDialog: Channel ${channel} manifest parsing error - fetching m3u8 content to debug...`);
            fetch(data.url || url)
              .then(response => response.text())
              .then(content => {
                console.error(`VideoDialog: Channel ${channel} m3u8 file content:`, content);
                console.error(`VideoDialog: Channel ${channel} m3u8 file length:`, content.length);
              })
              .catch(err => {
                console.error(`VideoDialog: Channel ${channel} failed to fetch m3u8 content:`, err);
              });
          }
          
          switch (data.type) {
            case HlsLib.ErrorTypes.NETWORK_ERROR:
              // For manifest parsing errors, wait a bit longer before retrying
              if (data.details === 'manifestParsingError') {
                console.log(`VideoDialog: Channel ${channel} manifest parsing error, waiting 2s before retry...`);
                setTimeout(() => {
                  if (!this.isDestroyed && newHlsInstance) {
                    try {
                      newHlsInstance.startLoad();
                    } catch (e) {
                      console.error(`VideoDialog: Channel ${channel} failed to retry:`, e);
                    }
                  }
                }, 2000);
              } else {
                console.log(`VideoDialog: Channel ${channel} network error, retrying...`);
                try {
                  newHlsInstance.startLoad();
                } catch (e) {
                  console.error(`VideoDialog: Channel ${channel} failed to retry:`, e);
                }
              }
              break;
            case HlsLib.ErrorTypes.MEDIA_ERROR:
              console.log(`VideoDialog: Channel ${channel} media error (${data.details}), trying to recover...`);
              try {
                // For bufferAppendError, try a more aggressive recovery
                if (data.details === 'bufferAppendError') {
                  console.log(`VideoDialog: Channel ${channel} buffer append error - attempting recovery...`);
                  // Try standard recovery first
                  try {
                    newHlsInstance.recoverMediaError();
                    // If that doesn't work, reload after a delay
                    setTimeout(() => {
                      if (!this.isDestroyed) {
                        const currentInstance = channel === 1 ? this.hlsInstanceCh1 : this.hlsInstanceCh2;
                        if (currentInstance && currentInstance.media) {
                          // Check if video is still having issues
                          const video = channel === 1 ? this.videoRefCh1.nativeElement : this.videoRefCh2.nativeElement;
                          if (video.error && video.error.code === 3) {
                            console.log(`VideoDialog: Channel ${channel} decode error persists - reloading stream...`);
                            try {
                              currentInstance.destroy();
                            } catch (e) {}
                            // Reload the stream
                            this.loadStream(channel).catch(err => {
                              console.error(`VideoDialog: Channel ${channel} failed to reload after error:`, err);
                            });
                          }
                        }
                      }
                    }, 2000);
                  } catch (e) {
                    console.error(`VideoDialog: Channel ${channel} recovery failed:`, e);
                  }
                } else {
                  // Standard recovery for other media errors
                  newHlsInstance.recoverMediaError();
                }
              } catch (e) {
                console.error(`VideoDialog: Channel ${channel} failed to recover:`, e);
                // Last resort: try to reload the stream
                if (!this.isDestroyed) {
                  setTimeout(() => {
                    this.loadStream(channel).catch(err => {
                      console.error(`VideoDialog: Channel ${channel} reload failed:`, err);
                    });
                  }, 2000);
                }
              }
              break;
            default:
              console.error(`VideoDialog: Channel ${channel} unrecoverable error`);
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
              console.warn(`VideoDialog: Channel ${channel} buffer stalled, attempting recovery...`);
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
              console.warn(`VideoDialog: Channel ${channel} fragment load timeout, attempting recovery...`);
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
            if (Math.random() < 0.1) { // Log 10% of non-fatal errors
              console.warn(`VideoDialog: Channel ${channel} HLS non-fatal error:`, data.details);
            }
          }
        }
      });
      
      // Add video element error handler as fallback
      video.onerror = (e) => {
        console.error(`VideoDialog: Channel ${channel} video element error`, e, video.error);
        // Try to recover using HLS.js
        if (newHlsInstance && !this.isDestroyed) {
          try {
            console.log(`VideoDialog: Channel ${channel} attempting recovery via HLS.js`);
            newHlsInstance.startLoad();
    } catch (err) {
            console.error(`VideoDialog: Channel ${channel} recovery failed:`, err);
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
      
      console.log(`VideoDialog: Loading HLS source for channel ${channel}:`, url);
      
      // Add detailed event logging for channel 2 debugging
      if (channel === 2) {
        newHlsInstance.on(HlsLib.Events.LEVEL_LOADED, (event, data) => {
          console.log(`VideoDialog: Channel 2 level loaded:`, data);
        });
        newHlsInstance.on(HlsLib.Events.FRAG_LOADED, (event, data) => {
          console.log(`VideoDialog: Channel 2 fragment loaded:`, data.frag?.url);
        });
        newHlsInstance.on(HlsLib.Events.FRAG_LOADING, (event, data) => {
          console.log(`VideoDialog: Channel 2 fragment loading:`, data.frag?.url);
        });
        newHlsInstance.on(HlsLib.Events.ERROR, (event, data) => {
          if (data.fatal) {
            console.error(`VideoDialog: Channel 2 fatal error:`, data);
          } else {
            console.warn(`VideoDialog: Channel 2 non-fatal error:`, data.type, data.details);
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
      console.error(`VideoDialog: Error loading channel ${channel} stream:`, err);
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
    
    // Stop intercom on device (fire and forget - don't wait)
    this.jtService.stopTalk(this.deviceId).subscribe({
      next: () => {},
      error: () => {} // Silent fail on destroy
    });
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
    // Toggle mute for both videos
    const videoCh1 = this.videoRefCh1.nativeElement;
    const videoCh2 = this.videoRefCh2.nativeElement;
    const muted = !videoCh1.muted;
    videoCh1.muted = muted;
    videoCh2.muted = muted;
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
    console.log('Intercom: Starting audio capture and transmission for id:', deviceId);
    
    try {
      // 1. Start intercom stream on device
      await firstValueFrom(this.jtService.startTalk(deviceId));
      console.log('Intercom: Device intercom stream started');
      
      // 2. Wait a moment for device to connect to TCP media server
      // The device needs time to establish the media connection after receiving 0x9101
      await new Promise(resolve => setTimeout(resolve, 2000)); // 2 second delay
      console.log('Intercom: Waiting period complete, starting microphone');
      
      // 3. Request microphone access and start recording
      try {
        this.mediaStream = await navigator.mediaDevices.getUserMedia({ 
          audio: {
            channelCount: 1,
            sampleRate: 8000,  // Common for JT1078
            echoCancellation: true,
            noiseSuppression: true
          } 
        });
        
        // Create MediaRecorder to capture audio
        const options = { mimeType: 'audio/webm;codecs=opus' };
        if (MediaRecorder.isTypeSupported('audio/webm')) {
          this.mediaRecorder = new MediaRecorder(this.mediaStream, options);
        } else {
          this.mediaRecorder = new MediaRecorder(this.mediaStream);
        }
        
        this.audioChunks = [];
        
        this.mediaRecorder.ondataavailable = async (event) => {
          // Don't send audio if component is destroyed or not talking
          if (this.isDestroyed || !this.talking || event.data.size === 0) {
            return;
          }
          // Send audio chunk to server
          await this.sendAudioToDevice(event.data, deviceId);
        };
        
        // Start recording with small chunks for low latency
        this.mediaRecorder.start(100); // 100ms chunks
        this.talking = true;
        console.log('Intercom: Microphone recording started');
      } catch (micError) {
        console.error('Intercom: Failed to access microphone:', micError);
        // Still mark as talking even if mic fails (device side is active)
        this.talking = true;
        alert('Microphone access denied. Please allow microphone access for intercom to work.');
      }
    } catch (err) {
      console.error('Intercom: Failed to start intercom:', err);
      this.talking = false;
    }
  }

  async stopIntercom() {
    const deviceId = this.deviceId;
    console.log('Intercom: Stopping audio capture and transmission for id:', deviceId);
    
    // Stop microphone recording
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

  private async sendAudioToDevice(audioBlob: Blob, deviceId: string, retryCount = 0):Promise<void> {
    // Don't send if component is destroyed or not talking
    if (this.isDestroyed || !this.talking) {
      return;
    }
    
    try {
      // Convert blob to array buffer
      const arrayBuffer = await audioBlob.arrayBuffer();
      
      if (arrayBuffer.byteLength === 0) {
        return; // Silent - empty chunks are normal
      }
      
      // Send to server endpoint that will forward to device
      // Using the external API base URL
      const apiBase =
        this.jtService?.getApiBase?.() || (environment as { hlsServer?: string }).hlsServer || '';
      const response = await fetch(`${apiBase}/audio/${deviceId}/send`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/octet-stream',
          'Content-Length': arrayBuffer.byteLength.toString()
        },
        body: arrayBuffer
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
        if ((response.status === 503 || response.status === 404) && retryCount < 3 && !this.isDestroyed && this.talking) {
          // Silent retry - only log first attempt
          if (retryCount === 0) {
            console.log(`Intercom: Media connection not ready, retrying...`);
          }
          await new Promise(resolve => setTimeout(resolve, 500 * (retryCount + 1))); // Exponential backoff
          // Check again before retrying
          if (!this.isDestroyed && this.talking) {
            return this.sendAudioToDevice(audioBlob, deviceId, retryCount + 1);
          }
          return; // Component destroyed or stopped talking
        }
        
        // Only log warning if not retrying and component is still active
        if ((retryCount >= 3 || (response.status !== 503 && response.status !== 404)) && !this.isDestroyed) {
          console.warn(`Intercom: Failed to send audio chunk: ${response.status}`, errorData.error || errorData.message);
        }
      }
      // Silent for successful sends
    } catch (err) {
      // Retry on network errors too, but only if component is still active
      if (retryCount < 3 && !this.isDestroyed && this.talking) {
        // Silent retry
        await new Promise(resolve => setTimeout(resolve, 500 * (retryCount + 1)));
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


