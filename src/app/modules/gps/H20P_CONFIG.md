# H20P Device SMS Configuration (Recommended)

Use these SMS commands to configure the H20P for stable **TCP** video + audio with the FleetSaathi protocol server.

**Server behaviour:** By default the server uses **TCP only** for JT1078 media (it sends UDP port 0 in the 0x9101 command so the device uses TCP, and does not bind the UDP port). This gives in-order, reliable delivery and helps prevent stuck video. To allow UDP again set `JT1078_PREFER_TCP=0` before starting the server.

---

## Recommended settings (send via SMS)

Use **sub-stream** (lower bitrate = less packet loss). Server requests **streamType=1** (sub) by default.

### 1a. Sub-stream: 360P (recommended when vehicle is in motion — less stalling)

Lower resolution and bitrate reduce stalling on weak or mobile links.

- **Both channels (CH1 + CH2):**
  ```text
  VIDEORSL_SUB,0,360,15,1,1
  ```
- **Or per channel:**
  ```text
  VIDEORSL_SUB,1,360,15,1,1
  VIDEORSL_SUB,2,360,15,1,1
  ```

**Parameters:** A=channel (0=both, 1=CH1, 2=CH2), B=**360** (640×360), C=15 FPS, D=**1** Mbps, E=1 (H.264).

**Server (align for 360p):** Set env before starting so HLS output matches 360p and uses lower bitrate:
  ```bash
  JT1078_HLS_SCALE_HEIGHT=360 JT1078_HLS_VIDEO_BITRATE=500k JT1078_HLS_VIDEO_MAXRATE=1000k JT1078_HLS_VIDEO_BUFSIZE=300k node server.js
  ```
  Or with pm2: add to ecosystem or env: `JT1078_HLS_SCALE_HEIGHT=360`, `JT1078_HLS_VIDEO_BITRATE=500k`, `JT1078_HLS_VIDEO_MAXRATE=1000k`, `JT1078_HLS_VIDEO_BUFSIZE=300k`.

  With 360p the server uses **2s segments** by default (when `JT1078_HLS_TIME` is not set) so the player can load ~5–6 seconds in a few requests and play while the next set loads. The app keeps a **10s buffer target** (up to 60s when network allows) for smoother playback in motion.

### 1b. Sub-stream: 480P, 15 FPS, 2 Mbps, H.264 (both channels)

- **Both channels (CH1 + CH2):**
  ```text
  VIDEORSL_SUB,0,480,15,2,1
  ```
- **Or per channel:**
  ```text
  VIDEORSL_SUB,1,480,15,2,1
  VIDEORSL_SUB,2,480,15,2,1
  ```

**Parameters (A,B,C,D,E):**
- A: Channel — `0` = CH1+CH2, `1` = CH1, `2` = CH2  
- B: Resolution — `360` = 640×360 (best for motion), `480` = 720×480, `720` = 1280×720, `1080` = 1920×1080  
- C: Frame rate — `15` (1–25)  
- D: Bitrate (Mbps) — `1` for 360P, `2` for 480P; avoid 8 Mbps on weak links  
- E: Codec — `1` = H.264, `2` = H.265  

### 2. Enable video audio (for intercom / HLS audio)

- **Both channels:**
  ```text
  RECORDAUDIO,0,ON
  ```
- **Or per channel:**
  ```text
  RECORDAUDIO,1,ON
  RECORDAUDIO,2,ON
  ```

### 3. Optional: main stream

Use **VIDEORSL** (main stream). Server requests main by calling `/video/:deviceId/start` with `streamType: 0`.

- **360p main (less stalling when vehicle is in motion):**
  ```text
  VIDEORSL,0,360,15,1,1
  ```
  Or per channel: `VIDEORSL,1,360,15,1,1` and `VIDEORSL,2,360,15,1,1`. Use the same server env as sub-stream 360p: `JT1078_HLS_SCALE_HEIGHT=360`, `JT1078_HLS_VIDEO_BITRATE=500k`, etc.

- **480p main (higher quality):**
  ```text
  VIDEORSL,0,480,15,2.5,1
  ```

---

## Summary — copy-paste SMS

**360p sub (less stalling when vehicle is in motion):**
```text
VIDEORSL_SUB,0,360,15,1,1
RECORDAUDIO,0,ON
```

**360p main** (if app uses `streamType: 0`):
```text
VIDEORSL,0,360,15,1,1
RECORDAUDIO,0,ON
```

**480p (default):**
```text
VIDEORSL_SUB,0,480,15,2,1
RECORDAUDIO,0,ON
```

Or for separate channel commands (360p):
```text
VIDEORSL_SUB,1,360,15,1,1
VIDEORSL_SUB,2,360,15,1,1
RECORDAUDIO,1,ON
RECORDAUDIO,2,ON
```

---

## If video gets blurry or stops

The server **defaults** to **discard corrupt** (`JT1078_HLS_DISCARD_CORRUPT=1`), so FFmpeg drops bad frames and produces fewer corrupt segments (fewer `fragParsingError` in the player). To disable: `JT1078_HLS_DISCARD_CORRUPT=0 node tcp_multiport_server.js`.


---

## Optional: H20P live GPS via GPSTrackTech REST (no device socket for position)

The GPS server can poll GPSTrackTech `POST /api/monitor/getRealTimeInfo` on a timer and forward positions to the same internal endpoint as JT808 (`GPS_API_BASE_URL` + `/api/socket/gps/position`). JT808 video/control on ports 9300/59828 is unchanged.

**Configure in `server.js` (standalone):**

| Constant | Description |
|----------|-------------|
| `H20P_REST_GPS_POLL_ENABLED` | Set `true` to enable polling |
| `H20P_REST_GPS_DEVICE_IDS_FULL` | Array of **full** FleetSaathi device IDs (e.g. `846062404842`) — used as downstream `x-device-id` |
| `H20P_VENDOR_GPS_API_KEY` / `H20P_VENDOR_GPS_ACCESS_CODE` | GPSTrackTech `key` / access for the monitor API; leave `''` to use `VENDOR_VIDEO_API_KEY` / `VENDOR_VIDEO_ACCESS_CODE` |
| `GPS_API_TOKEN` | Downstream `x-device-token` (or set env `GPS_API_TOKEN` in pm2) |

**ID rules:** The vendor request uses **11-digit** terminal IDs by **dropping the first character** when the full ID has 12+ digits (same as the app). The internal GPS API always receives the **full** device id from `H20P_REST_GPS_DEVICE_IDS_FULL`.

**Optional pm2 env overrides:** `H20P_REST_GPS_POLL_ENABLE=1|0`, `H20P_REST_GPS_POLL_INTERVAL_MS`, `H20P_VENDOR_MONITOR_TIMEOUT_MS`, `GPS_API_TOKEN`.

---

## Reference (from H20P.xlsx)

| Command          | Params   | Description                    |
|------------------|----------|--------------------------------|
| VIDEORSL         | A,B,C,D,E| Main stream (resolution, FPS, bitrate) |
| VIDEORSL_SUB     | A,B,C,D,E| Sub stream                     |
| RECORDAUDIO      | A,B      | Video audio ON/OFF             |
| Resolution codes | 1440/1080/720/576/480/360 | 2560×1440 … 640×360 |
| Codec E          | 1=H.264, 2=H.265 |                    |

**Transport:** The server sends **TCP only** in the 0x9101 command (UDP port = 0), so the device uses TCP for media on port 1078 — reliable, in-order delivery and seamless video. To allow UDP again set env `JT1078_PREFER_TCP=0` and restart the server.
