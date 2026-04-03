# JT1078 Platform – Vendor Compliance

This document validates server and client implementation against the vendor requirements.

## 1. JT/1078 RTP standard

**Requirement:** Platform follows JT/T 1078 RTP standard.

**Server (`src/app/modules/gps/server.js`):**
- **Packet format:** Uses JT/T 1078-2016 §5.5.3 Table 19: magic `0x30316364`, RTP version (byte 4), SIM/BCD device ID (bytes 8–13), logical channel (byte 14), data type (byte 15 high nibble), packet serial (bytes 6–7), timestamp (bytes 16–23), data body length (bytes 28–29), payload at offset 30.
- **Data types:** 0 = I-frame, 1 = P-frame, 2 = B-frame, 3 = audio frame, 4 = transparent; only 0/1/2 (video) and 3 (audio) are processed.
- **Packet serial:** Global per device for loss calculation (0x9105 style).
- **Jitter buffer:** Reorders RTP payloads and assembles complete NAL frames before feeding FFmpeg.

**Client:** Does not parse JT1078 RTP; it consumes HLS (and optionally WebRTC) output from the server. Compliance is on the server side.

---

## 2. Hybrid HLS + WebRTC

**Requirement:** Platform uses a hybrid of HLS and WebRTC.

**Server:**
- **HLS:** Per-channel HLS streamer (`startHlsStreamer`) produces `stream_ch1.m3u8` / `stream_ch2.m3u8` and MPEG-TS segments. Served at `/streams/:deviceId/stream_chN.m3u8` with CORS. Configurable via `JT1078_HLS_TIME` (segment duration, default 2s for low latency) and `JT1078_HLS_FPS`.
- **WebRTC:** Mediasoup-based; `startWebRtcStreamer` sends H.264 + Opus over RTP to the browser. Used when the client uses the WebRTC path (e.g. video dialog with Socket.IO).
- **Best practice (dashcam):** Short HLS segments (1–2s), `independent_segments`, `delete_segments` for live; WebRTC for lowest latency when supported.

**Client (`src/app/shared/components/video-dialog`, `jt1078.service`):**
- **Primary:** HLS via `getStreamUrl()` → `stream_ch1.m3u8` / `stream_ch2.m3u8`, loaded with HLS.js (or native HLS on Safari).
- **Optional:** WebRTC path via Socket.IO + Mediasoup for real-time consumption when needed.
- **API:** `startVideo()` / `stopVideo()` call server `/video/:id/start` and `/video/:id/stop`; stream URLs point at HLS playlists.

---

## 3. Video encoding: H.264

**Requirement:** Video encoding is H.264.

**Server:**
- **Input:** Raw H.264 from JT1078 payload (NAL units). Demuxer: `-f h264` for pipe input.
- **HLS:** `-c:v copy` (no re-encode); `-bsf:v dump_extra` to inject SPS/PPS into keyframes for segment independence.
- **WebRTC:** `-c:v copy` for RTP output (H.264 passthrough).

**Client:** HLS.js / browser decodes H.264 from the segments; WebRTC receives H.264 in RTP. No transcoding on the client.

---

## 4. Audio encoding: G.711A

**Requirement:** Audio encoding is G.711A (JT/T 1078-2016 Table 12, codec 6 = G.711A / alaw).

**Server:**
- **JT1078 audio:** dataType 3 packets treated as G.711A (alaw). FFmpeg audio input: `-f alaw -ar 8000 -ac 1`. Silence filler uses 0xD5 (G.711A silence). Optional frame alignment via `JT1078_AUDIO_FRAME_SIZE` (e.g. 160 for 20 ms).
- **HLS output:** G.711A is transcoded to AAC (64 kbps, 48 kHz mono) for HLS compatibility; input to the muxer is always G.711A from the device.
- **WebRTC output:** G.711A transcoded to Opus for RTP.

**Client:** Plays AAC (HLS) or Opus (WebRTC) decoded by the browser. Intercom sends G.711 A-law to the server (device expects alaw).

---

## 5. UDP for video streams

**Requirement:** UDP protocol for video streams.

**Server:**
- **UDP:** `videoServer` (dgram) listens on `MEDIA_UDP_PORT` (1078). All received UDP packets are passed to `processJt1078Packet(..., 'UDP', ...)`. This is the primary/vendor-preferred path for JT1078 media.
- **TCP:** `tcpMediaServer` also listens on port 1078 for JT1078 over TCP (many devices use TCP for reliability). Packets are processed with `processJt1078Packet(..., 'TCP', ...)`. Same parsing and pipeline; only transport differs.
- **0x9101 response:** Platform sends the media server IP and **UDP** port 1078 in the 0x9101 start-AV response so that devices that support UDP will send video over UDP. Devices that only use TCP will connect to the same port over TCP.

**Client:** Does not send JT1078 RTP; it only uses HTTP (HLS) and WebRTC. UDP usage is between device and server.

---

## Summary

| Requirement           | Server | Client |
|-----------------------|--------|--------|
| JT/1078 RTP standard  | Yes (Table 19, payload 30, data types, serial) | N/A (consumes HLS/WebRTC) |
| HLS + WebRTC hybrid   | Yes (HLS + Mediasoup WebRTC) | Yes (HLS primary, WebRTC optional) |
| Video H.264            | Yes (copy, dump_extra) | Yes (decodes H.264) |
| Audio G.711A          | Yes (alaw input; AAC/Opus out for playback) | Yes (intercom alaw; plays AAC/Opus) |
| UDP for video streams | Yes (UDP 1078 primary; TCP 1078 also supported) | N/A |

---

## Environment (server)

- `JT1078_HLS_TIME` – HLS segment duration in seconds (default 2).
- `JT1078_HLS_FPS` – Frame rate for HLS/WebRTC (default 10).
- `JT1078_AUDIO_FRAME_SIZE` – G.711 frame size in bytes (0 = off; 160 = 20 ms at 8 kHz).
- `JT1078_AUDIO_RX_GAIN` – Playback gain (default 2).
- `JT1078_AUDIO_SILENCE_ENABLED` – Inject silence when no device audio (default on).
