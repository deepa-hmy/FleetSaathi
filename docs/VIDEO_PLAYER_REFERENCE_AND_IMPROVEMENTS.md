# Video Player: Reference Site (y.gpstracktech.com) & Our Implementation

You reported that **https://y.gpstracktech.com/#/track** has video loading flawlessly, with sound and many options. This doc explains how to inspect that site and how our implementation compares, plus concrete improvements we can make.

---

## 1. How to Inspect the Reference Site

The track page is a client-side app (hash routing `#/track`), so the exact implementation loads via JavaScript. To see how they achieve “flawless video + sound + many options”:

### In Chrome/Edge DevTools

1. **Open the page**  
   Go to https://y.gpstracktech.com/#/track and wait for the video UI to load.

2. **Network tab**  
   - Filter by **Media** or **XHR** / **Fetch**.  
   - Look for:
     - **Stream URL**: e.g. `*.m3u8` (HLS), `*.flv`, or WebSocket/WebRTC endpoints.  
     - **Protocol**: HLS vs WebRTC vs FLV-over-HTTP, etc.  
   - Check response headers and URLs (auth, tokens, base URL).

3. **Elements tab**  
   - Inspect the **video** element:  
     - Is it a plain `<video>` or a custom player (e.g. Video.js, flv.js, hls.js)?  
     - Does it have `muted`, `controls`, `autoplay`, `playsinline`?  
   - Inspect **controls**: buttons, dropdowns, volume slider, fullscreen, snapshot, channel switch, etc.

4. **Console**  
   - Look for script names (e.g. `hls.js`, `flv.js`, `video.js`) and any errors.  
   - Check for `MediaSource`, `WebRTC`, or `HLS` in stack traces or logs.

5. **Application / Storage**  
   - Check if they use a token or API key in `localStorage`/`sessionStorage` or cookies for stream access.

From that you can infer:
- **Stream protocol** (HLS, WebRTC, FLV, etc.).
- **Player library** (if any).
- **Why sound works** (e.g. no mute, or unmute after user gesture).
- **Which “many options” they expose** (fullscreen, snapshot, quality, channels, etc.).

---

## 2. Our Current Implementation (FleetSaathi)

| Aspect | What we do |
|--------|------------|
| **Protocol** | **WebRTC (mediasoup)** first; **HLS fallback** if WebRTC not available. |
| **Channels** | Dual channel: **Road (Ch1)** and **Cabin (Ch2)** with mode: Cabin only, Road only, or Both. |
| **Sound** | Videos start **muted** (browser autoplay policy). User can **unmute** via “Sound off — tap to turn on” / “Sound on — tap to mute”. `toggleMute()` sets `video.muted` and `video.volume = 1`. |
| **Options** | Channel mode (Cabin/Road/Both), Mute/Unmute, Intercom (hold to talk), Close. Native `<video controls>` for play/pause/seek/volume. |
| **Backend** | JT1078 server (Socket.IO + mediasoup for WebRTC; HLS via `/streams/:deviceId/stream.m3u8`). |

Why we start muted: browsers block autoplay with sound until the user has interacted with the page. We unmute only after the user clicks “Turn sound on”.

---

## 3. Improvements So Video “Loads Flawless with Sound and Many Options”

### A. Sound

- **Keep** starting muted for autoplay, but make **unmute more visible**:
  - e.g. Short hint: “Tap ‘Sound on’ to hear audio” when `audioMuted === true` and video is playing.
- **Optional:** After the first user gesture in the dialog (e.g. first click on any button), try **one automatic unmute** so sound can start without a second click (if your product goal is “sound on by default after interaction”).

### B. More options (like the reference site)

Add only what your backend supports; otherwise add UI placeholders and hook them later.

- **Fullscreen**  
  - Button that toggles the video container (or a single video) to fullscreen via [Fullscreen API](https://developer.mozilla.org/en-US/docs/Web/API/Fullscreen_API).
- **Snapshot / Capture**  
  - “Capture” or “Screenshot” button: draw the current video frame to a canvas, then `canvas.toBlob()` and download or show in a small preview.
- **Quality / resolution**  
  - Only if your server exposes multiple HLS levels or different WebRTC encodings; then add a dropdown to switch (e.g. “Auto”, “720p”, “360p”).
- **Picture-in-picture (PiP)**  
  - Use [Picture-in-Picture API](https://developer.mozilla.org/en-US/docs/Web/API/Picture-in-Picture_API) for the active video so the user can keep watching while using other tabs.
- **Layout presets**  
  - e.g. “Road large / Cabin small”, “Side by side”, “Cabin only”, “Road only” (we already have channel mode; this would be layout/size).
- **Stream status**  
  - e.g. “Live”, “Reconnecting…”, “No signal”, bitrate (if available from HLS or WebRTC stats).

### C. “Loads flawlessly”

- **WebRTC:** We already have retries and stall recovery (`retryConsumeVideo`, `onwaiting` timeout). Keep an eye on server-side JT1078/mediasoup and network; ensure SPS/PPS and strategy are correct per `JT1078_VIDEO_STRATEGIES.md`.
- **HLS fallback:** We use hls.js with error recovery. Ensure the HLS stream URL is correct and the server actually produces playable segments (and audio if you want sound on HLS).
- **Audio on HLS:** If the reference site uses HLS with audio, confirm our JT1078/HLS pipeline includes audio in the m3u8 (e.g. AAC). If our HLS is video-only, sound will only work on WebRTC until the server adds audio to HLS.

---

## 4. Quick Checklist vs Reference Site

When you inspect https://y.gpstracktech.com/#/track, fill in:

| Item | Reference (y.gpstracktech.com) | FleetSaathi (current) |
|------|--------------------------------|------------------------|
| Stream protocol (HLS / WebRTC / FLV / other) | ? (from Network tab) | WebRTC first, HLS fallback |
| Player (native &lt;video&gt; / hls.js / flv.js / other) | ? (from Elements/Sources) | Native + hls.js for HLS |
| Sound by default or after one click? | ? | After click (muted for autoplay) |
| Fullscreen button? | ? | No (can add) |
| Snapshot / screenshot? | ? | No (can add) |
| Quality selector? | ? | No (add if server supports) |
| Other options (list) | ? | Channel mode, Mute, Intercom, Close |

Use this to align our “many options” with theirs and prioritize the improvements above.

---

## 5. Files to Change for These Improvements

- **Video dialog UI:**  
  `src/app/shared/components/video-dialog/video-dialog.component.html`  
  Add buttons: Fullscreen, Snapshot, (optional) PiP, and a short “Tap to turn sound on” hint when muted.
- **Video dialog logic:**  
  `src/app/shared/components/video-dialog/video-dialog.component.ts`  
  Implement fullscreen, snapshot (canvas + download), optional PiP and quality switch.
- **Backend (if needed):**  
  JT1078/server code that serves HLS or WebRTC: ensure audio is included if you want sound on both paths; expose multiple qualities only if you add a quality selector.

If you paste what you see in the reference site (stream URL pattern, player library, and which buttons they have), we can mirror those options in our implementation step by step.
