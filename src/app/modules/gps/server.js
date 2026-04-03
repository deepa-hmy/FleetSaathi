/**
 * Single JT1078 video server for FleetSaathi (HTTP 9302, UDP/TCP 1078).
 * This is the only server file to update. control-center/server.js delegates here.
 *
 * Protocol stack (H20P / JT1078 compliant):
 * - JT808: device auth, location, registration (ports 9300/59828/9301).
 * - JT1078: RTP media (0x9101 start / 0x9102 stop), TCP+UDP on MEDIA_UDP_PORT (1078). Prefer TCP for stability. See H20P_CONFIG.md for device SMS settings.
 * - Video: H.264 (device → server); server passes through or re-encodes for HLS/WebRTC.
 * - Audio: G.711A (alaw) per JT/T 1078-2016 Table 12; server transcodes to AAC (HLS) or Opus (WebRTC).
 * - HLS: hybrid delivery — H.264 + G.711A → FFmpeg → HLS (H.264 + AAC), 1s segments.
 * - WebRTC: hybrid delivery — H.264 + G.711A → FFmpeg → RTP → Mediasoup (Opus audio).
 *
 * HTTPS: This process listens on HTTP (9302). For https://your-domain use a reverse proxy
 * (e.g. Apache/Nginx) to proxy to 9302; set client env (e.g. hlsServer) to the same domain.
 */
const net   = require('net');
const fs    = require('fs');
const path  = require('path');
const dgram = require('dgram');
const { spawn } = require('child_process');
const express = require('express');
const http = require('http');
const https = require('https');

// Prevent ECONNRESET from FFmpeg pipe / TCP disconnect from crashing the process
process.on('uncaughtException', (err) => {
  if (err && (err.code === 'ECONNRESET' || err.code === 'EPIPE') && (err.syscall === 'read' || err.syscall === 'write')) {
    console.warn('[Server] Ignoring pipe/socket error (ECONNRESET/EPIPE):', err.message);
    return;
  }
  throw err;
});

// -------------------- CONFIG --------------------
const HTTP_PORT      = 9302;
// Public IP that devices use for JT1078 media (UDP 1078) and HTTP control (9302)
const PUBLIC_IP      = '173.212.240.245'; // Production IP
// const PUBLIC_IP      = '127.0.0.1'; // Local Dev IP
const MEDIA_UDP_PORT = 1078; // Must match videoServer.bind and 0x9101
// Completed-frame SPS/PPS strategy: 'parse' (use slice refs) | 'first' | 'last' | 'all'. Try different values if video fails.
const JT1078_SPS_PPS_STRATEGY = (process.env.JT1078_SPS_PPS_STRATEGY || 'all').toLowerCase();
// JT/T 1078-2016 Table 12: audio codec 6 = G.711A (alaw). H20P and platform use G.711A for sound.
// Default off: only real device audio; set JT1078_AUDIO_SILENCE_ENABLED=1 to inject silence when device sends none
const JT1078_AUDIO_SILENCE_ENABLED = (process.env.JT1078_AUDIO_SILENCE_ENABLED === '1' || process.env.JT1078_AUDIO_SILENCE_ENABLED === 'true');
const JT1078_AUDIO_SILENCE_GATE = Math.min(1, Math.max(0, parseFloat(process.env.JT1078_AUDIO_SILENCE_GATE || '0.9', 10) || 0.9));
const JT1078_AUDIO_FRAME_SIZE = Math.max(0, parseInt(process.env.JT1078_AUDIO_FRAME_SIZE || '160', 10) || 160);
const JT1078_AUDIO_RX_GAIN = Math.max(0.1, Math.min(10, parseFloat(process.env.JT1078_AUDIO_RX_GAIN || '2', 10) || 2));
const JT1078_INTERCOM_SHORT_LAYOUT = (process.env.JT1078_INTERCOM_SHORT_LAYOUT !== '0' && process.env.JT1078_INTERCOM_SHORT_LAYOUT !== 'false');
// Segment duration in seconds. 1s = stream ready sooner (first segment after ~1s); 2s = fewer segment boundaries. Set JT1078_HLS_TIME=2 for smoother if ready delay is acceptable.
const JT1078_HLS_TIME = Math.max(1, Math.min(10, parseFloat(process.env.JT1078_HLS_TIME || '1', 10) || 1));
const JT1078_HLS_FPS = Math.max(1, Math.min(30, parseInt(process.env.JT1078_HLS_FPS || '10', 10) || 10));
// Default ON: re-encode HLS video (libx264) so every segment starts with a keyframe — avoids black video when device/copy fails. Set JT1078_HLS_RECODE=0 to use -c:v copy (less CPU, can give black video on some devices).
const JT1078_HLS_RECODE = (process.env.JT1078_HLS_RECODE !== '0' && process.env.JT1078_HLS_RECODE !== 'false');
// x264 preset when recode is on: veryfast (default), ultrafast (lowest CPU), fast, medium, etc. Set JT1078_X264_PRESET for pm2.
const JT1078_X264_PRESET = (process.env.JT1078_X264_PRESET || 'veryfast').toLowerCase();
// HLS recode video bitrate. Default 1000k (good for 480p, less stalling); set JT1078_HLS_VIDEO_BITRATE=1200k or 1500k for higher quality.
const JT1078_HLS_VIDEO_BITRATE = (process.env.JT1078_HLS_VIDEO_BITRATE || '1000k').replace(/\s/g, '');
// Per-channel overrides: reduce road (ch1) bitrate to reduce stalling. e.g. JT1078_HLS_VIDEO_BITRATE_CH1=800k JT1078_HLS_VIDEO_BITRATE_CH2=1200k
const JT1078_HLS_VIDEO_BITRATE_CH1 = (process.env.JT1078_HLS_VIDEO_BITRATE_CH1 || '').replace(/\s/g, '') || JT1078_HLS_VIDEO_BITRATE;
const JT1078_HLS_VIDEO_BITRATE_CH2 = (process.env.JT1078_HLS_VIDEO_BITRATE_CH2 || '').replace(/\s/g, '') || JT1078_HLS_VIDEO_BITRATE;
const JT1078_HLS_VIDEO_MAXRATE = (process.env.JT1078_HLS_VIDEO_MAXRATE || '2500k').replace(/\s/g, '');
const JT1078_HLS_VIDEO_BUFSIZE = (process.env.JT1078_HLS_VIDEO_BUFSIZE || '750k').replace(/\s/g, '');
// When set (e.g. 360), HLS recode scales video to this height (width -2 keeps aspect). Use 360 + lower bitrate to reduce stalling when vehicle is in motion.
const JT1078_HLS_SCALE_HEIGHT = (process.env.JT1078_HLS_SCALE_HEIGHT || '').trim();
// Effective HLS segment duration: 2s when 360p and JT1078_HLS_TIME not set (smoother); otherwise JT1078_HLS_TIME. Used for startup log and I-frame interval.
const JT1078_HLS_TIME_EFFECTIVE = (JT1078_HLS_SCALE_HEIGHT && String(JT1078_HLS_SCALE_HEIGHT).replace(/\s/g, '') === '360' && process.env.JT1078_HLS_TIME == null) ? 2 : JT1078_HLS_TIME;
// When 1/true: HLS video-only (like ddeccdc/git working version). No audio in HLS — video loads reliably under packet loss. Sound unchanged for WebRTC.
const JT1078_HLS_VIDEO_ONLY = (process.env.JT1078_HLS_VIDEO_ONLY === '1' || process.env.JT1078_HLS_VIDEO_ONLY === 'true');
// When true (default): use smaller probesize/analyzeduration so first HLS segment can start faster under packet loss.
const JT1078_FAST_PROBE = (process.env.JT1078_FAST_PROBE !== '0' && process.env.JT1078_FAST_PROBE !== 'false');
// When true (default): inject silence to HLS audio pipe when device sends no audio for 200ms — prevents FFmpeg muxer from blocking (fixes "waiting for stream").
const JT1078_HLS_SILENCE_IF_NO_AUDIO = (process.env.JT1078_HLS_SILENCE_IF_NO_AUDIO !== '0' && process.env.JT1078_HLS_SILENCE_IF_NO_AUDIO !== 'false');
// Default ON: add -fflags +discardcorrupt so FFmpeg drops corrupt frames instead of decoding them — reduces blur and bad segments (fragParsingError). Set JT1078_HLS_DISCARD_CORRUPT=0 to disable.
const JT1078_HLS_DISCARD_CORRUPT = (process.env.JT1078_HLS_DISCARD_CORRUPT !== '0' && process.env.JT1078_HLS_DISCARD_CORRUPT !== 'false');
// Periodic I-frame request (0x9102) interval in ms — 3s default. When HLS segment is 1s or 2s, align to segment duration so each segment gets a keyframe (player has something to play).
const JT1078_IFRAME_INTERVAL_MS_RAW = typeof process.env.JT1078_IFRAME_INTERVAL_MS === 'string' ? Math.max(1000, parseInt(process.env.JT1078_IFRAME_INTERVAL_MS, 10) || 3000) : 3000;
const JT1078_IFRAME_INTERVAL_MS = JT1078_HLS_TIME_EFFECTIVE <= 2
  ? Math.min(JT1078_IFRAME_INTERVAL_MS_RAW, Math.round(JT1078_HLS_TIME_EFFECTIVE * 1000))
  : JT1078_IFRAME_INTERVAL_MS_RAW;
// When true (default): send UDP port 0 in 0x9101 so device uses TCP only for media — reliable, in-order, avoids packet loss and stuck video. Set JT1078_PREFER_TCP=0 to allow UDP.
const JT1078_PREFER_TCP = (process.env.JT1078_PREFER_TCP !== '0' && process.env.JT1078_PREFER_TCP !== 'false');
const { Server: SocketIOServer } = require('socket.io');

// -------------------- H.264 NAL HELPERS (inlined; used by JitterBuffer and by --test-jt1078-strategies) --------------------
function rbspFromNal(payload) {
  const isShort = payload[0] === 0 && payload[1] === 0 && payload[2] === 1;
  const isLong = payload.length >= 4 && payload[0] === 0 && payload[1] === 0 && payload[2] === 0 && payload[3] === 1;
  const start = isLong ? 4 : isShort ? 3 : 0;
  const raw = payload.subarray(start);
  const out = [];
  for (let i = 0; i < raw.length; i++) {
    if (i >= 2 && raw[i - 2] === 0 && raw[i - 1] === 0 && raw[i] === 3) continue;
    out.push(raw[i]);
  }
  return Buffer.from(out);
}
function getBit(rbsp, bitIndex) {
  const byte = Math.floor(bitIndex / 8);
  if (byte >= rbsp.length) return 0;
  return (rbsp[byte] >> (7 - (bitIndex % 8))) & 1;
}
function readUE(rbsp, startBit) {
  let bit = startBit;
  let leadingZeros = 0;
  while (getBit(rbsp, bit) === 0 && bit < rbsp.length * 8) { leadingZeros++; bit++; }
  let codeNum = 0;
  for (let i = 0; i < leadingZeros && bit < rbsp.length * 8; i++) { codeNum = (codeNum << 1) | getBit(rbsp, bit); bit++; }
  codeNum = (1 << leadingZeros) - 1 + codeNum;
  return { value: codeNum, bits: bit - startBit };
}
/** H.264: seq_parameter_set_id is the first ue(v) after NAL(8) + profile_idc(8) + constraint(4) + reserved(4) + level_idc(8) = bit 32. */
function getSpsId(nalBuf) {
  const rbsp = rbspFromNal(nalBuf);
  if (rbsp.length < 5) return null;
  const ue = readUE(rbsp, 32);
  return ue.value;
}
function getPpsIds(nalBuf) {
  const rbsp = rbspFromNal(nalBuf);
  if (rbsp.length < 2) return null;
  const ue1 = readUE(rbsp, 8);
  const ue2 = readUE(rbsp, 8 + ue1.bits);
  return { ppsId: ue1.value, spsId: ue2.value };
}
function getSlicePpsId(nalBuf) {
  const rbsp = rbspFromNal(nalBuf);
  if (rbsp.length < 2) return null;
  let bit = 8;
  const ue1 = readUE(rbsp, bit); bit += ue1.bits;
  const ue2 = readUE(rbsp, bit); bit += ue2.bits;
  const ue3 = readUE(rbsp, bit);
  return ue3.value;
}
/** Encode value n as H.264 unsigned exp-Golomb; returns array of bits (0/1). */
function encodeUE(n) {
  if (n < 0) return [];
  let leadingZeros = 0;
  let x = n + 1;
  while (x > 1) { leadingZeros++; x >>= 1; }
  const bits = [];
  for (let i = 0; i < leadingZeros; i++) bits.push(0);
  let val = (n + 1) - (1 << leadingZeros);
  for (let i = leadingZeros - 1; i >= 0; i--) bits.push((val >> i) & 1);
  return bits;
}
/** Copy bits from rbsp into array; numBits can extend past buffer (padded 0). */
function getBitsAsArray(rbsp, startBit, numBits) {
  const arr = [];
  for (let i = 0; i < numBits; i++) arr.push(getBit(rbsp, startBit + i));
  return arr;
}
/** Pack bit array into bytes with H.264 emulation prevention (0x0000 00/01/02/03 -> 0x000003 00/01/02/03). */
function bitsToBytesWithEP(bits) {
  const out = [];
  let byte = 0, bitCount = 0;
  let prevPrev = -1, prev = -1;
  const pushByte = (b) => {
    if (prevPrev === 0 && prev === 0 && b <= 3) { out.push(0x03); prevPrev = prev; prev = 0x03; }
    out.push(b);
    prevPrev = prev;
    prev = b;
  };
  for (let i = 0; i < bits.length; i++) {
    byte = (byte << 1) | (bits[i] & 1);
    bitCount++;
    if (bitCount === 8) {
      pushByte(byte);
      byte = 0;
      bitCount = 0;
    }
  }
  if (bitCount > 0) {
    byte <<= (8 - bitCount);
    pushByte(byte);
  }
  return Buffer.from(out);
}
/**
 * Rewrite PPS NAL so seq_parameter_set_id = newSpsId (fixes device sending PPS refs sps_id=0 but only SPS id=6).
 * Returns new Buffer (with start code) or original if unchanged.
 */
function rewritePpsSpsId(ppsBuf, newSpsId) {
  const rbsp = rbspFromNal(ppsBuf);
  if (rbsp.length < 2) return ppsBuf;
  const ue1 = readUE(rbsp, 8);
  const ue2 = readUE(rbsp, 8 + ue1.bits);
  if (ue2.value === newSpsId) return ppsBuf;
  const totalBits = rbsp.length * 8;
  const restStart = 8 + ue1.bits + ue2.bits;
  if (restStart >= totalBits) return ppsBuf;
  const bits = []
    .concat(getBitsAsArray(rbsp, 0, 8))
    .concat(getBitsAsArray(rbsp, 8, ue1.bits))
    .concat(encodeUE(newSpsId))
    .concat(getBitsAsArray(rbsp, restStart, totalBits - restStart));
  const body = bitsToBytesWithEP(bits);
  const has4ByteStart = ppsBuf.length >= 4 && ppsBuf[0] === 0 && ppsBuf[1] === 0 && ppsBuf[2] === 0 && ppsBuf[3] === 1;
  const startCode = has4ByteStart ? Buffer.from([0, 0, 0, 1]) : Buffer.from([0, 0, 1]);
  return Buffer.concat([startCode, body]);
}
/** When PPS references an SPS not in the frame (e.g. sps_id=0 but only SPS id=6), rewrite PPS to reference the SPS we have. */
function paramNalToSend(nalBuf, nalType, spsById) {
  if (nalType !== 8) return nalBuf;
  const ids = getPpsIds(nalBuf);
  if (!ids || spsById.has(ids.spsId)) return nalBuf;
  const firstSpsId = spsById.keys().next().value;
  if (firstSpsId === undefined) return nalBuf;
  if (!paramNalToSend._loggedRewrite) {
    paramNalToSend._loggedRewrite = true;
    console.log('[JT1078] PPS rewritten: sps_id ' + ids.spsId + ' -> ' + firstSpsId + ' (fixes "sps_id 0 out of range")');
  }
  return rewritePpsSpsId(nalBuf, firstSpsId);
}
function splitAnnexBIntoNals(fullFrame) {
  const nals = [];
  let i = 0;
  while (i < fullFrame.length - 3) {
    const isShort = fullFrame[i] === 0 && fullFrame[i + 1] === 0 && fullFrame[i + 2] === 1;
    const isLong = fullFrame.length - i >= 4 && fullFrame[i] === 0 && fullFrame[i + 1] === 0 && fullFrame[i + 2] === 0 && fullFrame[i + 3] === 1;
    const startLen = isLong ? 4 : isShort ? 3 : 0;
    if (startLen === 0) { i++; continue; }
    const nalType = fullFrame[i + startLen] & 0x1F;
    let next = i + startLen + 1;
    while (next < fullFrame.length - 3) {
      if (fullFrame[next] === 0 && fullFrame[next + 1] === 0 && (fullFrame[next + 2] === 1 || (fullFrame[next + 2] === 0 && fullFrame[next + 3] === 1))) break;
      next++;
    }
    const nalEnd = next < fullFrame.length ? next : fullFrame.length;
    nals.push({ type: nalType, buf: fullFrame.subarray(i, nalEnd) });
    i = nalEnd;
  }
  return nals;
}
function applyCompletedFrameStrategy(fullFrame, strategy) {
  const nals = splitAnnexBIntoNals(fullFrame);
  let firstSliceIdx = -1;
  let firstSPS = null, firstPPS = null, lastSPS = null, lastPPS = null;
  const spsById = new Map();
  const ppsById = new Map();
  for (let k = 0; k < nals.length; k++) {
    const nal = nals[k];
    if (nal.type === 7) {
      firstSPS = firstSPS || nal.buf;
      lastSPS = nal.buf;
      const id = getSpsId(nal.buf);
      if (id != null) spsById.set(id, nal.buf);
    } else if (nal.type === 8) {
      firstPPS = firstPPS || nal.buf;
      lastPPS = nal.buf;
      const ids = getPpsIds(nal.buf);
      if (ids) ppsById.set(ids.ppsId, { buf: nal.buf, spsId: ids.spsId });
    } else if ((nal.type === 5 || nal.type === 1) && firstSliceIdx < 0) firstSliceIdx = k;
  }
  const paramNals = [];
  const sliceNals = firstSliceIdx >= 0 ? nals.slice(firstSliceIdx) : [];
  let slicePpsId = null;
  const parsedIds = { spsIds: [], ppsIds: [] };
  if (firstSliceIdx >= 0) {
    slicePpsId = getSlicePpsId(nals[firstSliceIdx].buf);
    spsById.forEach((_, id) => parsedIds.spsIds.push(id));
    ppsById.forEach((v, ppsId) => parsedIds.ppsIds.push({ ppsId, spsId: v.spsId }));
    if (strategy === 'parse') {
      if (slicePpsId != null && ppsById.has(slicePpsId)) {
        const pps = ppsById.get(slicePpsId);
        const spsBuf = pps.spsId != null && spsById.has(pps.spsId) ? spsById.get(pps.spsId) : null;
        if (spsBuf) paramNals.push(spsBuf);
        paramNals.push(pps.buf);
      } else {
        for (let k = 0; k < firstSliceIdx; k++) {
          if (nals[k].type === 7 || nals[k].type === 8) paramNals.push(nals[k].buf);
        }
      }
    } else if (strategy === 'first') {
      if (firstSPS) paramNals.push(firstSPS);
      if (firstPPS) paramNals.push(firstPPS);
    } else if (strategy === 'last') {
      if (lastSPS) paramNals.push(lastSPS);
      if (lastPPS) paramNals.push(lastPPS);
    } else {
      for (let k = 0; k < firstSliceIdx; k++) {
        if (nals[k].type === 7 || nals[k].type === 8) paramNals.push(nals[k].buf);
      }
    }
  }
  return { paramNals, sliceNals, strategy, slicePpsId, parsedIds, nals };
}
function runJt1078StrategyTest() {
  const SPS_HEX = '0000000167640033ace805005b268800001f400003a98420';
  const SPS_BUF = Buffer.from(SPS_HEX, 'hex');
  const PPS_BUF = Buffer.from([
    0x00, 0x00, 0x00, 0x01, 0x68, 0xc0, 0x00, 0x00
  ]);
  const IDR_MINIMAL = Buffer.from([
    0x00, 0x00, 0x00, 0x01, 0x65, 0x88, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00
  ]);
  const buildFrame = (nalList) => Buffer.concat(nalList.map(n => n));
  console.log('=== JT1078 Completed-frame strategy simulation (from log data) ===\n');
  const spsId = getSpsId(SPS_BUF);
  console.log('1) Real SPS from log (24 bytes):');
  console.log('   getSpsId(SPS) =', spsId);
  const ppsIds = getPpsIds(PPS_BUF);
  console.log('   getPpsIds(PPS) =', ppsIds);
  const slicePpsId = getSlicePpsId(IDR_MINIMAL);
  console.log('   getSlicePpsId(IDR_minimal) =', slicePpsId);
  console.log('');
  const frameA = buildFrame([SPS_BUF, PPS_BUF, IDR_MINIMAL]);
  console.log('2) Frame A: [SPS_24][PPS_8][IDR_minimal] (single param set)');
  for (const strategy of ['parse', 'first', 'last', 'all']) {
    const r = applyCompletedFrameStrategy(frameA, strategy);
    const paramLen = r.paramNals.reduce((a, b) => a + b.length, 0);
    console.log(`   strategy=${strategy}: paramNals=${r.paramNals.length} (${paramLen} bytes), sliceNals=${r.sliceNals.length}, slicePpsId=${r.slicePpsId}`);
  }
  console.log('');
  const frameB = buildFrame([SPS_BUF, PPS_BUF, SPS_BUF, PPS_BUF, IDR_MINIMAL]);
  console.log('3) Frame B: [SPS][PPS][SPS][PPS][IDR] (duplicate param sets)');
  for (const strategy of ['parse', 'first', 'last', 'all']) {
    const r = applyCompletedFrameStrategy(frameB, strategy);
    const paramLen = r.paramNals.reduce((a, b) => a + b.length, 0);
    console.log(`   strategy=${strategy}: paramNals=${r.paramNals.length} (${paramLen} bytes), sliceNals=${r.sliceNals.length}, slicePpsId=${r.slicePpsId}`);
  }
  console.log('');
  const idrLarge = Buffer.alloc(68247 - SPS_BUF.length - PPS_BUF.length, 0);
  idrLarge.writeUInt32BE(0x00000001, 0);
  idrLarge[4] = 0x65;
  idrLarge[5] = 0x88;
  const frameC = buildFrame([SPS_BUF, PPS_BUF, idrLarge]);
  console.log('4) Frame C: [SPS_24][PPS_8][IDR_~68k] (like log "Completing frame" 68247 bytes)');
  for (const strategy of ['parse', 'first', 'last', 'all']) {
    const r = applyCompletedFrameStrategy(frameC, strategy);
    const paramLen = r.paramNals.reduce((a, b) => a + b.length, 0);
    console.log(`   strategy=${strategy}: paramNals=${r.paramNals.length} (${paramLen} bytes), sliceNals=${r.sliceNals.length}, slicePpsId=${r.slicePpsId}`);
  }
  console.log('');
  console.log('5) Finding: Real SPS has seq_parameter_set_id=' + spsId + '; PPS references sps_id=0. IDs match — no PPS rewrite needed.');
  console.log('   (getSpsId must read at bit 32 per H.264; reading at bit 24 wrongly gave 6 and triggered invalid PPS rewrite.)');
}
if (process.argv.includes('--test-jt1078-strategies')) {
  runJt1078StrategyTest();
  process.exit(0);
}

// -------------------- MEDIASOUP SERVICE (INLINED) --------------------
const mediasoup = require('mediasoup');
const mediasoupConfig = {
  worker: {
    rtcMinPort: 40000,
    rtcMaxPort: 49999,
    logLevel: 'warn',
    logTags: ['info', 'ice', 'dtls', 'rtp', 'srtp', 'rtcp'],
  },
  router: {
    mediaCodecs: [
      {
        kind: 'audio',
        mimeType: 'audio/opus',
        clockRate: 48000,
        channels: 2
      },
      {
        kind: 'video',
        mimeType: 'video/H264',
        clockRate: 90000,
        parameters: {
          'packetization-mode': 1,
          'profile-level-id': '42e02a',  // baseline level 4.2 (device stream can exceed level 3.0 MB limits)
          'level-asymmetry-allowed': 1
        }
      }
    ]
  },
  webRtcTransport: {
    listenIps: [
      {
        ip: '0.0.0.0',
        announcedIp: PUBLIC_IP
      }
    ],
    initialAvailableOutgoingBitrate: 1000000,
    minimumAvailableOutgoingBitrate: 600000,
    maxSctpMessageSize: 262144,
    maxIncomingBitrate: 1500000
  },
  plainTransport: {
    listenIp: { ip: '127.0.0.1', announcedIp: null }, // Internal FFmpeg -> Mediasoup
    rtcpMux: true,  // Single port for RTP (FFmpeg -f rtp sends to one URL; avoids RTCP port mismatch)
    comedia: true
  }
};

class MediasoupService {
  constructor() {
    this.worker = null;
    this.router = null;
    this.producers = new Map(); // deviceId_channel -> Producer
    this.consumers = new Map(); // consumerId -> Consumer
    this.transports = new Map(); // transportId -> Transport
  }

  async init() {
    try {
      this.worker = await mediasoup.createWorker(mediasoupConfig.worker);
      
      this.worker.on('died', () => {
        console.error('mediasoup worker died, exiting in 2 seconds... [pid:%d]', this.worker.pid);
        setTimeout(() => process.exit(1), 2000);
      });

      this.router = await this.worker.createRouter({ mediaCodecs: mediasoupConfig.router.mediaCodecs });
      console.log('Mediasoup worker and router initialized');
    } catch (err) {
      console.error('Failed to initialize Mediasoup:', err);
    }
  }

  // Create a PlainTransport and Producer for FFmpeg
  async createFfmpegProducer(deviceId, channel, kind = 'video') {
    const transport = await this.router.createPlainTransport(mediasoupConfig.plainTransport);
    
    let rtpParameters;
    
    if (kind === 'audio') {
      rtpParameters = {
        codecs: [
          {
            mimeType: 'audio/opus',
            clockRate: 48000,
            channels: 2,
            payloadType: 111
          }
        ],
        encodings: [
          {
            ssrc: 22222222 + (Number(channel) || 0)
          }
        ]
      };
    } else {
      rtpParameters = {
        codecs: [
          {
            mimeType: 'video/H264',
            clockRate: 90000,
            payloadType: 96,
            parameters: {
              'packetization-mode': 1,
              'profile-level-id': '42e02a',  // baseline level 4.2 (device stream can exceed level 3.0 MB limits)
              'level-asymmetry-allowed': 1
            }
          }
        ],
        encodings: [
          {
            ssrc: 11111111 + (Number(channel) || 0)
          }
        ]
      };
    }

    const producer = await transport.produce({
      kind,
      rtpParameters
    });

    const key = `${deviceId}_${channel}_${kind}`;
    this.producers.set(key, producer);
    
    producer.on('transportclose', () => {
      this.producers.delete(key);
    });
    
    producer.on('close', () => {
      this.producers.delete(key);
    });

    return {
      transport,
      port: transport.tuple.localPort,
      rtcpPort: transport.rtcpTuple ? transport.rtcpTuple.localPort : null,
      producerId: producer.id,
      ssrc: rtpParameters.encodings[0].ssrc
    };
  }

  // Create a WebRtcTransport for Client to consume
  async createWebRtcTransport() {
    const transport = await this.router.createWebRtcTransport({
      ...mediasoupConfig.webRtcTransport,
      enableUdp: true,
      enableTcp: true,
      preferUdp: true,
    });

    this.transports.set(transport.id, transport);

    return {
      id: transport.id,
      iceParameters: transport.iceParameters,
      iceCandidates: transport.iceCandidates,
      dtlsParameters: transport.dtlsParameters
    };
  }

  async connectWebRtcTransport(transportId, dtlsParameters) {
    const transport = this.transports.get(transportId);
    if (!transport) throw new Error(`Transport with id "${transportId}" not found`);
    await transport.connect({ dtlsParameters });
  }

  async produce(transportId, kind, rtpParameters) {
    const transport = this.transports.get(transportId);
    if (!transport) throw new Error(`Transport with id "${transportId}" not found`);
    const producer = await transport.produce({ kind, rtpParameters });
    return { id: producer.id };
  }

  async consume(transportId, producerId, rtpCapabilities) {
    const transport = this.transports.get(transportId);
    if (!transport) throw new Error(`Transport with id "${transportId}" not found`);

    if (!this.router.canConsume({ producerId, rtpCapabilities })) {
      throw new Error('cannot consume');
    }

    const consumer = await transport.consume({
      producerId,
      rtpCapabilities,
      paused: true // Start paused
    });

    this.consumers.set(consumer.id, consumer);

    consumer.on('transportclose', () => {
      this.consumers.delete(consumer.id);
    });

    consumer.on('producerclose', () => {
      this.consumers.delete(consumer.id);
    });

    return {
      id: consumer.id,
      producerId: producerId,
      kind: consumer.kind,
      rtpParameters: consumer.rtpParameters
    };
  }
  
  async resumeConsumer(consumerId) {
    const consumer = this.consumers.get(consumerId);
    if (!consumer) throw new Error(`Consumer with id "${consumerId}" not found`);
    await consumer.resume();
  }
}

const mediasoupService = new MediasoupService();

// Initialize Mediasoup
mediasoupService.init();

// -------------------- GPS API CONFIG (downstream FleetSaathi) --------------------
const GPS_API_BASE_URL = 'https://fs-gps.fleetsaathi.com';
/** Token for POST /api/socket/gps/position (`x-device-token`). Edit in this file or set env GPS_API_TOKEN in pm2. */
const GPS_API_TOKEN = process.env.GPS_API_TOKEN || 'test';
/** Set `GPS_LOG_DOWNSTREAM_REQUESTS=1` to log every POST to fs-gps (noisy). Otherwise the first outbound request per device is logged once. */
const GPS_LOG_DOWNSTREAM_REQUESTS =
  process.env.GPS_LOG_DOWNSTREAM_REQUESTS === '1' || process.env.GPS_LOG_DOWNSTREAM_REQUESTS === 'true';

// -------------------- H20P: REST poll GPSTrackTech → same internal GPS API (optional; parallel to JT808 socket) --------------------
// Standalone: edit the constants below. GPSTrackTech upstream expects 11-digit terminal IDs — we strip the FIRST character
// when the configured ID has 12+ digits (same rule as the Angular app). Downstream always uses the FULL id in H20P_REST_GPS_DEVICE_IDS_FULL.
//
// Optional pm2 overrides (without editing this file): H20P_REST_GPS_POLL_ENABLE=1|0, H20P_REST_GPS_POLL_INTERVAL_MS, H20P_VENDOR_MONITOR_TIMEOUT_MS

/** Master switch — set `true` to poll GPSTrackTech and forward to GPS_API_BASE_URL. */
const H20P_REST_GPS_POLL_ENABLED = false;

/**
 * Full device IDs for FleetSaathi (downstream `x-device-id` on /api/socket/gps/position).
 * Example: '846062404842' → upstream query uses '46062404842' (first char dropped for 12-digit IMEI).
 */
const H20P_REST_GPS_DEVICE_IDS_FULL = ['846062404842'];

/**
 * GPSTrackTech `key` / access for POST /monitor/getRealTimeInfo only.
 * Leave empty strings to reuse VENDOR_VIDEO_API_KEY / VENDOR_VIDEO_ACCESS_CODE (defined below).
 */
const H20P_VENDOR_GPS_API_KEY = '';
const H20P_VENDOR_GPS_ACCESS_CODE = '';

const H20P_REST_GPS_POLL_INTERVAL_MS = Math.max(
  5000,
  parseInt(process.env.H20P_REST_GPS_POLL_INTERVAL_MS || '10000', 10)
);
const H20P_VENDOR_MONITOR_TIMEOUT_MS = Math.max(
  5000,
  parseInt(process.env.H20P_VENDOR_MONITOR_TIMEOUT_MS || '15000', 10)
);

/** Effective poll flag: env wins if set (pm2), else file `H20P_REST_GPS_POLL_ENABLED`. */
const H20P_REST_GPS_POLL_ENABLE =
  process.env.H20P_REST_GPS_POLL_ENABLE === '1' || process.env.H20P_REST_GPS_POLL_ENABLE === 'true'
    ? true
    : process.env.H20P_REST_GPS_POLL_ENABLE === '0' || process.env.H20P_REST_GPS_POLL_ENABLE === 'false'
      ? false
      : H20P_REST_GPS_POLL_ENABLED;

// -------------------- VENDOR VIDEO API CONFIG (GPSTrackTech) --------------------
const VENDOR_VIDEO_API_BASE = (process.env.VENDOR_VIDEO_API_BASE || 'https://y.gpstracktech.com/api').replace(/\/$/, '');
// Dummy key for local/testing; replace later.
const VENDOR_VIDEO_API_KEY = process.env.VENDOR_VIDEO_API_KEY || 'DUMMY_KEY';
/** Same as API key unless vendor issued a separate token (`VENDOR_VIDEO_ACCESS_CODE`). */
const VENDOR_VIDEO_ACCESS_CODE = process.env.VENDOR_VIDEO_ACCESS_CODE || VENDOR_VIDEO_API_KEY;
const VENDOR_VIDEO_API_VERSION = process.env.VENDOR_VIDEO_API_VERSION || '1.0';
const VENDOR_VIDEO_ACCEPT_LANGUAGE = process.env.VENDOR_VIDEO_ACCEPT_LANGUAGE || 'en';
// Toggle vendor video mode without breaking existing internal JT1078 pipeline.
// When disabled, we return no vendor URLs and the client falls back to /streams/*.
const VENDOR_VIDEO_ENABLE = process.env.VENDOR_VIDEO_ENABLE === '1' || process.env.VENDOR_VIDEO_ENABLE === 'true';
// 'live' for future (true live), 'playback' uses the documented playback resource list APIs for testing.
const VENDOR_VIDEO_STREAM_MODE = (process.env.VENDOR_VIDEO_STREAM_MODE || 'live').toLowerCase();
// For playback queries, how far back to look (minutes).
const VENDOR_VIDEO_PLAYBACK_LOOKBACK_MIN = Math.max(
  5,
  Math.min(24 * 60, parseInt(process.env.VENDOR_VIDEO_PLAYBACK_LOOKBACK_MIN || '120', 10))
);

function formatVendorUtcTimestamp(date) {
  // Vendor expects: yyyy-MM-dd HH:mm:ss in UTC.
  // Example in doc: "2023-10-17 23:50:00"
  const iso = date.toISOString(); // yyyy-MM-ddTHH:mm:ss.sssZ
  return iso.replace('T', ' ').replace(/\.\d{3}Z$/, '');
}

async function vendorFetchJson({ method, path, query, body }) {
  const url = new URL(path, `${VENDOR_VIDEO_API_BASE}/`);
  if (query) {
    Object.entries(query).forEach(([k, v]) => {
      if (v === undefined || v === null) return;
      url.searchParams.set(k, String(v));
    });
  }

  const postData = body !== undefined ? JSON.stringify(body) : undefined;
  const isHttps = url.protocol === 'https:';
  const requestModule = isHttps ? https : http;
  const options = {
    hostname: url.hostname,
    port: url.port || (isHttps ? 443 : 80),
    path: url.pathname + url.search,
    method: method || 'POST',
    headers: {
      key: VENDOR_VIDEO_API_KEY,
      accessCode: VENDOR_VIDEO_ACCESS_CODE,
      'access-code': VENDOR_VIDEO_ACCESS_CODE,
      'X-Access-Code': VENDOR_VIDEO_ACCESS_CODE,
      version: VENDOR_VIDEO_API_VERSION,
      'Accept-Language': VENDOR_VIDEO_ACCEPT_LANGUAGE,
      ...(postData !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(postData !== undefined ? { 'Content-Length': Buffer.byteLength(postData) } : {}),
    },
  };

  return await new Promise((resolve, reject) => {
    const req = requestModule.request(options, (res) => {
      let responseData = '';
      res.on('data', (chunk) => (responseData += chunk));
      res.on('end', () => {
        if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
          try {
            const json = JSON.parse(responseData);
            const c = json && typeof json.code !== 'undefined' ? json.code : undefined;
            if (c !== undefined && c !== 0 && c !== 200 && c !== '0' && c !== '200') {
              reject(new Error(json.msg || json.message || `Vendor API code ${c}`));
              return;
            }
            resolve(json);
          } catch (e) {
            reject(new Error(`Vendor API JSON parse failed (${res.statusCode}): ${responseData.slice(0, 200)}`));
          }
          return;
        }
        // Non-2xx
        reject(new Error(`Vendor API HTTP ${res.statusCode}: ${responseData.slice(0, 200)}`));
      });
    });
    req.on('error', (err) => reject(err));
    if (postData !== undefined) req.write(postData);
    req.end();
  });
}

async function vendorFetchPlaybackPreviewByChannel(deviceId, channelList) {
  // Uses documented endpoints:
  // - /video/devRecordQuery: query playback resource list (recording list window)
  // - /multi/list: query multimedia attachments including previewPath for videos
  // Note: live-stream URL is not documented in the extracted PDF section 4.3; live remains TODO.
  const now = new Date();
  const start = new Date(now.getTime() - VENDOR_VIDEO_PLAYBACK_LOOKBACK_MIN * 60 * 1000);
  const startTime = formatVendorUtcTimestamp(start);
  const endTime = formatVendorUtcTimestamp(now);

  // 1) Playback resource query (we use it as a sanity check that the device has recordings)
  try {
    await vendorFetchJson({
      method: 'POST',
      path: '/video/devRecordQuery',
      body: {
        accessCode: VENDOR_VIDEO_ACCESS_CODE,
        access_code: VENDOR_VIDEO_ACCESS_CODE,
        key: VENDOR_VIDEO_API_KEY,
        startTime,
        endTime,
        queryType: 1,
        queryParam: String(deviceId),
      },
    });
  } catch (e) {
    // Not fatal; we still attempt multi/list to get previewPath.
    console.warn(`[VENDOR_VIDEO] devRecordQuery failed (continuing to multi/list): ${e.message || e}`);
  }

  // 2) Multimedia list to get previewPath (MP4 URLs for videos)
  const multiRes = await vendorFetchJson({
    method: 'POST',
    path: '/multi/list',
    body: {
      accessCode: VENDOR_VIDEO_ACCESS_CODE,
      access_code: VENDOR_VIDEO_ACCESS_CODE,
      key: VENDOR_VIDEO_API_KEY,
      startTime,
      endTime,
      pageNumber: 1,
      pageSize: 60,
      queryParams: [String(deviceId)],
      queryType: 1,
      type: 1, // 1 = Video
    },
  });

  const items = multiRes?.data || [];
  const byChannel = {};

  // Pick latest item per channel using operatorTime when available.
  for (const item of items) {
    const ch = Number(item?.channel);
    if (!channelList.includes(ch)) continue;
    const previewPath = item?.previewPath;
    if (!previewPath) continue;
    const prev = byChannel[ch];
    const prevTime = prev?.operatorTime ? Date.parse(String(prev.operatorTime).replace(' ', 'T')) : -1;
    const curTime = item?.operatorTime ? Date.parse(String(item.operatorTime).replace(' ', 'T')) : -1;
    if (!prev || curTime >= prevTime) {
      byChannel[ch] = { url: previewPath, operatorTime: item?.operatorTime || null };
    }
  }

  return byChannel;
}

// -------------------- LOGGING SETUP --------------------
const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir);
}

const port9300Log   = fs.createWriteStream(path.join(logsDir, 'h20p_port_9300.log'),  { flags: 'a' });
const port59828Log  = fs.createWriteStream(path.join(logsDir, 'h20p_port_59828.log'), { flags: 'a' });
const port9301Log   = fs.createWriteStream(path.join(logsDir, 'jvt1440_port_9301.log'), { flags: 'a' });

function logToFile(stream, message) {
  const timestamp = new Date().toISOString();
  stream.write(`[${timestamp}] ${message}\n`);
}

// -------------------- GPS DATA FORWARDING (downstream FleetSaathi only) --------------------
// This is NOT the GPSTrackTech vendor API. All paths (JT808 0x0200, JVT1440, H20P REST poll) call sendGpsDataToApi()
// which POSTs to: GPS_API_BASE_URL + /api/socket/gps/position with headers x-device-id + x-device-token.
// Upstream vendor (y.gpstracktech.com/monitor/getRealTimeInfo) is only used inside pollH20pVendorRealtimeOnce — never mixed into this URL.
//
// Event-only: log first successful send per device (JVT1440=IMEI, HP20=phone)
const gpsFirstSendDone = new Set();
/** Logged first outbound /api/socket/gps/position per device when GPS_LOG_DOWNSTREAM_REQUESTS is off. */
const gpsDownstreamOutboundLoggedOnce = new Set();
const gpsInvalidCoordsLastWarn = new Map(); // deviceId -> timestamp (throttle 60s)

/**
 * Redact x-device-token for logs (never print full secret).
 * @param {string} token
 */
function redactGpsApiTokenForLog(token) {
  const s = String(token || '');
  if (!s) return '(empty)';
  if (s.length <= 4) return '***';
  return `***${s.slice(-4)}`;
}

/**
 * Log exact downstream request (URL, headers with token redacted, JSON body) for diff vs Postman/curl.
 */
function logDownstreamGpsOutboundRequest(deviceId, logSuffix, fullUrl, headers, postData) {
  const safe = { ...headers };
  if (safe['x-device-token'] != null) safe['x-device-token'] = redactGpsApiTokenForLog(safe['x-device-token']);
  console.log(
    `[${deviceId}] GPS outbound POST ${fullUrl} [${logSuffix}]\n` +
      `  headers: ${JSON.stringify(safe)}\n` +
      `  body: ${postData}`
  );
}
/** Throttle "downstream OK" logs for H20P REST polling (avoid every 10s spam). */
const h20pGpsDownstreamOkLogLast = new Map(); // deviceId -> timestamp
const H20P_GPS_DOWNSTREAM_OK_LOG_MIN_MS = 120000; // 2 minutes

/**
 * @param {string} deviceId
 * @param {object} gpsData
 * @param {{ sourceLabel?: string }} [sendOptions] — e.g. `{ sourceLabel: 'H20P-REST-GPS' }` for clearer logs
 */
function sendGpsDataToApi(deviceId, gpsData, sendOptions) {
  sendOptions = sendOptions || {};
  const sourceLabel = sendOptions.sourceLabel || null;
  const logSuffix = sourceLabel || 'JVT1440/HP20';
  // Validate that we have valid latitude and longitude (not 0 or undefined)
  const latitude = gpsData.latitude;
  const longitude = gpsData.longitude;

  // Skip sending if coordinates are invalid (0, null, undefined, or NaN)
  if (!latitude || !longitude || latitude === 0 || longitude === 0 || isNaN(latitude) || isNaN(longitude)) {
    const now = Date.now();
    const last = gpsInvalidCoordsLastWarn.get(deviceId) || 0;
    if (now - last > 60000) {
      gpsInvalidCoordsLastWarn.set(deviceId, now);
      console.warn(`[${deviceId}] GPS: skipping send — invalid coordinates (throttled 1/min)`);
    }
    return;
  }

  // fs-gps POST body (must match FleetSaathi contract): latitude, longitude, accuracy, speed, heading,
  // altitude, timestamp, odometer, fuelLevel, ignitionStatus, batteryLevel, temperature
  const payload = {
    latitude: latitude,
    longitude: longitude,
    accuracy: gpsData.accuracy || '',
    speed: gpsData.speed || 0,
    heading: gpsData.heading || gpsData.direction || 0,
    altitude: gpsData.altitude ? String(gpsData.altitude) : '',
    timestamp: normalizeTimestamp(gpsData.timestamp),
    odometer: gpsData.odometer || 0,
    fuelLevel: gpsData.fuelLevel || 0,
    ignitionStatus: gpsData.ignitionStatus || '',
    batteryLevel: gpsData.batteryLevel || 0,
    temperature: gpsData.temperature || 0
  };

  const postData = JSON.stringify(payload);
  const isFirst = !gpsFirstSendDone.has(deviceId);

  // Construct full endpoint URL from base URL
  const endpointPath = '/api/socket/gps/position';
  const url = new URL(endpointPath, GPS_API_BASE_URL);
  
  // Determine if HTTPS or HTTP
  const isHttps = url.protocol === 'https:';
  const requestModule = isHttps ? https : http;
  const defaultPort = isHttps ? 443 : 80;
  
  const options = {
    hostname: url.hostname,
    port: url.port || defaultPort,
    path: url.pathname,
    method: 'POST',
    headers: {
      'x-device-id': deviceId, // Use actual device ID
      'x-device-token': GPS_API_TOKEN,
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    }
  };

  const req = requestModule.request(options, (res) => {
    let responseData = '';
    res.on('data', (chunk) => {
      responseData += chunk;
    });
    res.on('end', () => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        if (isFirst) {
          gpsFirstSendDone.add(deviceId);
          console.log(`[${deviceId}] GPS: first send OK → ${GPS_API_BASE_URL} (${logSuffix})`);
        } else if (sourceLabel) {
          const now = Date.now();
          const last = h20pGpsDownstreamOkLogLast.get(deviceId) || 0;
          if (now - last >= H20P_GPS_DOWNSTREAM_OK_LOG_MIN_MS) {
            h20pGpsDownstreamOkLogLast.set(deviceId, now);
            console.log(
              `[${deviceId}] GPS: downstream OK (HTTP ${res.statusCode}) → ${GPS_API_BASE_URL}/api/socket/gps/position [${sourceLabel}] (repeat log every ${H20P_GPS_DOWNSTREAM_OK_LOG_MIN_MS / 60000} min)`
            );
          }
        }
        try {
          const responseJson = JSON.parse(responseData);
          if (responseJson.success === false) {
            console.error(`[${deviceId}] GPS API error: ${responseJson.error || 'Unknown error'}`);
          }
        } catch (parseError) {
          if (responseData && responseData.trim().length > 0) {
            console.warn(`[${deviceId}] GPS API non-JSON response (status ${res.statusCode}): ${responseData.substring(0, 120)}`);
          }
        }
      } else {
        // HTTP error status code (downstream fs-gps — not vendor GPSTrackTech)
        try {
          const responseJson = JSON.parse(responseData);
          if (responseJson.error) {
            console.error(`[${deviceId}] GPS API returned status ${res.statusCode}: ${responseJson.error}`);
          } else {
            console.error(`[${deviceId}] GPS API returned status ${res.statusCode}: ${responseData.substring(0, 200)}`);
          }
          if (res.statusCode === 401 || res.statusCode === 403) {
            console.error(
              `[${deviceId}] GPS hint: ${GPS_API_BASE_URL}/api/socket/gps/position rejected this device/token — register the device in FleetSaathi GPS (fs-gps) and set GPS_API_TOKEN to the real shared secret (not mixed with GPSTrackTech upstream).`
            );
          }
        } catch (parseError) {
          // Response is not JSON, log raw response
          console.error(`[${deviceId}] GPS API returned status ${res.statusCode}: ${responseData.substring(0, 200)}`);
        }
      }
    });
  });

  req.on('error', (err) => {
    // Only log errors occasionally to avoid spam
    console.error(`[${deviceId}] GPS API request error: ${err.message}`);
  });

  if (GPS_LOG_DOWNSTREAM_REQUESTS || !gpsDownstreamOutboundLoggedOnce.has(deviceId)) {
    if (!GPS_LOG_DOWNSTREAM_REQUESTS) gpsDownstreamOutboundLoggedOnce.add(deviceId);
    logDownstreamGpsOutboundRequest(deviceId, logSuffix, url.toString(), options.headers, postData);
  }

  req.write(postData);
  req.end();
}

// -------------------- H20P: GPSTrackTech monitor/getRealTimeInfo → internal GPS API --------------------
/**
 * 11-digit terminal ID for GPSTrackTech upstream (monitor, videoapi, etc.): skip first character when 12+ digits.
 */
function terminalIdForGpstracktechUpstream(fullDeviceId) {
  const digits = String(fullDeviceId || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 11) return digits;
  if (digits.length >= 12) return digits.slice(1, 12);
  return digits;
}

function getH20pVendorMonitorAuthHeaders() {
  const key =
    typeof H20P_VENDOR_GPS_API_KEY === 'string' && H20P_VENDOR_GPS_API_KEY.trim()
      ? H20P_VENDOR_GPS_API_KEY.trim()
      : VENDOR_VIDEO_API_KEY;
  const accessCode =
    typeof H20P_VENDOR_GPS_ACCESS_CODE === 'string' && H20P_VENDOR_GPS_ACCESS_CODE.trim()
      ? H20P_VENDOR_GPS_ACCESS_CODE.trim()
      : key || VENDOR_VIDEO_ACCESS_CODE;
  return { key, accessCode };
}

/**
 * Map vendor `terminalNo` in response → full FleetSaathi device id for downstream.
 */
function resolveFullDeviceIdForMonitorRow(row, rowIndex) {
  const fullIds = H20P_REST_GPS_DEVICE_IDS_FULL.map((s) => String(s).trim()).filter(Boolean);
  const vendorDigits = String(row && row.terminalNo != null ? row.terminalNo : '')
    .replace(/\D/g, '');
  if (!vendorDigits) return null;
  for (const full of fullIds) {
    const up = terminalIdForGpstracktechUpstream(full).replace(/\D/g, '');
    if (up && (up === vendorDigits || vendorDigits.endsWith(up))) {
      return full;
    }
  }
  if (rowIndex >= 0 && rowIndex < fullIds.length) {
    return fullIds[rowIndex];
  }
  return null;
}

/**
 * POST https://y.gpstracktech.com/api/monitor/getRealTimeInfo
 * Headers: Content-Type, key, version, Accept-Language (same family as other vendor calls; accessCode* optional for vendor).
 * Body: { queryType: "1", queryParams: string[] } — queryParams use terminalIdForGpstracktechUpstream(full id).
 */
async function vendorMonitorGetRealTimeInfo(queryParamsUpstream) {
  const { key, accessCode } = getH20pVendorMonitorAuthHeaders();
  const base = String(VENDOR_VIDEO_API_BASE || '').replace(/\/$/, '');
  const monitorUrl = `${base}/monitor/getRealTimeInfo`;
  const url = new URL(monitorUrl);
  const postData = JSON.stringify({
    queryType: '1',
    queryParams: queryParamsUpstream.map((s) => String(s)),
  });
  const isHttps = url.protocol === 'https:';
  const requestModule = isHttps ? https : http;
  const options = {
    hostname: url.hostname,
    port: url.port || (isHttps ? 443 : 80),
    path: url.pathname + url.search,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData),
      key,
      accessCode,
      'access-code': accessCode,
      'X-Access-Code': accessCode,
      version: VENDOR_VIDEO_API_VERSION,
      'Accept-Language': VENDOR_VIDEO_ACCEPT_LANGUAGE,
    },
  };

  return await new Promise((resolve, reject) => {
    let timer = null;
    const clear = () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };

    const req = requestModule.request(options, (res) => {
      let responseData = '';
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      res.on('end', () => {
        clear();
        if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
          try {
            const json = JSON.parse(responseData);
            const c = json && typeof json.code !== 'undefined' ? json.code : undefined;
            if (c !== undefined && c !== 0 && c !== 200 && c !== '0' && c !== '200') {
              reject(new Error(json.msg || json.message || `Monitor API code ${c}`));
              return;
            }
            resolve(json);
          } catch (e) {
            reject(new Error(`Monitor API JSON parse failed: ${responseData.slice(0, 200)}`));
          }
          return;
        }
        reject(new Error(`Monitor API HTTP ${res.statusCode}: ${responseData.slice(0, 200)}`));
      });
    });

    timer = setTimeout(() => {
      req.destroy();
      reject(new Error(`Monitor API timeout after ${H20P_VENDOR_MONITOR_TIMEOUT_MS}ms`));
    }, H20P_VENDOR_MONITOR_TIMEOUT_MS);

    req.on('error', (err) => {
      clear();
      reject(err);
    });
    req.write(postData);
    req.end();
  });
}

/**
 * Vendor devTime → string acceptable by normalizeTimestamp() (ISO-like).
 * Typical vendor format: "yyyy-MM-dd HH:mm:ss" (assume UTC for Z suffix).
 */
function normalizeVendorDevTimeForApi(devTime) {
  if (devTime == null) return '';
  const s = String(devTime).trim();
  if (!s) return '';
  if (s.includes('T')) return s;
  const m = s.match(/^(\d{4}-\d{2}-\d{2})[\sT](\d{2}:\d{2}:\d{2})/);
  if (m) return `${m[1]}T${m[2]}Z`;
  return s;
}

/**
 * Maps one row from monitor getRealTimeInfo `data.list[]` → object passed to sendGpsDataToApi(deviceId, gpsData).
 * Field mapping to internal /api/socket/gps/position payload is finalized inside sendGpsDataToApi (latitude, longitude, speed, heading, odometer, timestamp, ignitionStatus, …).
 *
 * Vendor fields: terminalNo, lon, lat, speed, direct, mileage, accState (0=engine on, 1=off per doc), devTime
 */
function mapVendorRealtimeRowToGpsData(row) {
  if (!row || typeof row !== 'object') return null;
  const latitude = Number(row.lat);
  const longitude = Number(row.lon);
  const speed = Number(row.speed);
  const direct = Number(row.direct);
  const mileage = Number(row.mileage);
  const acc = Number(row.accState);
  const devTimeRaw = row.devTime;

  // ignitionStatus: align with JT808 path ('ON' | 'OFF')
  let ignitionStatus = '';
  if (acc === 0) ignitionStatus = 'ON';
  else if (acc === 1) ignitionStatus = 'OFF';

  return {
    latitude,
    longitude,
    speed: Number.isFinite(speed) ? speed : 0,
    heading: Number.isFinite(direct) ? direct : 0,
    direction: Number.isFinite(direct) ? direct : 0,
    odometer: Number.isFinite(mileage) ? mileage : 0,
    timestamp: normalizeTimestamp(normalizeVendorDevTimeForApi(devTimeRaw)),
    ignitionStatus,
    // Not provided by this vendor row — sendGpsDataToApi defaults apply
    altitude: undefined,
    fuelLevel: undefined,
    batteryLevel: undefined,
    temperature: undefined,
    accuracy: undefined,
  };
}

let h20pRestGpsPollIntervalHandle = null;

async function pollH20pVendorRealtimeOnce() {
  const fullIds = H20P_REST_GPS_DEVICE_IDS_FULL.map((s) => String(s).trim()).filter(Boolean);
  if (!H20P_REST_GPS_POLL_ENABLE || fullIds.length === 0) return;
  const queryParamsUpstream = fullIds.map((id) => terminalIdForGpstracktechUpstream(id)).filter(Boolean);
  if (queryParamsUpstream.length === 0) return;

  try {
    const json = await vendorMonitorGetRealTimeInfo(queryParamsUpstream);
    const list =
      json && json.data && Array.isArray(json.data.list)
        ? json.data.list
        : json && Array.isArray(json.list)
          ? json.list
          : [];
    if (!list.length) return;

    console.log(
      `[H20P-REST-GPS] vendor API OK: ${list.length} row(s) from getRealTimeInfo — forwarding to ${GPS_API_BASE_URL}/api/socket/gps/position`
    );

    list.forEach((row, idx) => {
      try {
        const downstreamDeviceId = resolveFullDeviceIdForMonitorRow(row, idx);
        if (!downstreamDeviceId) {
          console.warn('[H20P-REST-GPS] Skip row: could not map vendor terminalNo to full device id', row && row.terminalNo);
          return;
        }
        const gpsData = mapVendorRealtimeRowToGpsData(row);
        if (!gpsData) return;
        sendGpsDataToApi(downstreamDeviceId, gpsData, { sourceLabel: 'H20P-REST-GPS' });
      } catch (rowErr) {
        console.warn(`[H20P-REST-GPS] Row skip: ${rowErr && rowErr.message ? rowErr.message : rowErr}`);
      }
    });
  } catch (err) {
    console.error(`[H20P-REST-GPS] Poll failed: ${err && err.message ? err.message : err}`);
  }
}

function startH20pRestGpsPollingIfEnabled() {
  const fullIds = H20P_REST_GPS_DEVICE_IDS_FULL.map((s) => String(s).trim()).filter(Boolean);
  // Always log once so operators see whether REST GPS polling is active (default OFF until you edit file or set env).
  console.log(
    `[H20P-REST-GPS] Status: ${H20P_REST_GPS_POLL_ENABLE ? 'ACTIVE' : 'OFF'} | file H20P_REST_GPS_POLL_ENABLED=${H20P_REST_GPS_POLL_ENABLED} | ` +
      `devices configured=${fullIds.length}${fullIds.length ? ` (${fullIds.join(', ')})` : ''} | ` +
      `env override: H20P_REST_GPS_POLL_ENABLE=1 forces ON`
  );
  if (!H20P_REST_GPS_POLL_ENABLE) {
    return;
  }
  if (fullIds.length === 0) {
    console.warn('[H20P-REST-GPS] Polling is enabled but H20P_REST_GPS_DEVICE_IDS_FULL is empty — polling not started');
    return;
  }
  const upstreamPreview = fullIds.map((f) => `${f}→${terminalIdForGpstracktechUpstream(f)}`).join(', ');
  console.log(
    `[H20P-REST-GPS] Enabled: every ${H20P_REST_GPS_POLL_INTERVAL_MS}ms | downstream (full): ${fullIds.join(', ')} | upstream (vendor): ${upstreamPreview} | → ${GPS_API_BASE_URL}/api/socket/gps/position`
  );
  h20pRestGpsPollIntervalHandle = setInterval(() => {
    pollH20pVendorRealtimeOnce();
  }, H20P_REST_GPS_POLL_INTERVAL_MS);
  setTimeout(() => {
    pollH20pVendorRealtimeOnce();
  }, 3000);
}

// -------------------- JT/T 808 COMMON HELPERS --------------------
let nextServerSerial = 1;

function calcChecksum(buf) {
  if (!buf || buf.length === 0) return 0;
  let cs = buf[0];
  for (let i = 1; i < buf.length; i++) {
    cs ^= buf[i];
  }
  return cs & 0xff;
}

function calculateJt808Checksum(data) {
  let checksum = 0;
  for (let i = 0; i < data.length; i++) {
    checksum ^= data[i];
  }
  return checksum & 0xff;
}

function unescapeJt808(content) {
  const out = [];
  for (let i = 0; i < content.length; i++) {
    const b = content[i];
    if (b === 0x7d && i + 1 < content.length) {
      const next = content[++i];
      if      (next === 0x01) out.push(0x7d);
      else if (next === 0x02) out.push(0x7e);
      else out.push(next);
    } else {
      out.push(b);
    }
  }
  return Buffer.from(out);
}

function escapeJt808Bytes(data) {
  const result = [];
  for (let i = 0; i < data.length; i++) {
    const byte = data[i];
    if (byte === 0x7e) {
      result.push(0x7d, 0x02);
    } else if (byte === 0x7d) {
      result.push(0x7d, 0x01);
    } else {
      result.push(byte);
    }
  }
  return Buffer.from(result);
}

function splitJt808Frames(buf) {
  const frames = [];
  let start = buf.indexOf(0x7e);

  while (start !== -1) {
    const end = buf.indexOf(0x7e, start + 1);
    if (end === -1) break;

    const frame = buf.subarray(start, end + 1);
    if (frame.length >= 15) {
      frames.push(frame);
    }

    start = buf.indexOf(0x7e, end + 1);
  }
  return frames;
}

function decodePhoneFromBcd(contentBuf, offset) {
  let digits = '';
  for (let i = 0; i < 6; i++) {
    const b  = contentBuf[offset + i];
    const hi = (b >> 4) & 0x0f;
    const lo = b & 0x0f;
    digits += hi.toString(10);
    digits += lo.toString(10);
  }
  return digits.replace(/^0+/, '') || '0000000000';
}

function encodePhoneToBcd(phoneNumber) {
  let digits = (phoneNumber || '').replace(/\D/g, '');
  digits = digits.padStart(12, '0').slice(-12);
  const buf = Buffer.alloc(6);
  for (let i = 0; i < 6; i++) {
    const hi = parseInt(digits[2 * i], 10) || 0;
    const lo = parseInt(digits[2 * i + 1], 10) || 0;
    buf[i] = ((hi & 0x0f) << 4) | (lo & 0x0f);
  }
  return buf;
}

// -------------------- JT/T 808 FRAME PARSING (H20P) --------------------
function parseJt808Header(frameBuf) {
  if (frameBuf[0] !== 0x7e || frameBuf[frameBuf.length - 1] !== 0x7e) return null;

  const content = frameBuf.subarray(1, frameBuf.length - 1);
  if (content.length < 14) return null;

  const checksum = content[content.length - 1];
  const headerAndBody = content.subarray(0, content.length - 1);
  if (calcChecksum(headerAndBody) !== checksum) {
    console.warn('[JT808] Checksum mismatch — frame dropped');
    return null;
  }

  const msgId       = headerAndBody.readUInt16BE(0);
  const bodyProps   = headerAndBody.readUInt16BE(2);
  const hasSub      = (bodyProps & 0x2000) !== 0;
  const bodyLen     = bodyProps & 0x03ff;
  const phoneNumber = decodePhoneFromBcd(headerAndBody, 4);
  const serial      = headerAndBody.readUInt16BE(10);

  let bodyStart = 12;
  if (hasSub) bodyStart = 16;

  if (headerAndBody.length < bodyStart + bodyLen) return null;

  return {
    msgId,
    bodyProps,
    bodyLen,
    phoneNumber,
    serial,
    bodyStart,
    content: headerAndBody
  };
}

// 0x8001 for 0x0102 auth
function build8001AuthAck(phoneNumber, reqSerial) {
  const respMsgId = 0x8001;
  const origMsgId = 0x0102;
  const result    = 0x00;

  const phoneBytes = encodePhoneToBcd(phoneNumber);

  const body = Buffer.alloc(5);
  body.writeUInt16BE(reqSerial & 0xffff, 0);
  body.writeUInt16BE(origMsgId & 0xffff, 2);
  body[4] = result & 0xff;

  const bodyLen   = body.length;
  const bodyProps = bodyLen & 0x03ff;

  const header = Buffer.alloc(12);
  header.writeUInt16BE(respMsgId & 0xffff, 0);
  header.writeUInt16BE(bodyProps & 0xffff, 2);
  phoneBytes.copy(header, 4);
  header.writeUInt16BE(nextServerSerial & 0xffff, 10);

  nextServerSerial = (nextServerSerial + 1) & 0xffff || 1;

  const content  = Buffer.concat([header, body]);
  const checksum = calcChecksum(content);

  const frame = Buffer.alloc(content.length + 3);
  frame[0] = 0x7e;
  content.copy(frame, 1);
  frame[frame.length - 2] = checksum;
  frame[frame.length - 1] = 0x7e;
  return frame;
}

function build8103SetParamsFrame(phoneNumber, params) {
  const msgId = 0x8103;
  const bodyParts = [Buffer.from([params.length & 0xff])];

  params.forEach(p => {
    const idBuf  = Buffer.alloc(4);
    idBuf.writeUInt32BE(p.id >>> 0, 0);
    const lenBuf = Buffer.from([p.valueBuf.length & 0xff]);
    bodyParts.push(idBuf, lenBuf, p.valueBuf);
  });

  const body     = Buffer.concat(bodyParts);
  const bodyLen  = body.length;
  const bodyAttr = bodyLen & 0x03ff;

  const header = Buffer.alloc(12);
  header.writeUInt16BE(msgId & 0xffff, 0);
  header.writeUInt16BE(bodyAttr & 0xffff, 2);
  encodePhoneToBcd(phoneNumber).copy(header, 4);
  header.writeUInt16BE(nextServerSerial & 0xffff, 10);

  nextServerSerial = (nextServerSerial + 1) & 0xffff || 1;

  const content  = Buffer.concat([header, body]);
  const checksum = calcChecksum(content);

  const frame = Buffer.alloc(content.length + 3);
  frame[0] = 0x7e;
  content.copy(frame, 1);
  frame[frame.length - 2] = checksum;
  frame[frame.length - 1] = 0x7e;
  return frame;
}

/**
 * Returns a valid ISO timestamp. If the given value is invalid or not a valid date, returns system time.
 * Use this so we always push a valid timestamp (e.g. to API) and never invalid dates.
 */
function normalizeTimestamp(isoOrRaw) {
  const fallback = () => new Date().toISOString();
  if (isoOrRaw == null || typeof isoOrRaw !== 'string' || !isoOrRaw.trim()) return fallback();
  const d = new Date(isoOrRaw.trim());
  if (Number.isNaN(d.getTime())) return fallback();
  // Reject far past/future (e.g. year < 2000 or > 2100)
  const y = d.getUTCFullYear();
  if (y < 2000 || y > 2100) return fallback();
  return d.toISOString();
}

function parseJt808Location(header) {
  const content   = header.content;
  const bodyStart = header.bodyStart;

  if (content.length < bodyStart + header.bodyLen) return null;
  if (header.bodyLen < 28) return null;

  const body = content.subarray(bodyStart, bodyStart + header.bodyLen);

  const alarmFlag  = body.readUInt32BE(0);
  const statusFlag = body.readUInt32BE(4);
  const latitude   = body.readUInt32BE(8)  / 1000000.0;
  const longitude  = body.readUInt32BE(12) / 1000000.0;
  const altitude   = body.readUInt16BE(16);
  const speed      = body.readUInt16BE(18) / 10.0;
  const direction  = body.readUInt16BE(20);

  const timeBuf = body.subarray(22, 28);
  let timestamp = '';
  for (let i = 0; i < 6; i++) {
    const b  = timeBuf[i];
    const hi = (b >> 4) & 0x0f;
    const lo = b & 0x0f;
    timestamp += hi.toString() + lo.toString();
  }
  
  // Convert BCD timestamp to ISO format: YYYYMMDDHHmmss -> ISO string
  // Format: YYMMDDHHmmss (6 bytes BCD)
  let isoTimestamp = '';
  if (timestamp.length >= 12) {
    const year = '20' + timestamp.substring(0, 2);
    const month = timestamp.substring(2, 4);
    const day = timestamp.substring(4, 6);
    const hour = timestamp.substring(6, 8);
    const minute = timestamp.substring(8, 10);
    const second = timestamp.substring(10, 12);
    
    // Validate parsed values - if invalid, use current time
    const yearNum = parseInt(year);
    const monthNum = parseInt(month);
    const dayNum = parseInt(day);
    const hourNum = parseInt(hour);
    const minuteNum = parseInt(minute);
    const secondNum = parseInt(second);
    
    if (yearNum >= 2000 && yearNum <= 2100 && 
        monthNum >= 1 && monthNum <= 12 && 
        dayNum >= 1 && dayNum <= 31 &&
        hourNum >= 0 && hourNum <= 23 &&
        minuteNum >= 0 && minuteNum <= 59 &&
        secondNum >= 0 && secondNum <= 59) {
      isoTimestamp = `${year}-${month}-${day}T${hour}:${minute}:${second}Z`;
    } else {
      isoTimestamp = new Date().toISOString();
      // Check if it's just zero-filled or FF-filled (common "no GPS" patterns)
      const isZero = timeBuf.every(b => b === 0);
      const isFF = timeBuf.every(b => b === 0xff);
      
      // Only log warning if it's NOT a standard "no data" pattern
      if (!isZero && !isFF) {
        console.warn(`[JT808] Invalid timestamp parsed: ${timestamp} (Hex: ${timeBuf.toString('hex')}), using current time instead`);
      }
    }
  } else {
    // Not enough data, use current time
    isoTimestamp = new Date().toISOString();
    console.warn(`[JT808] Invalid timestamp length: ${timestamp.length} (Hex: ${timeBuf.toString('hex')}), using current time instead`);
  }
  
  // Parse statusFlag bits for ignition status
  // Bit 0: ACC status (0=OFF, 1=ON)
  const ignitionStatus = (statusFlag & 0x01) ? 'ON' : 'OFF';
  
  // Parse extended information elements if present (after byte 28)
  let odometer = 0;
  let fuelLevel = 0;
  let batteryLevel = 0;
  let temperature = 0;
  
  if (body.length > 28) {
    // Parse extended IEs (Information Elements): IE ID (1 byte) + IE Length (1 byte) + IE Data (variable)
    let offset = 28;
    while (offset + 2 <= body.length) {
      const ieId = body[offset];
      const ieLen = body[offset + 1];

      if (offset + 2 + ieLen > body.length) break;

      const ieData = body.subarray(offset + 2, offset + 2 + ieLen);

      // Common IE IDs (may vary by device manufacturer)
      // 0x01: Mileage (odometer) - usually 4 bytes
      // 0x02: Fuel level - usually 2 bytes (0-100%)
      // 0x03: Battery voltage - usually 2 bytes (mV)
      // 0x04: Temperature - usually 1 byte (signed, in Celsius)
      // 0x05: Speed (if not in main body)
      // 0x2B: Odometer (alternative ID)
      // 0x2C: Fuel level (alternative ID)
      
      if (ieId === 0x01 && ieLen === 4) {
        odometer = ieData.readUInt32BE(0) / 10.0; // Usually in 0.1km units
      } else if (ieId === 0x02 && ieLen === 2) {
        fuelLevel = ieData.readUInt16BE(0) / 10.0; // Usually in 0.1% units
      } else if (ieId === 0x03 && ieLen === 2) {
        // Battery voltage in mV, convert to percentage (rough estimate: 12V = 100%, 10V = 0%)
        const voltage = ieData.readUInt16BE(0) / 100.0;
        batteryLevel = Math.max(0, Math.min(100, ((voltage - 10) / 2) * 100));
      } else if (ieId === 0x04 && ieLen === 1) {
        temperature = ieData.readInt8(0); // Signed byte
      } else if (ieId === 0x2B && ieLen === 4) {
        // Alternative odometer IE
        odometer = ieData.readUInt32BE(0) / 10.0;
      } else if (ieId === 0x2C && ieLen === 2) {
        // Alternative fuel level IE
        fuelLevel = ieData.readUInt16BE(0) / 10.0;
      }
      
      offset += 2 + ieLen;
    }
  }

  return {
    phone: header.phoneNumber,
    latitude,
    longitude,
    altitude,
    speed,
    direction,
    timestamp: normalizeTimestamp(isoTimestamp || timestamp), // Always valid: parsed or system time
    alarmFlag,
    statusFlag,
    ignitionStatus,
    odometer,
    fuelLevel,
    batteryLevel,
    temperature
  };
}

// -------------------- DEVICE CONTEXT STORAGE --------------------
const deviceContext = new Map();   // deviceId -> context
// Video stream processes (FFmpeg) per device and channel
// Structure: deviceId -> Map<channel, ffmpeg process>
const videoStreams  = new Map();   // deviceId -> Map<channel, ffmpeg process> (WebRTC)
const hlsStreams    = new Map();   // deviceId -> Map<channel, ffmpeg process> (HLS)
const hlsRestartCount = new Map(); // `${deviceId}:${channel}` -> number of restarts (max 1 auto-restart on crash)
// When /video/start is called before device is connected, store request and send 0x9101 when device connects
const pendingVideoStart = new Map(); // deviceId -> { channelList, dataType, streamType }
// Packet loss tracking per device for 0x9105 (JT/T 1078: packet serial is global - "increased by 1 for every RTP data packet delivered")
const packetLossTrackers = new Map(); // deviceId -> { global: { expected, received, lastSerial }, channelsSeen: Set<channel> }
// TCP media sockets for sending audio to devices (deviceId -> socket)
const tcpMediaSockets = new Map(); // deviceId -> net.Socket
// Video stream start time per device (for summary log on stop)
const videoStreamStartedAt = new Map(); // deviceId -> timestamp
// Stream type per device for periodic I-frame requests (0x9102) while HLS is active — helps recover from freeze under packet loss
const activeVideoStreamType = new Map(); // deviceId -> { streamType: number }
// Log "Media connected" once per device (TCP-MEDIA)
const tcpMediaDeviceLogged = new Set(); // deviceId
// Log "Device connected" once per device (JT808 auth)
const deviceAuthLogged = new Set(); // phoneNumber
// Audio packet serial numbers per device (for JT1078 packet serial)
const audioPacketSerials = new Map(); // deviceId -> serial number
// Logging throttling to prevent log spam
const lastLogTime = new Map(); // deviceId -> { auth: timestamp, location: timestamp, ack: timestamp }
// Track if high packet loss has been logged per device/channel (to log only once per connection)
const highPacketLossLogged = new Map(); // deviceId -> Set<channel>
// Track first JT1078 media received per device per protocol (to verify device sends after 0x9101)
const firstJt1078MediaLogged = new Map(); // deviceId -> Set<'TCP'|'UDP'>
// Per-device/channel JT1078 media counters (quick view: are we getting any packets?)
// key: `${deviceId}_ch${logicalChannel}` -> { videoPackets: number, audioPackets: number, firstAt: number }
const jt1078MediaStats = new Map();
// Adaptive HLS: quality state and last I-frame send time per device (basis for dynamic bitrate, segment size, iframe timing)
const adaptiveQualityState = new Map(); // deviceId -> { quality: 'good'|'medium'|'poor'|'veryPoor', updatedAt }
const lastIframeSendByDevice = new Map(); // deviceId -> { 1: timestamp, 2: timestamp }

/**
 * Compute adaptive quality from incoming packet speed and loss. Used to pick bitrate, segment duration, iframe interval.
 * Tiers: veryPoor (3s) -> poor (2s) -> medium (2s) -> good (1s). Stricter "good" + hysteresis to reduce stalling.
 * @returns 'veryPoor' | 'poor' | 'medium' | 'good'
 */
function getAdaptiveQuality(deviceId) {
  const tracker = packetLossTrackers.get(deviceId);
  let packetLossRate = 0.5; // default assume medium
  let totalExpected = 0;
  let totalReceived = 0;
  if (tracker && tracker.global) {
    const g = tracker.global;
    totalExpected = g.expected || 0;
    totalReceived = g.received || 0;
    if (totalExpected > 0) packetLossRate = Math.max(0, Math.min(1, (totalExpected - totalReceived) / totalExpected));
  }
  let totalPackets = 0;
  let oldestFirstAt = Date.now();
  for (const ch of [1, 2]) {
    const stats = jt1078MediaStats.get(`${deviceId}_ch${ch}`);
    if (stats) {
      totalPackets += (stats.videoPackets || 0) + (stats.audioPackets || 0);
      if (stats.firstAt && stats.firstAt < oldestFirstAt) oldestFirstAt = stats.firstAt;
    }
  }
  const elapsedSec = Math.max(0.1, (Date.now() - oldestFirstAt) / 1000);
  const packetsPerSec = totalPackets / elapsedSec;

  // Very poor: extreme loss -> 3s segments for maximum continuity
  if (packetLossRate > 0.52 || packetsPerSec < 10) return 'veryPoor';
  // Poor: high loss or low rate -> 2s segments
  if (packetLossRate > 0.28 || packetsPerSec < 22) return 'poor';
  // Good only with strong evidence: low loss, high rate, and enough sample (hysteresis)
  const ADAPTIVE_MIN_EXPECTED_FOR_GOOD = 600;
  const ADAPTIVE_MIN_ELAPSED_SEC_FOR_GOOD = 25;
  const enoughSample = totalExpected >= ADAPTIVE_MIN_EXPECTED_FOR_GOOD && elapsedSec >= ADAPTIVE_MIN_ELAPSED_SEC_FOR_GOOD;
  if (enoughSample && packetLossRate < 0.12 && packetsPerSec > 48) return 'good';
  // Default: medium -> 2s segments
  return 'medium';
}

/**
 * Adaptive HLS params from current quality: bitrate, segment duration, I-frame interval. Env defaults still apply as base.
 * veryPoor: 3s segments; poor/medium: 2s; good: 1s (only when loss low and enough sample).
 */
function getAdaptiveHlsParams(deviceId, channel) {
  const quality = getAdaptiveQuality(deviceId);
  const scaleHeight = JT1078_HLS_SCALE_HEIGHT ? String(JT1078_HLS_SCALE_HEIGHT).replace(/\s/g, '') : '';
  let bitrate = channel === 1 ? JT1078_HLS_VIDEO_BITRATE_CH1 : JT1078_HLS_VIDEO_BITRATE_CH2;
  let maxrate = JT1078_HLS_VIDEO_MAXRATE;
  let bufsize = JT1078_HLS_VIDEO_BUFSIZE;
  let hlsTimeSec = (scaleHeight === '360' && process.env.JT1078_HLS_TIME == null) ? 2 : JT1078_HLS_TIME;
  let iframeIntervalMs = JT1078_IFRAME_INTERVAL_MS;

  if (quality === 'veryPoor') {
    bitrate = '400k';
    maxrate = '800k';
    bufsize = '350k';
    hlsTimeSec = 3;
    iframeIntervalMs = 3000;
  } else if (quality === 'poor') {
    bitrate = '500k';
    maxrate = '1000k';
    bufsize = '400k';
    hlsTimeSec = 2;
    iframeIntervalMs = 2000;
  } else if (quality === 'medium') {
    if (bitrate === '1000k' || !/^\d+/.test(bitrate)) bitrate = '750k';
    if (maxrate === '2500k' || !/^\d+/.test(maxrate)) maxrate = '1500k';
    if (bufsize === '750k' || !/^\d+/.test(bufsize)) bufsize = '500k';
    hlsTimeSec = 2;
    iframeIntervalMs = 2000;
  } else {
    // good: use env or defaults, 1s segments
    if (scaleHeight === '360') {
      if (bitrate === '1000k') bitrate = '500k';
      if (maxrate === '2500k') maxrate = '1000k';
      if (bufsize === '750k') bufsize = '400k';
    }
    iframeIntervalMs = JT1078_IFRAME_INTERVAL_MS;
  }
  hlsTimeSec = Math.max(1, Math.min(10, hlsTimeSec));
  return { bitrate, maxrate, bufsize, hlsTimeSec, iframeIntervalMs };
}

// Log each JT1078 drop reason once per device (or per key for unknown) to diagnose "0 bytes"
const jt1078DropReasonLogged = new Map(); // key (deviceId or sourceInfo) -> Set<reason>
function logJt1078DropOnce(key, reason, detail) {
  if (!jt1078DropReasonLogged.has(key)) jt1078DropReasonLogged.set(key, new Set());
  if (jt1078DropReasonLogged.get(key).has(reason)) return;
  jt1078DropReasonLogged.get(key).add(reason);
  console.warn(`[JT1078] ${reason}: ${detail}`);
}
const LOG_THROTTLE_MS = {
  auth: 60000,      // Log auth packets max once per minute
  location: 30000,  // Log location updates max once per 30 seconds
  ack: 60000        // Log ACK packets max once per minute
};

function getDeviceContext(deviceId) {
  return deviceContext.get(deviceId);
 
}

function setDeviceContext(deviceId, context) {
  deviceContext.set(deviceId, context);
}

// Prefer control port 9300 for 0x9101; many devices accept video commands only on that connection
const JT808_CONTROL_PORT = 9300;

function attachSocketToDevice(deviceId, socket) {
  const ctx = getDeviceContext(deviceId) || {};
  ctx.deviceId = deviceId;
  const existing = ctx.socket;
  const newPort = socket.localPort;
  const existingOk = existing && !existing.destroyed;
  const existingPort = existingOk ? existing.localPort : null;
  // Use new socket if: none/destroyed, or new is 9300 (prefer control port), or existing is not 9300
  if (!existingOk || newPort === JT808_CONTROL_PORT || existingPort !== JT808_CONTROL_PORT) {
    ctx.socket = socket;
  }
  setDeviceContext(deviceId, ctx);
}

// -------------------- JT808 MESSAGE HANDLER (H20P) --------------------
function handleJt808Message(socket, buf, deviceName, logStream, remoteAddress) {
  const frames = splitJt808Frames(buf);
  if (frames.length === 0) {
    logToFile(logStream, `Invalid JT808 raw packet from ${remoteAddress}`);
    return;
  }

  frames.forEach(frame => {
    if (frame[0] !== 0x7e || frame[frame.length - 1] !== 0x7e) return;

    const rawContent = frame.subarray(1, frame.length - 1);
    const content    = unescapeJt808(rawContent);
    const fullFrame  = Buffer.concat([Buffer.from([0x7e]), content, Buffer.from([0x7e])]);

    const header = parseJt808Header(fullFrame);
    
    // Extract device ID for connection summary (no HEX logging - too verbose)
    // Only log HEX for errors or unknown message types
    if (!header) {
      // Only log invalid frames occasionally to avoid spam
      // Note: packetCount is not available here, so we'll log all invalid frames
      // but throttle in the socket handler if needed
      return;
    }

    attachSocketToDevice(header.phoneNumber, socket);

    // Store device ID on socket for connection summary
    socket._lastDeviceId = header.phoneNumber;

    // Only log important messages (skip routine ACKs, location, and heartbeat)
    // Log errors, registrations, and non-routine messages
    if (header.msgId !== 0x0001 && header.msgId !== 0x0200 && header.msgId !== 0x0002) {
      // Only log if it's an important message type
      const importantMsgIds = [0x0102, 0x4054, 0x9101, 0x9102, 0x9105];
      if (importantMsgIds.includes(header.msgId)) {
        // Will be logged in specific handlers below
      } else {
        // Unknown msgId (no log)
      }
    }

    if (header.msgId === 0x4054) {
      // JT1078 Platform Access - only log if it's a new registration
      handleJt1078PlatformMessage(socket, fullFrame, header.phoneNumber, logStream, remoteAddress);
      return;
    }

	if (header.msgId === 0x0102) {
	  //  FIX #1: KEEP CONNECTION ALIVE + DEVICE STATE
	  socket.setTimeout(60000); // Keep connection alive 60s
	  
	  // Auto-register H20P devices for JT1078 video streaming
	  // Preserve socket from attachSocketToDevice (called above) so 0x9101 and flushPendingVideoStart work
	  const existingCtx = getDeviceContext(header.phoneNumber);
	  const deviceCtx = {
	    deviceId: header.phoneNumber,
	    socket: existingCtx?.socket ?? socket,
	    registered: true,
	    platformId: 'H20P-Video',
	    videoActive: false,
	    remoteAddress: socket.remoteAddress,
	    jt1078: {
	      registered: true,  // Enable JT1078 video streaming
	      platformId: 'H20P-Video',
	      version: '1.0',
	      registeredAt: new Date().toISOString(),
	      remoteAddress: socket.remoteAddress,
	      videoServer: {
	        ip: PUBLIC_IP,
	        controlPort: 9300,
	        mediaPort: MEDIA_UDP_PORT,
	        hlsPort: HTTP_PORT,
	        hlsUrl: `/streams/${header.phoneNumber}`
	      }
	    }
	  };
	  setDeviceContext(header.phoneNumber, deviceCtx);
  
	  // Track first auth per connection session (not per device globally)
	  const connectionId = `${socket.remoteAddress}:${socket.remotePort}`;
	  const isFirstAuth = !socket._hasAuthenticated;
	  socket._hasAuthenticated = true;
	  
	  if (isFirstAuth) {
	    if (!deviceAuthLogged.has(header.phoneNumber)) { deviceAuthLogged.add(header.phoneNumber); console.log(`[${header.phoneNumber}] Device connected (JT808)`); }
	  }

	  // If /video/start was called before device was connected, send 0x9101 now
	  flushPendingVideoStart(header.phoneNumber);
  
	  const respFrame = build8001AuthAck(header.phoneNumber, header.serial);
	  socket.write(respFrame);

	  const params = [];

	  {
	    const b = Buffer.alloc(4);
	    b.writeUInt32BE(2, 0);
	    params.push({ id: 0x0020, valueBuf: b });
	  }
	  {
	    const b = Buffer.alloc(4);
	    b.writeUInt32BE(5, 0);
	    params.push({ id: 0x0029, valueBuf: b });
	  }
	  {
	    const b = Buffer.alloc(4);
	    b.writeUInt32BE(100, 0);
	    params.push({ id: 0x002c, valueBuf: b });
	  }

	  const cfgFrame = build8103SetParamsFrame(header.phoneNumber, params);
	  socket.write(cfgFrame);
	  // Don't log params every time - only on first auth (already logged above)
	} else if (header.msgId === 0x0200) {
      // Location updates - silent (too frequent, only log if there's an alarm)
      const location = parseJt808Location(header);
      if (location) {
        // Alias device context by location.phone so /video/{location.phone}/start finds the socket (app uses phone, JT808 auth may use terminal ID)
        if (location.phone && location.phone !== header.phoneNumber) {
          const ctx = getDeviceContext(header.phoneNumber);
          if (ctx && ctx.socket) {
            ctx._locationPhone = location.phone;
            setDeviceContext(location.phone, ctx);
            if (!ctx._locationPhoneAliasLogged) {
              ctx._locationPhoneAliasLogged = true;
              // Alias set for video start
            }
            flushPendingVideoStart(location.phone);
          }
        }
        if (!socket._firstLocationLogged) { socket._firstLocationLogged = true; console.log(`[${location.phone}] GPS → API`); }

        if (location.alarmFlag !== 0) {
          // Only log if there's an alarm
        console.log(
            `[${deviceName}] LOCATION ALARM: ` +
            `phone=${location.phone}, alarm=0x${location.alarmFlag.toString(16)}, ` +
            `lat=${location.latitude}, lng=${location.longitude}`
          );
        }
        
        // Send GPS data to API - send all available fields
        sendGpsDataToApi(location.phone, {
          latitude: location.latitude,
          longitude: location.longitude,
          speed: location.speed,
          direction: location.direction,
          heading: location.direction, // Also map direction to heading
          altitude: location.altitude,
          timestamp: location.timestamp,
          ignitionStatus: location.ignitionStatus,
          odometer: location.odometer,
          fuelLevel: location.fuelLevel,
          batteryLevel: location.batteryLevel,
          temperature: location.temperature
        });
      }
    }
    // ACK (0x0001) and heartbeat (0x0002) - completely silent
  });
}

// -------------------- JT1078 PLATFORM ACCESS (0x4054) --------------------
function readLenString(buf, offset) {
  if (offset >= buf.length) return { value: '', next: offset };
  const len   = buf[offset];
  const start = offset + 1;
  const end   = Math.min(start + len, buf.length);
  const value = buf.subarray(start, end).toString('utf8');
  return { value, next: end };
}

function parse4054RegistrationBody(body) {
  let offset = 0;

  let r = readLenString(body, offset);
  const platformId = r.value; offset = r.next;

  r = readLenString(body, offset);
  const platformPassword = r.value; offset = r.next;

  r = readLenString(body, offset);
  const version = r.value; offset = r.next;

  r = readLenString(body, offset);
  const manufacturerId = r.value; offset = r.next;

  r = readLenString(body, offset);
  const deviceModel = r.value; offset = r.next;

  r = readLenString(body, offset);
  const deviceId = r.value;

  return {
    platformId,
    platformPassword,
    version,
    manufacturerId,
    deviceModel,
    deviceId
  };
}

function parseJt808Frame(data) {
  const start = data.indexOf(0x7e);
  const end   = data.indexOf(0x7e, start + 1);
  if (start === -1 || end === -1) return null;

  const rawContent = data.subarray(start + 1, end);
  const content    = unescapeJt808(rawContent);

  if (content.length < 14) return null;

  const checksum      = content[content.length - 1];
  const headerAndBody = content.subarray(0, content.length - 1);
  if (calculateJt808Checksum(headerAndBody) !== checksum) return null;

  const msgId    = headerAndBody.readUInt16BE(0);
  const bodyAttr = headerAndBody.readUInt16BE(2);
  const hasSub   = (bodyAttr & 0x2000) !== 0;
  const bodyLen  = bodyAttr & 0x03ff;

  const deviceIdBcd = headerAndBody.subarray(4, 10);
  const deviceId    = decodePhoneFromBcd(deviceIdBcd, 0);

  const serialNo = headerAndBody.readUInt16BE(10);
  let bodyStart  = 12;
  if (hasSub) bodyStart = 16;

  if (headerAndBody.length < bodyStart + bodyLen) return null;
  const body = headerAndBody.subarray(bodyStart, bodyStart + bodyLen);

  return { msgId, deviceId, serialNo, bodyLength: bodyLen, body };
}

function buildJt808Packet(msgId, deviceId, serialNo, body) {
  const header = Buffer.alloc(12);
  header.writeUInt16BE(msgId, 0);

  const bodyLen  = body.length & 0x03ff;
  const bodyAttr = bodyLen;
  header.writeUInt16BE(bodyAttr, 2);

  encodePhoneToBcd(deviceId).copy(header, 4);
  header.writeUInt16BE(serialNo & 0xffff, 10);

  const packetBody   = Buffer.concat([header, body]);
  const cs           = calculateJt808Checksum(packetBody) & 0xff;
  const withChecksum = Buffer.concat([packetBody, Buffer.from([cs])]);
  const escaped      = escapeJt808Bytes(withChecksum);

  return Buffer.concat([Buffer.from([0x7e]), escaped, Buffer.from([0x7e])]);
}

// 0x8001 generic ack for platform commands (used for 0x4054)
function build8001AckPacket(deviceId, origSerial, resultCode, origMsgId = 0x4054) {
  const body = Buffer.alloc(5);
  body.writeUInt16BE(origSerial & 0xffff, 0);
  body.writeUInt16BE(origMsgId & 0xffff, 2);
  body.writeUInt8(resultCode & 0xff, 4);
  const serialNo = nextSerial();
  return buildJt808Packet(0x8001, deviceId, serialNo, body);
}

// 0x8103 for platform-originated param config
function build8103ParamsPacket(deviceId, params) {
  const parts = [Buffer.from([params.length & 0xff])];
  params.forEach(p => {
    const idBuf  = Buffer.alloc(4);
    idBuf.writeUInt32BE(p.id >>> 0, 0);
    const lenBuf = Buffer.from([p.valueBuf.length & 0xff]);
    parts.push(idBuf, lenBuf, p.valueBuf);
  });
  const body = Buffer.concat(parts);
  const serialNo = nextSerial();
  return buildJt808Packet(0x8103, deviceId, serialNo, body);
}

// -------------------- JT1078 0x9101 / 0x9102 (AV control) ----------------
// As per JT1078 5.5.1 [file:202]
/**
 * Real-time audio and video transmission request (0x9101)
 * Ref: JT/T 1078-2016 Section 5.5.1 Table 17
 */
function build9101StartAvPacket(deviceId, serialNo, options) {
  const {
    serverIp,
    tcpPort = 0,
    udpPort = 1078,
    logicalChannel = 1,
    dataType = 1,      // 0:AV, 1:Video, 2:Intercom... (Table 18)
    streamType = 1     // 0:Main, 1:Sub-stream
  } = options;

  // 1. Prepare IP Buffer
  const ipBuf = Buffer.from(serverIp, 'ascii');
  const ipLen = ipBuf.length;

  // 2. Calculate Body Size:
  // IP Len(1) + IP(n) + TCP Port(2) + UDP Port(2) + Channel(1) + Data Type(1) + Stream Type(1)
  const bodySize = 1 + ipLen + 2 + 2 + 1 + 1 + 1;
  const body = Buffer.alloc(bodySize);

  let offset = 0;
  
  // Byte 0: Server IP address length
  body.writeUInt8(ipLen, offset++);
  
  // Byte 1..n: Server IP address
  ipBuf.copy(body, offset);
  offset += ipLen;

  // Byte n+1: Server video server TCP port
  body.writeUInt16BE(tcpPort, offset);
  offset += 2;

  // Byte n+3: Server video server UDP port
  body.writeUInt16BE(udpPort, offset);
  offset += 2;

  // Byte n+5: Logical channel number
  body.writeUInt8(logicalChannel, offset++);

  // Byte n+6: Data type (0: audio/video, 1: video...)
  body.writeUInt8(dataType, offset++);

  // Byte n+7: Bit stream type (0: main stream, 1: sub-stream)
  body.writeUInt8(streamType, offset++);

  // Use your existing helper to wrap the body in a JT808/1078 frame
  return buildJt808Packet(0x9101, deviceId, serialNo, body);
}

// As per JT1078 5.5.2 [file:202]
function build9102ControlAvPacket(deviceId, serialNo, options) {
  const {
    logicalChannel = 1,
    controlInstr = 0x00,  // 0 close; 1 switch; 2 suspend; 3 resume; 4 close intercom
    closeType = 0x00,     // 0 both; 1 only audio; 2 only video
    newStreamType = 0x00  // 0 main; 1 sub (when controlInstr==1)
  } = options;

  const body = Buffer.alloc(4);
  body.writeUInt8(logicalChannel & 0xff, 0);
  body.writeUInt8(controlInstr & 0xff,    1);
  body.writeUInt8(closeType & 0xff,       2);
  body.writeUInt8(newStreamType & 0xff,   3);

  return buildJt808Packet(0x9102, deviceId, serialNo, body);
}

// As per JT1078 5.5.3 - Real-time audio and video transmission status notification
// Message ID: 0x9105
// Table 20: Byte 0 = Logical channel number, Byte 1 = Packet loss rate (multiplied by 100)
function build9105StatusNotification(deviceId, serialNo, logicalChannel, packetLossRate) {
  // packetLossRate should be 0-100 (representing 0% to 100% after multiplying by 100)
  const body = Buffer.alloc(2);
  body.writeUInt8(logicalChannel & 0xff, 0);
  body.writeUInt8(Math.min(100, Math.max(0, Math.round(packetLossRate * 100))) & 0xff, 1);
  
  return buildJt808Packet(0x9105, deviceId, serialNo, body);
}

// -------------------- STREAM FILE CLEANUP --------------------
// channel: 1 | 2 = clean that channel only; null | undefined = clean entire device directory (use before starting streams)
function cleanupStreamFiles(deviceId, channel) {
  try {
    if (!deviceId || String(deviceId).includes('..')) return;
    const streamDir = path.join(__dirname, 'streams', deviceId);
    if (!fs.existsSync(streamDir)) {
      return;
    }

    // Full device cleanup (nuclear): remove directory and recreate empty
    if (channel == null) {
      fs.rmSync(streamDir, { recursive: true, force: true });
      fs.mkdirSync(streamDir, { recursive: true });
      console.log(`[${deviceId}] Cleaned all stream files (full device cleanup)`);
      return;
    }

    const m3u8File = channel === 1 ? 'stream_ch1.m3u8' : 'stream_ch2.m3u8';
    const segmentPattern = channel === 1 ? /^segment_ch1_\d+\.ts$/ : /^segment_ch2_\d+\.ts$/;

    const m3u8Path = path.join(streamDir, m3u8File);
    if (fs.existsSync(m3u8Path)) {
      fs.unlinkSync(m3u8Path);
      console.log(`[${deviceId}] Deleted stream file: ${m3u8File}`);
    }

    const files = fs.readdirSync(streamDir);
    let deletedCount = 0;
    files.forEach(file => {
      if (segmentPattern.test(file)) {
        try {
          fs.unlinkSync(path.join(streamDir, file));
          deletedCount++;
        } catch (err) {
          // Ignore errors deleting individual segments
        }
      }
    });

    if (deletedCount > 0) {
      console.log(`[${deviceId}] Deleted ${deletedCount} segment files for channel ${channel}`);
    }

    const remainingFiles = fs.readdirSync(streamDir);
    if (remainingFiles.length === 0) {
      fs.rmdirSync(streamDir);
      console.log(`[${deviceId}] Removed empty stream directory`);
    }
  } catch (err) {
    console.error(`[${deviceId}] Error cleaning up stream files for channel ${channel}:`, err.message);
  }
}

function cleanupAllStreamFiles(deviceId) {
  try {
    const streamDir = path.join(__dirname, 'streams', deviceId);
    if (!fs.existsSync(streamDir)) {
      return; // Directory doesn't exist, nothing to clean
    }
    
    // Delete all m3u8 and ts files in the directory
    const files = fs.readdirSync(streamDir);
    let deletedCount = 0;
    files.forEach(file => {
      if (file.endsWith('.m3u8') || file.endsWith('.ts')) {
        try {
          fs.unlinkSync(path.join(streamDir, file));
          deletedCount++;
        } catch (err) {
          // Ignore errors deleting individual files
        }
      }
    });
    
    if (deletedCount > 0) {
      console.log(`[${deviceId}] Deleted ${deletedCount} stream files`);
    }
    
    // Remove directory if empty
    const remainingFiles = fs.readdirSync(streamDir);
    if (remainingFiles.length === 0) {
      fs.rmdirSync(streamDir);
      console.log(`[${deviceId}] Removed empty stream directory`);
    }
  } catch (err) {
    console.error(`[${deviceId}] Error cleaning up all stream files:`, err.message);
  }
}

// -------------------- WEBRTC STREAMER --------------------
// Spawns FFmpeg to read raw H.264 from stdin and pipe to local RTP port for Mediasoup
// opts.simulate === true: use lavfi testsrc (no device) so client can verify pipeline
async function startWebRtcStreamer(deviceId, channel, opts = {}) {
  const logicalChannel = Number(channel) || 1;
  const isSimulate = opts && opts.simulate === true;
  // Starting streamer
  if (!isSimulate) {
    const ctx = getDeviceContext(deviceId);
    // Real stream: expect JT1078 on TCP/UDP port MEDIA_UDP_PORT after 0x9101
  }

  // Initialize map for this device if needed
  if (!videoStreams.has(deviceId)) {
    videoStreams.set(deviceId, new Map());
  }
  const deviceStreams = videoStreams.get(deviceId);

  // Check if already running
  const existingFfmpeg = deviceStreams.get(logicalChannel);
  // Check existence of producers
  const videoProducerKey = `${deviceId}_${logicalChannel}_video`;
  const existingVideoProducer = mediasoupService.producers.get(videoProducerKey);

  if (existingFfmpeg && !existingFfmpeg.killed && existingVideoProducer) {
    // Streamer already active
    return;
  }

  // Kill existing FFmpeg for this channel if any (partial state or restart)
  if (existingFfmpeg) {
    try { existingFfmpeg.kill('SIGKILL'); } catch (e) {}
  }

  // Create VIDEO producer transport in Mediasoup
  let videoTransportInfo;
  try {
    videoTransportInfo = await mediasoupService.createFfmpegProducer(deviceId, logicalChannel, 'video');
  } catch (err) {
    console.error(`[${deviceId}] Failed to create Mediasoup VIDEO producer:`, err);
    return;
  }
  const { port: videoPort, ssrc: videoSsrc } = videoTransportInfo;

  // Create AUDIO producer transport in Mediasoup
  let audioTransportInfo;
  try {
    audioTransportInfo = await mediasoupService.createFfmpegProducer(deviceId, logicalChannel, 'audio');
  } catch (err) {
    console.error(`[${deviceId}] Failed to create Mediasoup AUDIO producer:`, err);
  }
  const audioPort = audioTransportInfo ? audioTransportInfo.port : 0;
  const audioSsrc = audioTransportInfo ? audioTransportInfo.ssrc : 0;

  // Simulate mode: test pattern -> RTP so client can verify video path without a device
  if (isSimulate) {
    const simArgs = [
      '-loglevel', 'warning',
      '-f', 'lavfi', '-i', `testsrc=size=640x480:rate=15`,
      '-f', 'lavfi', '-i', 'anullsrc=r=8000:cl=mono',
      '-map', '0:v', '-c:v', 'libx264', '-preset', 'ultrafast', '-tune', 'zerolatency',
      '-pix_fmt', 'yuv420p', '-g', '30', '-profile:v', 'baseline', '-level', '4.2',
      '-force_key_frames', 'expr:eq(n,0)',  // First frame is keyframe so browser can decode immediately
      '-f', 'rtp', '-payload_type', '96', '-ssrc', videoSsrc.toString(),
      `rtp://127.0.0.1:${videoPort}`
    ];
    if (audioPort > 0) {
      simArgs.push(
        '-map', '1:a', '-c:a', 'libopus', '-ar', '48000', '-ac', '2',
        '-f', 'rtp', '-payload_type', '111', '-ssrc', audioSsrc.toString(),
        `rtp://127.0.0.1:${audioPort}`
      );
    }
    const simFfmpeg = spawn('ffmpeg', simArgs, { stdio: ['ignore', 'ignore', 'pipe'] });
    simFfmpeg._stderrLineCount = 0;
    simFfmpeg.stderr.on('data', (d) => {
      const log = d.toString();
      const lines = log.split(/\r?\n/).filter(Boolean);
      for (const line of lines) {
        simFfmpeg._stderrLineCount++;
        if (simFfmpeg._stderrLineCount <= 15 || line.includes('frame=') || line.includes('error')) {
          console.warn(`[FFmpeg-SIM:${deviceId}:ch${logicalChannel}] ${line.trim().slice(0, 120)}`);
        }
      }
    });
    simFfmpeg.on('error', (err) => console.error(`[FFmpeg-SIM:${deviceId}:ch${logicalChannel}]`, err.message));
    simFfmpeg.on('close', (code) => console.log(`[FFmpeg-SIM:${deviceId}:ch${logicalChannel}] Exited ${code}`));
    deviceStreams.set(logicalChannel, simFfmpeg);
    console.log(`[${deviceId}] Simulate streamer started on ch${logicalChannel} (Video:${videoPort}, Audio:${audioPort}) - test pattern`);
    // Diagnostic: after 5s log video producer stats for simulate too
    const simStatsKey = `${deviceId}_${logicalChannel}_video`;
    setTimeout(async () => {
      try {
        const producer = mediasoupService.producers.get(simStatsKey);
        if (producer && !producer.closed) {
          const stats = await producer.getStats();
          let bytes = 0;
          if (Array.isArray(stats)) {
            const rtp = stats.find(s => (s.type === 'inbound-rtp' || s.type === 'mediasoup-inbound-rtp'));
            if (rtp) bytes = rtp.bytesReceived ?? rtp.rtpBytesReceived ?? 0;
          }
          if (bytes === 0) {
            console.warn(`[${deviceId}] ch${logicalChannel} SIMULATE VIDEO producer: 0 bytes after 5s - check FFmpeg stderr for "frame="`);
          } else {
            console.log(`[${deviceId}] ch${logicalChannel} SIMULATE VIDEO producer OK: ${bytes} bytes`);
          }
        }
      } catch (e) {
        console.warn(`[${deviceId}] ch${logicalChannel} simulate producer getStats:`, e.message);
      }
    }, 5000);
    return;
  }

  // Spawn FFmpeg
  // Input: pipe:0 (Video), pipe:3 (Audio)
  // Output: RTP over UDP to local Mediasoup ports
  // Use H.264 COPY (passthrough) so we never run the decoder. If server logs show "sps_id 0 out of range" or "no frame!", the running process is an OLD build — restart with this server.js (must use -c:v copy).
  const ffmpegArgs = [
    '-loglevel', 'warning',
    '-f', 'h264',
    '-probesize', '2097152',   // 2MB — dashcam may send SPS/PPS late; wait longer before "Could not find codec parameters"
    '-analyzeduration', '5000000',  // 5s — same reason
    '-fflags', '+nobuffer+discardcorrupt',
    '-err_detect', 'ignore_err',
    '-use_wallclock_as_timestamps', '1',
    '-r', String(JT1078_HLS_FPS),
    '-thread_queue_size', '512',
    '-avioflags', 'direct',
    '-i', 'pipe:0',
    '-f', 'alaw', '-ar', '8000', '-ac', '1', '-thread_queue_size', '8192', '-i', 'pipe:3', // G.711A; 8192 avoids "Thread message queue blocking"
    '-map', '0:v',
    '-c:v', 'copy',                    // Passthrough H.264 — no decode, no "sps_id 0 out of range"; just packetize NALs to RTP
    '-bsf:v', 'dump_extra',           // Injects SPS/PPS into every keyframe so RTP/Mediasoup consumers can decode each keyframe independently
    '-f', 'rtp', '-payload_type', '96', '-ssrc', videoSsrc.toString(),
    `rtp://127.0.0.1:${videoPort}?pkt_size=1300`
  ];

  // Add Audio Output if producer created AND enabled
  if (audioPort > 0) {
      ffmpegArgs.push(
        '-map', '1:a',
        '-c:a', 'libopus',
        '-ar', '48000',
        '-ac', '2',
        '-af', `volume=${JT1078_AUDIO_RX_GAIN},aresample=async=1`, // Gain for clear playback; aresample handles sparse audio / drift
        '-f', 'rtp',
        '-payload_type', '111',
        '-ssrc', audioSsrc.toString(),
        `rtp://127.0.0.1:${audioPort}?pkt_size=1300`
      );
  }

  // FFmpeg started (no per-channel log)
  const ffmpeg = spawn('ffmpeg', ffmpegArgs, {
      stdio: ['pipe', 'ignore', 'pipe', 'pipe'] // stdin(0), stdout(1), stderr(2), pipe:3(Audio Input)
  });

  // Handle FFmpeg events
  ffmpeg.on('error', (err) => {
    console.error(`[FFmpeg-WebRTC:${deviceId}:ch${logicalChannel}] Error:`, err);
  });

  // Suppress repetitive FFmpeg stderr (decode_slice_header, decode MB errors). Log only first non-decode error per channel.
  ffmpeg._stderrStart = Date.now();
  ffmpeg.stderr.on('data', (data) => {
    const lines = data.toString().split(/\r?\n/).filter(Boolean);
    for (const line of lines) {
      const t = line.trim();
      if (t.includes('decode_slice_header') || t.includes('error while decoding MB')) continue; // skip repetitive decode errors
      const isOtherError = (t.includes('Error') || t.includes('failed') || t.includes('Could not')) && !t.includes('decode_slice_header');
      if (isOtherError && !ffmpeg._otherErrorLogged) { ffmpeg._otherErrorLogged = true; console.warn(`[${deviceId}] ch${logicalChannel} FFmpeg: ${t.slice(0, 100)}`); }
    }
  });
  ffmpeg.stderr.on('error', (err) => {
    if (err.code !== 'EPIPE' && err.code !== 'ECONNRESET') console.error(`[FFmpeg-WebRTC:${deviceId}:ch${logicalChannel}] stderr error:`, err.message);
  });

  ffmpeg._exiting = false;
  ffmpeg.on('close', (code) => {
    ffmpeg._exiting = true;
    if (ffmpeg._jitterBuffer) {
        ffmpeg._jitterBuffer.destroy();
    }
    // Per-channel summary: how many JT1078 packets made it through while FFmpeg was running
    const videoPkts = ffmpeg._debugPacketCount || 0;
    const audioPkts = ffmpeg._audioPacketCount || 0;
    const fillerWrites = ffmpeg._audioFillerWriteCount || 0;
    console.log(
      `[${deviceId}] ch${logicalChannel} FFmpeg exited (code=${code}). ` +
      `VideoPackets=${videoPkts}, AudioPackets=${audioPkts}, AudioSilenceFrames=${fillerWrites}`
    );
  });

  // Prevent ECONNRESET when FFmpeg exits from crashing Node (e.g. client closes dialog → SIGTERM)
  if (ffmpeg.stdin) {
    ffmpeg.stdin.on('error', (err) => {
      if (err.code !== 'EPIPE' && err.code !== 'ECONNRESET') console.error(`[FFmpeg-WebRTC:${deviceId}:ch${logicalChannel}] stdin error:`, err.message);
    });
  }
  
  // Store the transport info on the process object for later reference if needed
  ffmpeg._mediasoupPort = videoPort;
  ffmpeg._audioInput = ffmpeg.stdio[3];
  ffmpeg._audioSilenceByte = 0xD5; // G.711A silence
  if (ffmpeg._audioInput) {
    ffmpeg._audioInput.on('error', (err) => {
      if (err.code !== 'EPIPE' && err.code !== 'ECONNRESET') console.error(`[FFmpeg-WebRTC:${deviceId}:ch${logicalChannel}] audio pipe error:`, err.message);
    });
  }

  // Store process and start time for summary (only set once per device when first channel starts)
  if (!videoStreamStartedAt.has(deviceId)) videoStreamStartedAt.set(deviceId, Date.now());
  deviceStreams.set(logicalChannel, ffmpeg);
  ffmpeg._audioDeviceId = deviceId;
  ffmpeg._audioChannel = logicalChannel;

  // Producer/audio stats: no per-channel logs (summary is Video ON/OFF)

  // SILENCE FILLER: When JT1078_AUDIO_SILENCE_ENABLED=1 (default), inject G.711 silence when no device audio
  // so the pipeline stays alive. Use 20ms (160-byte) chunks every 20ms when silent to avoid "stuck CD" discrete noise.
  ffmpeg._lastAudioTime = Date.now();
  ffmpeg._audioPacketCount = 0;
  ffmpeg._audioBuffer = Buffer.alloc(0); // for frame-aligned writes when JT1078_AUDIO_FRAME_SIZE > 0

  const frameSize = JT1078_AUDIO_FRAME_SIZE > 0 ? JT1078_AUDIO_FRAME_SIZE : 160;
  const silenceInterval = setInterval(() => {
      if (ffmpeg.killed || ffmpeg.exitCode !== null) {
          clearInterval(silenceInterval);
          return;
      }
      if (!JT1078_AUDIO_SILENCE_ENABLED) return; // No filler: true silence when no device audio
      const now = Date.now();
      if (now - ffmpeg._lastAudioTime > 200) {
          // 8kHz G.711: 20ms = 160 bytes per frame; inject one frame per tick for smooth silence (no big bursts)
          const silenceByte = ffmpeg._audioSilenceByte != null ? ffmpeg._audioSilenceByte : 0xFF;
          const silenceFrame = Buffer.alloc(frameSize, silenceByte);
          try {
              if (ffmpeg._audioInput && !ffmpeg._audioInput.destroyed && ffmpeg._audioInput.writable) {
                  ffmpeg._audioInput.write(silenceFrame);
                  if (ffmpeg._audioDeviceId) ffmpeg._audioFillerWriteCount = (ffmpeg._audioFillerWriteCount || 0) + 1;
              }
          } catch (e) {
              // Ignore write errors
          }
      }
  }, 20); // 20ms cadence = smooth stream, avoids discrete "stuck" pattern

  ffmpeg.on('close', () => {
      clearInterval(silenceInterval);
  });
}

// -------------------- HLS STREAMER (Per Channel) --------------------
// Hybrid HLS: H.264 + G.711A (alaw) in → HLS (H.264 + AAC) out. 1s segments.
// Note: In git commit ddeccdc only WebRTC was started from /video/start; HLS was video-only and unused. We now start both; HLS is video+audio unless JT1078_HLS_VIDEO_ONLY=1.
function startHlsStreamer(deviceId, channel) {
  if (!hlsStreams.has(deviceId)) {
    hlsStreams.set(deviceId, new Map());
  }
  const deviceHls = hlsStreams.get(deviceId);
  if (deviceHls.has(channel)) {
    const existing = deviceHls.get(channel);
    if (existing && !existing.killed) return;
    cleanupStreamFiles(deviceId, channel);
  }

  const streamDir = path.join(__dirname, 'streams', deviceId);
  fs.mkdirSync(streamDir, { recursive: true });
  cleanupStreamFiles(deviceId, channel);
  fs.mkdirSync(streamDir, { recursive: true }); // cleanupStreamFiles may remove dir when empty; ensure it exists for FFmpeg output

  // Create separate m3u8 file for each channel
  const m3u8File = channel === 1 ? 'stream_ch1.m3u8' : 'stream_ch2.m3u8';
  const segmentPattern = channel === 1 ? 'segment_ch1_%03d.ts' : 'segment_ch2_%03d.ts';

  const cameraName = channel === 1 ? 'Road' : 'Cabin';
  const scaleHeight = JT1078_HLS_SCALE_HEIGHT ? String(JT1078_HLS_SCALE_HEIGHT).replace(/\s/g, '') : '';
  // Adaptive: bitrate, segment duration from incoming packet speed and quality (getAdaptiveHlsParams)
  const adaptive = getAdaptiveHlsParams(deviceId, channel);
  let channelBitrate = adaptive.bitrate;
  let channelMaxrate = adaptive.maxrate;
  let channelBufsize = adaptive.bufsize;
  const hlsTimeSec = adaptive.hlsTimeSec;
  const qualityLabel = getAdaptiveQuality(deviceId);
  console.log(`[${deviceId}] ch${channel} HLS adaptive: ${qualityLabel} → ${channelBitrate}, ${hlsTimeSec}s segments, I-frame ${adaptive.iframeIntervalMs}ms`);

  // HLS: JT1078_HLS_VIDEO_ONLY=1 uses video-only (like ddeccdc) — video loads under packet loss, no HLS audio.
  // Otherwise: video+audio muxed. JT1078_HLS_RECODE=1: decode+re-encode to fix black video.
  const videoOnly = JT1078_HLS_VIDEO_ONLY;
  // Fast probe (smaller buffers) so first segment starts sooner under packet loss; set JT1078_FAST_PROBE=0 for slow/probe-heavy links
  const probesize = JT1078_FAST_PROBE ? 128000 : 2097152;
  const analyzeduration = JT1078_FAST_PROBE ? 500000 : 5000000;
  const videoInput = [
    '-loglevel', 'warning',
    '-f', 'h264',
    '-probesize', String(probesize),
    '-analyzeduration', String(analyzeduration),
    '-fflags', JT1078_HLS_DISCARD_CORRUPT ? '+nobuffer+genpts+discardcorrupt' : '+nobuffer+genpts',
    '-err_detect', 'ignore_err',
    '-use_wallclock_as_timestamps', '1',
    '-avoid_negative_ts', 'make_zero',
    '-r', String(JT1078_HLS_FPS),
    '-thread_queue_size', '512',
  ];
  if (JT1078_HLS_RECODE) {
    videoInput.push('-ec', '1');  // Error concealment when decoding corrupted H.264 (helps black video)
  }
  videoInput.push('-i', 'pipe:0');
  // With recode: keyframe every segment so HLS segments cut cleanly. Align keyframes to segment boundaries to avoid corrupt segment edges (fragParsingError).
  const keyframeInterval = Math.max(10, JT1078_HLS_FPS * Math.ceil(hlsTimeSec));
  const videoOut = JT1078_HLS_RECODE
    ? [
        ...(scaleHeight ? ['-vf', `scale=-2:${scaleHeight}`] : []),
        '-c:v', 'libx264', '-preset', JT1078_X264_PRESET, '-tune', 'zerolatency', '-profile:v', 'baseline', '-pix_fmt', 'yuv420p',
        '-threads', '0',
        '-g', String(keyframeInterval), '-keyint_min', String(keyframeInterval),
        '-force_key_frames', `expr:gte(t,n_forced*${hlsTimeSec})`,
        '-b:v', channelBitrate, '-maxrate', channelMaxrate, '-bufsize', channelBufsize
      ]
    : ['-c:v', 'copy', '-bsf:v', 'dump_extra'];
  const hlsCommon = [
    '-hls_time', String(hlsTimeSec),
    '-hls_list_size', '0',
    '-hls_flags', 'delete_segments+independent_segments+append_list+program_date_time+omit_endlist',
    '-hls_delete_threshold', '3',
    '-hls_wrap', '0',
    '-strftime', '0',
    '-hls_segment_type', 'mpegts',
    '-hls_segment_filename', path.join(streamDir, segmentPattern),
    '-start_number', '0',
    '-hls_allow_cache', '0',
    path.join(streamDir, m3u8File)
  ];
  const ffmpegArgs = videoOnly
    ? [...videoInput, ...videoOut, '-vsync', '0', '-an', '-f', 'hls', ...hlsCommon]
    : [
        ...videoInput,
        '-f', 'alaw', '-ar', '8000', '-ac', '1', '-thread_queue_size', '8192', '-i', 'pipe:3',
        '-map', '0:v', '-map', '1:a',
        ...videoOut,
        '-c:a', 'aac', '-b:a', '64k', '-ar', '48000', '-ac', '1',
        '-af', `volume=${JT1078_AUDIO_RX_GAIN},aresample=async=1`,
        '-max_muxing_queue_size', '1024',
        '-vsync', '0',
        '-f', 'hls',
        ...hlsCommon
      ];
  const ffmpeg = spawn('ffmpeg', ffmpegArgs, {
    stdio: videoOnly ? ['pipe', 'pipe', 'pipe'] : ['pipe', 'pipe', 'pipe', 'pipe']
  });

  ffmpeg._audioInput = videoOnly ? null : ffmpeg.stdio[3];
  ffmpeg._audioSilenceByte = 0xD5;
  ffmpeg._audioDeviceId = deviceId;
  ffmpeg._audioChannel = channel;
  ffmpeg._lastAudioTime = 0;
  ffmpeg._audioPacketCount = 0;
  ffmpeg._audioBuffer = Buffer.alloc(0);
  ffmpeg._videoBytesWritten = 0;
  ffmpeg._videoOnly = videoOnly;
  console.log(`[${deviceId}] ch${channel} HLS: started ${videoOnly ? 'video-only (like ddeccdc)' : 'with audio+video'}`);
  if (ffmpeg._audioInput) {
    ffmpeg._audioInput.on('error', (err) => {
      if (err.code !== 'EPIPE' && err.code !== 'ECONNRESET') console.error(`[FFmpeg-HLS:${deviceId}:ch${channel}] audio pipe error:`, err.message);
    });
  }
  const frameSize = JT1078_AUDIO_FRAME_SIZE > 0 ? JT1078_AUDIO_FRAME_SIZE : 160;
  // Inject silence when no device audio for 200ms so FFmpeg muxer does not block (fixes "waiting for stream"). Use JT1078_HLS_SILENCE_IF_NO_AUDIO=0 to disable.
  const hlsSilenceInterval = videoOnly ? null : setInterval(() => {
    if (ffmpeg.killed || ffmpeg.exitCode !== null) { clearInterval(hlsSilenceInterval); return; }
    if (!JT1078_HLS_SILENCE_IF_NO_AUDIO && !JT1078_AUDIO_SILENCE_ENABLED) return;
    if (Date.now() - ffmpeg._lastAudioTime > 200) {
      try {
        if (ffmpeg._audioInput && !ffmpeg._audioInput.destroyed && ffmpeg._audioInput.writable)
          ffmpeg._audioInput.write(Buffer.alloc(frameSize, ffmpeg._audioSilenceByte != null ? ffmpeg._audioSilenceByte : 0xD5));
      } catch (e) { /* ignore */ }
    }
  }, 20);

  ffmpeg.on('error', (err) => {
    if (err.code === 'ENOENT') {
      console.error(`❌ FFmpeg not found! Install with: sudo apt-get install ffmpeg`);
    } else {
      console.error(`[${deviceId}] ${cameraName} camera FFmpeg error (channel ${channel}): ${err.message}`);
    }
    cleanupStreamFiles(deviceId, channel);
    deviceHls.delete(channel);
    if (deviceHls.size === 0) hlsStreams.delete(deviceId);
  });
  
  // Track bytes written to FFmpeg (reduced logging); also for A/V diagnostic
  let ffmpegBytesWritten = 0;
  ffmpeg._videoBytesWritten = 0;
  let ffmpegFirstWriteLogged = false;
  const originalStdinWrite = ffmpeg.stdin.write.bind(ffmpeg.stdin);
  ffmpeg.stdin.write = function(chunk) {
    ffmpegBytesWritten += chunk.length;
    ffmpeg._videoBytesWritten = ffmpegBytesWritten;
    if (!ffmpegFirstWriteLogged && chunk.length > 0) {
      ffmpegFirstWriteLogged = true;
      console.log(`[${deviceId}] ch${channel} HLS FFmpeg: first video write ${chunk.length} bytes (audio will be fed separately)`);
    }
    return originalStdinWrite(chunk);
  };
  // Periodic A/V diagnostic: HLS player needs both streams in sync to play; log every 20s to verify both are fed
  const avLogInterval = setInterval(() => {
    if (ffmpeg.killed || ffmpeg.exitCode !== null) { clearInterval(avLogInterval); return; }
    const vBytes = ffmpeg._videoBytesWritten || 0;
    const aPkts = typeof ffmpeg._audioPacketCount === 'number' ? ffmpeg._audioPacketCount : 0;
    console.log(`[${deviceId}] ch${channel} HLS A/V: videoBytes=${vBytes} audioPkts=${aPkts} (both must be >0 for playback)`);
  }, 20000);
  
  ffmpeg.stderr.on('data', (data) => {
    const log = data.toString();
    const lines = log.split('\n').filter(l => l.trim());
    lines.forEach(line => {
      const lower = line.toLowerCase();
      const isCritical = lower.includes('invalid data') || lower.includes('could not find codec') || lower.includes('could not write header');
      // Suppress decode/cabac spam (TCP can still have device-side gaps → decode errors; skip so logs stay clean)
      if (lower.includes('error while decoding mb') || lower.includes('corrupt decoded frame') || lower.includes('cabac decode')) return;
      if (isCritical) console.error(`CRITICAL FFmpeg[${deviceId}:ch${channel}] ${line.trim()}`);
    });
  });

  ffmpeg.on('close', (code, signal) => {
    clearInterval(hlsSilenceInterval);
    clearInterval(avLogInterval);
    if (code !== 0) {
      console.error(`[${deviceId}] ${cameraName} camera FFmpeg (channel ${channel}) stopped with code ${code}, signal=${signal}`);
    }
    // Clear the monitoring interval
    if (checkInterval) {
      clearInterval(checkInterval);
      checkInterval = null;
    }
    deviceHls.delete(channel);
    if (deviceHls.size === 0) hlsStreams.delete(deviceId);
    // Delay cleanup so clients can still fetch last segments (avoids instant 404 on segment requests)
    const CLEANUP_DELAY_MS = 25000;
    setTimeout(() => {
      const current = hlsStreams.get(deviceId)?.get(channel);
      if (!current || current.killed) cleanupStreamFiles(deviceId, channel);
    }, CLEANUP_DELAY_MS);
    // Single auto-restart on crash (e.g. decode errors from packet loss) so stream can recover
    if (code !== 0 && !ffmpeg._exiting) {
      const key = `${deviceId}:${channel}`;
      const restarts = hlsRestartCount.get(key) || 0;
      if (restarts < 1) {
        hlsRestartCount.set(key, restarts + 1);
        console.log(`[${deviceId}] ${cameraName} camera HLS will auto-restart once in 2s (channel ${channel})`);
        setTimeout(() => startHlsStreamer(deviceId, channel), 2000);
      }
    }
  });

  ffmpeg.stdin.on('error', (err) => {
    console.error(`[${deviceId}] ${cameraName} camera FFmpeg stdin error:`, err.message);
  });

  ffmpeg._jitterBuffer = new JitterBuffer(ffmpeg, deviceId, channel);
  deviceHls.set(channel, ffmpeg);
  
  // Min size to list a segment (avoids corrupt/tiny first segment → black video). Adaptive: after 20s allow 8KB so we can go live under packet loss.
  const MIN_SEGMENT_BYTES = 16 * 1024; // 16KB normal (Road ch1)
  const MIN_SEGMENT_BYTES_FALLBACK = 8 * 1024; // 8KB after 20s without ready (ch1)
  const MIN_SEGMENT_BYTES_CH2 = 8 * 1024; // 8KB from start for Cabin (ch2) so stream ready sooner under packet loss
  const FALLBACK_AFTER_MS = 20000;
  const streamStartTime = Date.now();
  function filterSegmentsBySize(segments, minBytes) {
    const threshold = minBytes ?? MIN_SEGMENT_BYTES;
    return segments.filter(seg => {
      try {
        return fs.statSync(path.join(streamDir, seg)).size >= threshold;
      } catch (e) {
        return false;
      }
    });
  }
  // Never start playlist without segment 000 (contains keyframe). Listing 001 first → P-frames only → black video.
  function canPublishPlaylist(sortedSegments, validSegments) {
    if (!sortedSegments.length || !validSegments.length) return false;
    const firstName = sortedSegments[0];
    const firstNum = parseInt(firstName.match(/\d+/)?.[0] || '0');
    return firstNum === 0 && validSegments.includes(firstName);
  }
  // Only list segments that are "stable" (closed by FFmpeg). Drop the last segment if modified within SEGMENT_STABLE_MS so client never gets a partial file.
  const SEGMENT_STABLE_MS = Math.max(600, Math.round(hlsTimeSec * 0.8 * 1000)); // ~0.8 segment duration
  function getStableSegments(validSegments) {
    if (!validSegments.length) return validSegments;
    const lastSeg = validSegments[validSegments.length - 1];
    try {
      const segPath = path.join(streamDir, lastSeg);
      const stat = fs.statSync(segPath);
      const mtime = stat.mtimeMs != null ? stat.mtimeMs : stat.mtime.getTime();
      if (Date.now() - mtime < SEGMENT_STABLE_MS) return validSegments.slice(0, -1);
    } catch (e) { /* ignore */ }
    return validSegments;
  }
  const hlsTargetDuration = Math.max(2, Math.ceil(hlsTimeSec));
  const hlsExtInfDuration = Math.min(10, hlsTimeSec).toFixed(1);
  // More segments in playlist = more for client to buffer (reduces stalling under packet loss)
  const HLS_PLAYLIST_SEGMENTS = 35;

  // Monitor for first segment creation and continuously update playlist for channel 2
  const m3u8Path = path.join(streamDir, m3u8File);
  let checkCount = 0;
  let lastSegmentCount = 0;
  let streamReadyLogged = false;
  // Check every 1 second for channel 2 (to keep playlist updated), 2 seconds for channel 1
  const checkIntervalMs = channel === 2 ? 1000 : 2000;
  let checkInterval = setInterval(() => {
    // Stop checking if FFmpeg is killed
    if (ffmpeg.killed) {
      clearInterval(checkInterval);
      checkInterval = null;
      return;
    }
    
    checkCount++;
    (function () {
      const elapsed = Date.now() - streamStartTime;
      // Cabin (ch2): 8KB from start so stream ready sooner under packet loss; Road (ch1): 16KB then 8KB after 20s
      const effectiveMinBytes = channel === 2
        ? MIN_SEGMENT_BYTES_CH2
        : (elapsed >= FALLBACK_AFTER_MS ? MIN_SEGMENT_BYTES_FALLBACK : MIN_SEGMENT_BYTES);
      let content = '';
      let stats = { size: 0 };
      if (fs.existsSync(m3u8Path)) {
        stats = fs.statSync(m3u8Path);
        content = fs.readFileSync(m3u8Path, 'utf8');
      }
      // FFmpeg HLS writes to .m3u8.tmp then renames; use .tmp content when main is empty
      if ((!content || stats.size === 0) && fs.existsSync(m3u8Path + '.tmp')) {
        const tmpStats = fs.statSync(m3u8Path + '.tmp');
        if (tmpStats.size > 0) {
          content = fs.readFileSync(m3u8Path + '.tmp', 'utf8');
          stats = tmpStats;
        }
      }
      // When m3u8 doesn't exist yet, create it from segment files if any (FFmpeg may delay first write under packet loss)
      // Only list segments >= MIN_SEGMENT_BYTES so we don't advertise a tiny/corrupt first segment (black video + fragParsingError)
      if (!content && (channel === 1 || channel === 2)) {
        try {
          const segmentPattern = channel === 1 ? 'segment_ch1_*.ts' : 'segment_ch2_*.ts';
          const segmentFiles = fs.readdirSync(streamDir).filter(f => f.match(new RegExp(segmentPattern.replace('*', '\\d+'))));
          if (segmentFiles.length > 0) {
            const sortedSegments = segmentFiles.sort((a, b) => {
              const numA = parseInt(a.match(/\d+/)?.[0] || '0');
              const numB = parseInt(b.match(/\d+/)?.[0] || '0');
              return numA - numB;
            });
            const validSegments = filterSegmentsBySize(sortedSegments, effectiveMinBytes);
            if (canPublishPlaylist(sortedSegments, validSegments)) {
              const stableSegments = getStableSegments(validSegments);
              const segmentsToInclude = (stableSegments.length > 0 ? stableSegments : validSegments).slice(-HLS_PLAYLIST_SEGMENTS);
              const firstSegmentNum = parseInt(segmentsToInclude[0].match(/\d+/)?.[0] || '0');
              let playlist = '#EXTM3U\n';
              playlist += '#EXT-X-VERSION:3\n';
              playlist += `#EXT-X-TARGETDURATION:${hlsTargetDuration}\n`;
              playlist += `#EXT-X-MEDIA-SEQUENCE:${firstSegmentNum}\n`;
              segmentsToInclude.forEach(seg => {
                playlist += `#EXTINF:${hlsExtInfDuration},\n`;
                playlist += `${seg}\n`;
              });
              fs.writeFileSync(m3u8Path, playlist, 'utf8');
              lastSegmentCount = sortedSegments.length;
              content = playlist;
              if (!streamReadyLogged) {
                if (effectiveMinBytes === MIN_SEGMENT_BYTES_FALLBACK) {
                  console.log(`[${deviceId}] ${cameraName} camera HLS stream ready (adaptive 8KB min after ${Math.round(elapsed / 1000)}s)`);
                } else {
                  console.log(`[${deviceId}] ${cameraName} camera HLS stream ready: ${m3u8File} (playlist from ${validSegments.length} segments, 000 valid — muxed A+V)`);
                }
                streamReadyLogged = true;
              }
            }
          }
        } catch (err) {
          // Silent - dir might not exist yet
        }
      }
      if (!content) return;
      try {
        if (content.includes('#EXTM3U') && content.includes('.ts')) {
          if (!streamReadyLogged) {
            console.log(`[${deviceId}] ${cameraName} camera HLS stream ready: ${m3u8File}`);
            streamReadyLogged = true;
          }
          // Keep interval running for both channels to continuously update playlist (faster than FFmpeg)
          // This reduces lag by ensuring playlist is always up-to-date
          // Continue to update playlist even after ready
          if (channel === 1 || channel === 2) {
            const segmentPattern = channel === 1 ? 'segment_ch1_*.ts' : 'segment_ch2_*.ts';
            const segmentFiles = fs.readdirSync(streamDir).filter(f => f.match(new RegExp(segmentPattern.replace('*', '\\d+'))));
            
            if (segmentFiles.length > 0) {
              try {
                const sortedSegments = segmentFiles.sort((a, b) => {
                  const numA = parseInt(a.match(/\d+/)?.[0] || '0');
                  const numB = parseInt(b.match(/\d+/)?.[0] || '0');
                  return numA - numB;
                });
                const validSegments = filterSegmentsBySize(sortedSegments, effectiveMinBytes);
                if (canPublishPlaylist(sortedSegments, validSegments)) {
                  const stableSegments = getStableSegments(validSegments);
                  const segmentsToInclude = (stableSegments.length > 0 ? stableSegments : validSegments).slice(-HLS_PLAYLIST_SEGMENTS);
                  const firstSegmentNum = parseInt(segmentsToInclude[0].match(/\d+/)?.[0] || '0');
                  if (sortedSegments.length !== lastSegmentCount || !content.includes(segmentsToInclude[segmentsToInclude.length - 1])) {
                    let playlist = '#EXTM3U\n';
                    playlist += '#EXT-X-VERSION:3\n';
                    playlist += `#EXT-X-TARGETDURATION:${hlsTargetDuration}\n`;
                    playlist += `#EXT-X-MEDIA-SEQUENCE:${firstSegmentNum}\n`;
                    segmentsToInclude.forEach(seg => {
                      playlist += `#EXTINF:${hlsExtInfDuration},\n`;
                      playlist += `${seg}\n`;
                    });
                    fs.writeFileSync(m3u8Path, playlist, 'utf8');
                    lastSegmentCount = sortedSegments.length;
                  }
                }
              } catch (err) {
                // Silent - minor errors during update
              }
            }
          }
        } else {
          // For both channels, manually update playlist if segments exist
          if (channel === 1 || channel === 2) {
            const segmentPattern = channel === 1 ? 'segment_ch1_*.ts' : 'segment_ch2_*.ts';
            const segmentFiles = fs.readdirSync(streamDir).filter(f => f.match(new RegExp(segmentPattern.replace('*', '\\d+'))));
            
            if (segmentFiles.length > 0) {
              try {
                const sortedSegments = segmentFiles.sort((a, b) => {
                  const numA = parseInt(a.match(/\d+/)?.[0] || '0');
                  const numB = parseInt(b.match(/\d+/)?.[0] || '0');
                  return numA - numB;
                });
                const validSegments = filterSegmentsBySize(sortedSegments, effectiveMinBytes);
                if (canPublishPlaylist(sortedSegments, validSegments)) {
                  const stableSegments = getStableSegments(validSegments);
                  const segmentsToInclude = (stableSegments.length > 0 ? stableSegments : validSegments).slice(-HLS_PLAYLIST_SEGMENTS);
                  const firstSegmentNum = parseInt(segmentsToInclude[0].match(/\d+/)?.[0] || '0');
                  let playlist = '#EXTM3U\n';
                  playlist += '#EXT-X-VERSION:3\n';
                  playlist += `#EXT-X-TARGETDURATION:${hlsTargetDuration}\n`;
                  playlist += `#EXT-X-MEDIA-SEQUENCE:${firstSegmentNum}\n`;
                  segmentsToInclude.forEach(seg => {
                    playlist += `#EXTINF:${hlsExtInfDuration},\n`;
                    playlist += `${seg}\n`;
                  });
                  fs.writeFileSync(m3u8Path, playlist, 'utf8');
                  lastSegmentCount = sortedSegments.length;
                }
              } catch (err) {
                // Silent - minor errors during update
              }
            }
          }
        }
      } catch (err) {
        // Silent - file might be locked
      }
    })();
    // Only log if FFmpeg has been killed and we never got content
    if (!fs.existsSync(m3u8Path) && !fs.existsSync(m3u8Path + '.tmp') && ffmpeg && ffmpeg.killed && checkCount === 60) {
      console.error(`[${deviceId}] ${cameraName} camera FFmpeg has been killed!`);
    }
  }, checkIntervalMs);
  
  // Log after 60s if still not ready; do not clear interval so we keep checking and can create m3u8 when first segment appears
  setTimeout(() => {
    if (!fs.existsSync(m3u8Path) && ffmpeg && !ffmpeg.killed && !streamReadyLogged) {
      const vBytes = ffmpeg._videoBytesWritten || 0;
      const aPkts = typeof ffmpeg._audioPacketCount === 'number' ? ffmpeg._audioPacketCount : 0;
      console.warn(
        `[${deviceId}] ${cameraName} camera HLS stream not ready after 60s: ${m3u8File} does not exist ` +
        `(videoBytes=${vBytes} audioPkts=${aPkts}; need keyframe + audio for first segment — will keep checking)`
      );
    }
  }, 60000);
}

function updateDeviceJt1078Context(deviceId, regInfo, remoteAddress, originalPhone) {
  const context = getDeviceContext(deviceId) || {};

  context.deviceId = deviceId;
  context.jt1078 = {
    registered:   true,
    platformId:   regInfo.platformId,
    version:      regInfo.version,
    registeredAt: new Date().toISOString(),
    remoteAddress,
    videoServer: {
      ip:          PUBLIC_IP,
      controlPort: 9300,
      mediaPort:   MEDIA_UDP_PORT,
      hlsPort:     HTTP_PORT,
      hlsUrl:      `/streams/${deviceId}`
    }
  };

  setDeviceContext(deviceId, context);

  if (originalPhone && originalPhone !== deviceId) {
    setDeviceContext(originalPhone, context);
  }
}

function handleJt1078PlatformMessage(socket, data, deviceIdHint, logStream, remoteAddress) {
  try {
    const packet = parseJt808Frame(data);
    if (!packet) {
      logToFile(logStream, `Invalid JT808 frame from ${deviceIdHint} in JT1078 handler`);
      return;
    }

    if (packet.msgId !== 0x4054) {
      return;
    }

    const regInfo = parse4054RegistrationBody(packet.body);
    if (!regInfo) {
      logToFile(logStream, `Failed to parse 0x4054 body from ${deviceIdHint}`);
      return;
    }

    const deviceId = regInfo.deviceId || packet.deviceId || deviceIdHint;

    const ackPacket = build8001AckPacket(deviceId, packet.serialNo, 0x00, 0x4054);
    socket.write(ackPacket);

    const params = [];
    if (params.length) {
      const paramsPacket = build8103ParamsPacket(deviceId, params);
      socket.write(paramsPacket);
    }

    updateDeviceJt1078Context(deviceId, regInfo, remoteAddress, deviceIdHint);
  } catch (error) {
    console.error(`handleJt1078PlatformMessage error for ${deviceIdHint}: ${error.message}`);
    logToFile(logStream, `handleJt1078PlatformMessage error for ${deviceIdHint}: ${error.message}`);
  }
}

// -------------------- TCP MEDIA SERVER (JT1078 over TCP) --------------------
// Some devices send JT1078 video over TCP instead of UDP
const tcpMediaServer = net.createServer((socket) => {
  const remote = `${socket.remoteAddress}:${socket.remotePort}`;
  // Event-only: connection (device id logged when first JT1078 packet received)

  let buffer = Buffer.alloc(0);
  let tcpPacketCount = 0;
  let deviceIdForSocket = null;

  socket.on('data', (data) => {
    // Accumulate incoming chunks (TCP is stream-based)
    buffer = Buffer.concat([buffer, data]);
    
    // Try to extract device ID as soon as we have 14 bytes (magic + SIM card number)
    // This allows us to map the socket immediately, even before we have a complete packet
    if (!deviceIdForSocket && buffer.length >= 14) {
      // Verify JT1078 magic number: 0x30 0x31 0x63 0x64
      if (buffer.readUInt32BE(0) === 0x30316364) {
        // Extract SIM card number (bytes 8-13) - Table 19
        const simBcd = buffer.subarray(8, 14);
        let deviceId = '';
        for (let i = 0; i < 6; i++) {
          const b = simBcd[i];
          deviceId += ((b >> 4) & 0x0f).toString(10);
          deviceId += (b & 0x0f).toString(10);
        }
        deviceId = deviceId.replace(/^0+/, '');
        if (deviceId) {
          deviceIdForSocket = deviceId;
          tcpMediaSockets.set(deviceId, socket);
          if (!tcpMediaDeviceLogged.has(deviceId)) { tcpMediaDeviceLogged.add(deviceId); console.log(`[${deviceId}] Media connected (JT1078 TCP)`); }
        }
      }
    }

    // Process all complete packets in the buffer
    while (buffer.length >= 30) { // Minimum JT1078 header is 30 bytes
      // Verify JT1078 magic number: 0x30 0x31 0x63 0x64
      if (buffer.readUInt32BE(0) !== 0x30316364) {
        // Invalid magic - skip one byte and try again
        buffer = buffer.slice(1);
        continue;
      }
      
      // Extract data body length (bytes 28-29) - Table 19
      const bodyLength = buffer.readUInt16BE(28);
      const totalPacketLength = 30 + bodyLength;
      
      // Wait until we have the full packet
      if (buffer.length < totalPacketLength) {
        break; // Need more data
      }
      
      // Extract complete packet
      const packet = buffer.slice(0, totalPacketLength);
      
      processJt1078Packet(packet, 'TCP', remote);
      
      // Remove processed packet from buffer
      buffer = buffer.slice(totalPacketLength);
      tcpPacketCount++;
    }
  });
  
  socket.on('error', (err) => {
    console.error(`[TCP-MEDIA] Socket error from ${remote}: ${err.message}`);
    if (deviceIdForSocket) {
      tcpMediaSockets.delete(deviceIdForSocket);
    }
  });
  
  socket.on('close', () => {
    if (deviceIdForSocket) {
      tcpMediaSockets.delete(deviceIdForSocket);
    }
  });
});

tcpMediaServer.listen(MEDIA_UDP_PORT, '0.0.0.0', () => {
  console.log(`[TCP-MEDIA:${MEDIA_UDP_PORT}] Listening for JT1078 media over TCP on port ${MEDIA_UDP_PORT}`);
});
const bitrateLog = JT1078_HLS_RECODE
  ? (JT1078_HLS_VIDEO_BITRATE_CH1 !== JT1078_HLS_VIDEO_BITRATE_CH2
    ? `recode (${JT1078_X264_PRESET}, ch1=${JT1078_HLS_VIDEO_BITRATE_CH1} ch2=${JT1078_HLS_VIDEO_BITRATE_CH2})`
    : `recode (${JT1078_X264_PRESET}, ${JT1078_HLS_VIDEO_BITRATE})`)
  : 'copy (stable)';
console.log(`[JT1078] SPS/PPS strategy: ${JT1078_SPS_PPS_STRATEGY}; Audio: G.711A (alaw); HLS: ${JT1078_HLS_TIME_EFFECTIVE}s segments, ${JT1078_HLS_FPS} FPS, fastProbe=${JT1078_FAST_PROBE}, silenceIfNoAudio=${JT1078_HLS_SILENCE_IF_NO_AUDIO}${JT1078_HLS_VIDEO_ONLY ? '; video-only' : '; video+audio'}, video=${bitrateLog}${JT1078_HLS_SCALE_HEIGHT ? `, scale=${JT1078_HLS_SCALE_HEIGHT}p` : ''}${JT1078_HLS_DISCARD_CORRUPT ? ', discardCorrupt=on' : ''}; media: TCP only; I-frame every ${JT1078_IFRAME_INTERVAL_MS}ms`);

// -------------------- JITTER BUFFER CLASS --------------------
class JitterBuffer {
  constructor(ffmpegProcess, deviceId, channel) {
    this.ffmpeg = ffmpegProcess;
    this.deviceId = deviceId;
    this.channel = channel;
    this.buffer = new Map(); // seq -> { payload, subcontract }
    this.expectedSeq = -1;
    this.maxBufferSize = 250; // Max packets to buffer (approx 5-10 seconds)
    this.maxWaitTime = typeof process.env.JT1078_FRAME_TIMEOUT_MS === 'string' ? Math.max(2000, parseInt(process.env.JT1078_FRAME_TIMEOUT_MS, 10) || 5000) : 5000; // Flush incomplete frame after 5s so we resync to next I-frame (helps under packet loss)
    this.lastProcessTime = Date.now();
    this.currentFrame = null; // { data: [], startSeq: number, createdAt: timestamp }
    this.lastFrameActivityTime = Date.now();
    this.lastIFrameRequestTime = 0;
    this.lastRestartTime = 0;
    this.cachedSPS = null;
    this.cachedPPS = null;
    this._hasSentKeyframe = false;  // After first IDR, do not prepend SPS/PPS to P-frames (avoids "sps_id 0 out of range")

    // Start periodic check for stuck frames (every 100ms)
    // This ensures incomplete frames are flushed even if no new packets arrive
    this.checkInterval = setInterval(() => this.checkExpiration(), 100);
  }
  
  restartStream(reason) {
    const now = Date.now();
    if (this.lastRestartTime && (now - this.lastRestartTime < 15000)) {
        return; // Throttle restarts (15s) so we don't reset too often; let FFmpeg recover on keyframe
    }
    this.lastRestartTime = now;
    
    console.log(`[${this.deviceId}] JitterBuffer: Restarting stream processing due to: ${reason}`);
    this._hasSentKeyframe = false;  // Next I-frame will get SPS/PPS prepended again
    this.flushFrame("Stream Restart");
    this.buffer.clear();
    this.expectedSeq = -1; // Wait for new I-Frame
  }
  
  destroy() {
    if (this.checkInterval) {
        clearInterval(this.checkInterval);
        this.checkInterval = null;
    }
    this.flushFrame("Destroy");
    this.buffer.clear();
  }

  flushFrame(reason) {
    if (this.currentFrame && this.currentFrame.data.length > 0) {
       const totalLength = this.currentFrame.data.reduce((acc, chunk) => acc + chunk.length, 0);
       const full = Buffer.concat(this.currentFrame.data, totalLength);
       const firstChunk = this.currentFrame.data[0];
       let discardNal = '?';
       if (firstChunk.length >= 5 && firstChunk[0] === 0 && firstChunk[1] === 0 && (firstChunk[2] === 1 || (firstChunk[2] === 0 && firstChunk[3] === 1))) {
         const off = firstChunk[2] === 1 ? 3 : 4;
         discardNal = firstChunk[off] & 0x1F;
       }
       // Only inject keyframe when we're discarding a complete or well-defined frame. Do NOT inject for Frame Assembly Timeout or Buffer Overflow — that frame is incomplete and would send corrupt NALs → "error while decoding MB" and freeze.
       const injectKeyframe = reason.startsWith('Sequence Reset') || reason.startsWith('New Frame') || reason.startsWith('Large Gap') || reason.startsWith('Atomic') || reason.startsWith('Stream Restart');
       if (!injectKeyframe) {
         this.currentFrame = null;
         return;
       }
       // Extract and write exactly one SPS, one PPS, one IDR from discarded frame so FFmpeg gets one clean keyframe
       // Build spsById so we can rewrite PPS if it references sps_id not in frame (fixes sps_id 0 out of range).
       const flushNals = splitAnnexBIntoNals(full);
       const flushSpsById = new Map();
       for (const n of flushNals) {
         if (n.type === 7) { const id = getSpsId(n.buf); if (id != null) flushSpsById.set(id, n.buf); }
       }
       let sentSPS = false, sentPPS = false, sentIDR = false;
       let i = 0;
       while (i < full.length - 4) {
         const isShort = full[i] === 0 && full[i + 1] === 0 && full[i + 2] === 1;
         const isLong = full.length - i >= 4 && full[i] === 0 && full[i + 1] === 0 && full[i + 2] === 0 && full[i + 3] === 1;
         const startLen = isLong ? 4 : isShort ? 3 : 0;
         if (startLen === 0) { i++; continue; }
         const nalType = full[i + startLen] & 0x1F;
         let next = i + startLen + 1;
         while (next < full.length - 3) {
           if (full[next] === 0 && full[next + 1] === 0 && (full[next + 2] === 1 || (full[next + 2] === 0 && full[next + 3] === 1))) break;
           next++;
         }
         const nalEnd = next < full.length ? next : full.length;
         const nalBuf = full.subarray(i, nalEnd);
         if (nalType === 7 && !sentSPS) {
           this.writeToFfmpeg(nalBuf);
           sentSPS = true;
           if (!this._extractedFromDiscardLogged) this._extractedFromDiscardLogged = true;
         } else if (nalType === 8 && !sentPPS) {
           this.writeToFfmpeg(paramNalToSend(nalBuf, 8, flushSpsById));
           sentPPS = true;
           if (!this._extractedFromDiscardLogged) this._extractedFromDiscardLogged = true;
         } else if (nalType === 5 && nalBuf.length >= 32 && !sentIDR) {
           // Set before write so writeToFfmpeg does not prepend SPS+PPS again (avoids duplicate param sets → "sps_id 0 out of range")
           this._hasSentKeyframe = true;
           this.writeToFfmpeg(nalBuf);
           sentIDR = true;
           if (!this._extractedFromDiscardLogged) this._extractedFromDiscardLogged = true;
         }
         i = nalEnd;
       }
       if (!this._discardWarnLogged) this._discardWarnLogged = true;
       this.currentFrame = null;
    }
  }

  // ... (push, process methods unchanged) - RESTORED BELOW
  push(seq, payload, dataType, subcontract, timestamp) {
    this.lastFrameActivityTime = Date.now();

    // 0=Atomic, 1=First, 2=Last, 3=Middle
    // Handle Sequence Wrapping/Reset
    const isFrameStart = (subcontract === 0 || subcontract === 1);
    
    if (this.buffer.size > this.maxBufferSize) {
       this.flushFrame(`Buffer Overflow (${this.buffer.size})`);
       this.buffer.clear();
       this.expectedSeq = isFrameStart ? seq : -1;
    }
    
    // 2. Handle Sequence Resets (Device Firmware Bugs)
    // If we receive Seq=0 (or very low) and it's a Frame Start, assume reset.
    // Also check for "short" resets (e.g. expected 8 -> got 0) which are not wraps.
    const isWrap = (this.expectedSeq > 0xFF00 && seq < 0x100);
    if (isFrameStart && this.expectedSeq !== -1 && seq < this.expectedSeq && !isWrap) {
       if (!this._seqResetLogged) this._seqResetLogged = true;
       this.flushFrame("Sequence Reset");
       this.buffer.clear();
       this.expectedSeq = seq;
    }

    if (subcontract === 0 || subcontract === 1) {
        // If we have a current frame building, FORCE FLUSH IT because a new one is starting
        if (this.currentFrame) {
             this.flushFrame("New Frame Start");
        }
    }
    
    // Handle Gaps: flush current frame (written leniently) and jump ahead
    if (this.expectedSeq !== -1 && seq > this.expectedSeq) {
         const gap = seq - this.expectedSeq;
         if (gap > 0 && gap < 25) {
             if (this.currentFrame) this.flushFrame(`Gap Detected (Gap: ${gap})`);
             this.expectedSeq = seq;
        } else if (gap >= 25 && isFrameStart) {
             if (this.currentFrame) this.flushFrame(`Large Gap (Gap: ${gap})`);
             this.buffer.clear();
             this.expectedSeq = seq;
         }
    }

    if (this.expectedSeq === -1) {
        if (subcontract === 0 || subcontract === 1) {
            this.expectedSeq = seq;
            if (!this._syncedLogged) this._syncedLogged = true;
        } else {
            // Wait for I-frame start
            return;
        }
    }

    // If this packet matches expected, process it
    if (seq === this.expectedSeq) {
        this.processPacket(payload, subcontract, timestamp);
        this.expectedSeq = (this.expectedSeq + 1) & 0xffff;
        
        // Check buffer for next packets
        while (this.buffer.has(this.expectedSeq)) {
            const p = this.buffer.get(this.expectedSeq);
            this.buffer.delete(this.expectedSeq);
            this.processPacket(p.payload, p.subcontract, p.timestamp);
            this.expectedSeq = (this.expectedSeq + 1) & 0xffff;
        }
    } else {
        // Buffer out-of-order
        this.buffer.set(seq, { payload, subcontract, timestamp, added: Date.now() });
    }
    
    this.checkExpiration();
  }

  processPacket(data, subcontract, timestamp) {
    if (subcontract === 0) { // Atomic
        if (this.currentFrame) this.flushFrame("Atomic Packet Interruption");
        this.writeToFfmpeg(data);
    }
    else if (subcontract === 1) { // First
        if (this.currentFrame) this.flushFrame("New First Packet");
        this.currentFrame = { data: [data], startSeq: this.expectedSeq, timestamp: timestamp, createdAt: Date.now() };
    }
    else if (subcontract === 2 || subcontract === 3) { // Last or Middle
        if (this.currentFrame) {
            this.currentFrame.data.push(data);
            
            if (subcontract === 2) { // Last
                if (!this._lastPacketLogged) this._lastPacketLogged = true;
                // Frame Complete — split into NAL units and write each in order so decoder sees SPS -> PPS -> slices
                // (writing the whole frame as one blob made writeToFfmpeg cache the entire buffer as "SPS" and caused "sps_id 0 out of range")
                const totalLength = this.currentFrame.data.reduce((acc, chunk) => acc + chunk.length, 0);
                const fullFrame = Buffer.concat(this.currentFrame.data, totalLength);
                this.writeCompletedFrameToFfmpeg(fullFrame);
                this.currentFrame = null;
            }
        } else {
            // Orphaned middle/last packet - ignore
        }
    }
  }

  // Split Annex B and write NALs. Strategy: parse | first | last | all (set JT1078_SPS_PPS_STRATEGY env).
  writeCompletedFrameToFfmpeg(fullFrame) {
    if (this.ffmpeg._exiting === true || !this.ffmpeg || this.ffmpeg.killed) return;
    const nals = [];
    let i = 0;
    while (i < fullFrame.length - 3) {
      const isShort = fullFrame[i] === 0 && fullFrame[i + 1] === 0 && fullFrame[i + 2] === 1;
      const isLong = fullFrame.length - i >= 4 && fullFrame[i] === 0 && fullFrame[i + 1] === 0 && fullFrame[i + 2] === 0 && fullFrame[i + 3] === 1;
      const startLen = isLong ? 4 : isShort ? 3 : 0;
      if (startLen === 0) { i++; continue; }
      const nalType = fullFrame[i + startLen] & 0x1F;
      let next = i + startLen + 1;
      while (next < fullFrame.length - 3) {
        if (fullFrame[next] === 0 && fullFrame[next + 1] === 0 && (fullFrame[next + 2] === 1 || (fullFrame[next + 2] === 0 && fullFrame[next + 3] === 1))) break;
        next++;
      }
      const nalEnd = next < fullFrame.length ? next : fullFrame.length;
      nals.push({ type: nalType, buf: fullFrame.subarray(i, nalEnd) });
      i = nalEnd;
    }
    let firstSliceIdx = -1;
    let firstSPS = null, firstPPS = null, lastSPS = null, lastPPS = null;
    const spsById = new Map();
    const ppsById = new Map();
    for (let k = 0; k < nals.length; k++) {
      const nal = nals[k];
      if (nal.type === 7) {
        firstSPS = firstSPS || nal.buf;
        lastSPS = nal.buf;
        const id = getSpsId(nal.buf);
        if (id != null) spsById.set(id, nal.buf);
      } else if (nal.type === 8) {
        firstPPS = firstPPS || nal.buf;
        lastPPS = nal.buf;
        const ids = getPpsIds(nal.buf);
        if (ids) ppsById.set(ids.ppsId, { buf: nal.buf, spsId: ids.spsId });
      } else if ((nal.type === 5 || nal.type === 1) && firstSliceIdx < 0) firstSliceIdx = k;
    }
    if (firstSliceIdx < 0) return;

    const strategy = JT1078_SPS_PPS_STRATEGY;
    if (strategy === 'parse') {
      const slicePpsId = getSlicePpsId(nals[firstSliceIdx].buf);
      if (slicePpsId != null && ppsById.has(slicePpsId)) {
        const pps = ppsById.get(slicePpsId);
        const spsBuf = pps.spsId != null && spsById.has(pps.spsId) ? spsById.get(pps.spsId) : null;
        if (spsBuf) {
          this.writeToFfmpeg(spsBuf, { fromCompletedFrame: true });
          this.writeToFfmpeg(paramNalToSend(pps.buf, 8, spsById), { fromCompletedFrame: true });
        } else {
          // Referenced SPS not in frame — send all param sets, rewriting PPS to reference SPS we have (fixes sps_id 0 out of range).
          for (let k = 0; k < firstSliceIdx; k++) {
            if (nals[k].type === 7 || nals[k].type === 8) this.writeToFfmpeg(paramNalToSend(nals[k].buf, nals[k].type, spsById), { fromCompletedFrame: true });
          }
        }
      } else {
        for (let k = 0; k < firstSliceIdx; k++) {
          if (nals[k].type === 7 || nals[k].type === 8) this.writeToFfmpeg(paramNalToSend(nals[k].buf, nals[k].type, spsById), { fromCompletedFrame: true });
        }
      }
    } else if (strategy === 'first') {
      if (firstSPS) this.writeToFfmpeg(firstSPS, { fromCompletedFrame: true });
      if (firstPPS) this.writeToFfmpeg(paramNalToSend(firstPPS, 8, spsById), { fromCompletedFrame: true });
    } else if (strategy === 'last') {
      if (lastSPS) this.writeToFfmpeg(lastSPS, { fromCompletedFrame: true });
      if (lastPPS) this.writeToFfmpeg(paramNalToSend(lastPPS, 8, spsById), { fromCompletedFrame: true });
    } else {
      // 'all' — send every SPS and PPS; rewrite PPS if it references SPS not in frame (fixes device SPS id=6 / PPS refs 0).
      for (let k = 0; k < firstSliceIdx; k++) {
        if (nals[k].type === 7 || nals[k].type === 8) this.writeToFfmpeg(paramNalToSend(nals[k].buf, nals[k].type, spsById), { fromCompletedFrame: true });
      }
    }
    for (let k = firstSliceIdx; k < nals.length; k++) {
      this.writeToFfmpeg(nals[k].buf, { fromCompletedFrame: true });
    }
  }

  writeToFfmpeg(data, opts) {
    const fromCompletedFrame = opts && opts.fromCompletedFrame === true;
    if (this.ffmpeg._exiting === true) return;
    if (!this.ffmpeg || this.ffmpeg.killed || !this.ffmpeg.stdin || this.ffmpeg.stdin.destroyed) return;
    try {
      let nalType = -1;
      const hasAnnexB = data.length > 4 && data[0] === 0 && data[1] === 0 && (data[2] === 1 || (data[2] === 0 && data[3] === 1));
      const off = hasAnnexB ? (data[2] === 1 ? 3 : 4) : -1;
      if (off !== -1 && data.length > off) nalType = data[off] & 0x1F;

      // Only cache this single NAL (critical: never cache a multi-NAL blob as SPS/PPS)
      if (nalType === 7) this.cachedSPS = Buffer.from(data);
      if (nalType === 8) this.cachedPPS = Buffer.from(data);

      let toWrite = data;
      // Prepend SPS+PPS before first slice only when not from a completed frame (completed frame already has SPS,PPS in order)
      if (!fromCompletedFrame && (nalType === 5 || nalType === 1)) {
        const needParams = !this._hasSentKeyframe;
        if (needParams && this.cachedSPS && this.cachedPPS) {
          toWrite = Buffer.concat([this.cachedSPS, this.cachedPPS, data]);
          if (!this._loggedPrepend) this._loggedPrepend = true;
        }
      }
      if (nalType === 5) this._hasSentKeyframe = true;  // After IDR, decoder has params; do not prepend for P-frames

      let nalStr = nalType === 7 ? 'SPS' : nalType === 8 ? 'PPS' : nalType === 5 ? 'IDR' : nalType === 1 ? 'P-Frame' : nalType !== -1 ? `NAL:${nalType}` : '?';
      if (!this._firstWriteLogged) {
        this._firstWriteLogged = true;
        // First write to FFmpeg
      }

      this.ffmpeg.stdin.write(toWrite);
    } catch (err) {
      console.error(`[${this.deviceId}] JitterBuffer Write Error: ${err.message}`);
    }
  }

  checkExpiration() {
    // Check if current frame assembly is stuck
    // Use currentFrame.createdAt to check how long THIS SPECIFIC FRAME has been building
    const now = Date.now();
    if (this.currentFrame) {
        // Use createdAt if available, otherwise fall back to global activity time
        const startTime = this.currentFrame.createdAt || this.lastFrameActivityTime;
        const age = now - startTime;
        
        if (age > this.maxWaitTime) {
            if (!this._frameTimeoutLogged) { this._frameTimeoutLogged = true; console.warn(`[${this.deviceId}] ch${this.channel} frame timeout — flushing`); }
            this.flushFrame(`Frame Assembly Timeout (Age: ${age}ms)`);
        }
    }

    if (this.buffer.size > 0) {
        for (const [seq, entry] of this.buffer.entries()) {
            if (entry.added && now - entry.added > this.maxWaitTime) {
                this.buffer.delete(seq);
            }
        }
    }
  }

  flush() {
    this.buffer.clear();
    // Do NOT reset expectedSeq here, caller sets it
  }
}

// -------------------- SHARED JT1078 PACKET PROCESSOR --------------------
// JT/T 1078-2016 §5.5.3 Table 19: payload packet format. Byte 28-29 = Data body length (WORD), byte 30+ = Data body.
// Data type (byte 15 high nibble): 0000=I, 0001=P, 0010=B, 0011=Audio frame, 0100=transparent.
function processJt1078Packet(videoPacket, protocol, sourceInfo) {
  const PAYLOAD_OFFSET = 30; // Table 19: data body starts at byte 30
  const isUDP = protocol === 'UDP';
  const packetSource = isUDP ? sourceInfo : `${sourceInfo}`;

  if (videoPacket.length < PAYLOAD_OFFSET) {
    logJt1078DropOnce(packetSource, 'packet_too_short', `len=${videoPacket.length} from ${packetSource} (need >= 30)`);
    return;
  }

  // Validate JT1078 magic number (bytes 0-3)
  if (videoPacket.readUInt32BE(0) !== 0x30316364) {
    logJt1078DropOnce(packetSource, 'invalid_magic', `from ${packetSource} hex=${videoPacket.subarray(0, 4).toString('hex')} (expected 30316364)`);
    return;
  }

  // Validate RTP version (byte 4, bits 0-1 should be 2)
  const rtpVersion = (videoPacket[4] >> 6) & 0x03;
  if (rtpVersion !== 2) {
    logJt1078DropOnce(packetSource, 'invalid_rtp_version', `from ${packetSource} version=${rtpVersion}`);
    return;
  }

  // Extract SIM card number from bytes 8-13 (BCD[6]) - Table 19
  const simBcd = videoPacket.subarray(8, 14);
  let deviceId = '';
  for (let i = 0; i < 6; i++) {
    const b = simBcd[i];
    deviceId += ((b >> 4) & 0x0f).toString(10);
    deviceId += (b & 0x0f).toString(10);
  }
  deviceId = deviceId.replace(/^0+/, '');
  
  // Track TCP media socket for this device (for sending audio back)
  if (!isUDP && protocol === 'TCP') {
    // Find the socket that sent this packet - we need to track it
    // This will be set when we receive the first packet from a device
  }

  // Extract packet fields - Table 19
  const logicalChannel = videoPacket[14];
  const dataType = (videoPacket[15] >> 4) & 0x0f;
  const dataTypeNames = {
    0: 'video I-frame',
    1: 'video P-frame',
    2: 'video B-frame',
    3: 'audio frame',
    4: 'transparent data'
  };
  const dataTypeName = dataTypeNames[dataType] || `unknown(${dataType})`;
  const packetSerial = videoPacket.readUInt16BE(6);
  // JT1078 timestamp is 8 bytes at offset 16
  let timestamp = 0;
  try {
    timestamp = videoPacket.readBigUInt64BE(16);
  } catch (e) {
    // Fallback for older Node versions or if buffer is too short (though checked above)
    timestamp = 0; 
  }
  const dataBodyLength = videoPacket.readUInt16BE(28);

  const context = getDeviceContext(deviceId);

  if (!context) {
    logJt1078DropOnce(deviceId, 'no_device_context', `deviceId=${deviceId} from ${packetSource} (device not connected on JT808 or ID mismatch)`);
    return;
  }
  if (!context.jt1078?.registered) {
    logJt1078DropOnce(deviceId, 'not_registered_jt1078', `deviceId=${deviceId} (register via 0x4054 or auth first)`);
    return;
  }

  // Log first JT1078 media received per device per protocol (verifies device sends after 0x9101)
  if (context && context.jt1078?.registered) {
    const protoKey = isUDP ? 'UDP' : 'TCP';
    if (!firstJt1078MediaLogged.has(deviceId)) firstJt1078MediaLogged.set(deviceId, new Set());
    if (!firstJt1078MediaLogged.get(deviceId).has(protoKey)) {
      firstJt1078MediaLogged.get(deviceId).add(protoKey);
      // First JT1078 media (no log)
    }
  }

  if (context && context.jt1078?.registered) {
    // JT/T 1078 Table 19: packet serial "increased by 1 for every RTP data packet delivered" (global per connection)
    // Track one global counter per device to avoid false "loss" when ch1/ch2 share one serial space
    if (!packetLossTrackers.has(deviceId)) {
      packetLossTrackers.set(deviceId, {
        global: { expected: 1, received: 0, lastSerial: -1 },
        channelsSeen: new Set()
      });
    }
    const deviceTracker = packetLossTrackers.get(deviceId);
    deviceTracker.channelsSeen.add(logicalChannel);
    const g = deviceTracker.global;

    const expectedSerial = (g.lastSerial + 1) & 0xffff;

    // Sequence reset (device restart): high serial -> low serial, not rollover
    if (packetSerial < 100 && g.lastSerial > 1000 && g.lastSerial < 0xff00) {
      g.lastSerial = packetSerial;
      g.expected = packetSerial + 1; // reset expected so 0x9105 loss is not stale
      g.received++;
    } else if (packetSerial !== expectedSerial && packetSerial !== g.lastSerial) {
      let lost = 0;
      if (packetSerial > g.lastSerial) {
        lost = (packetSerial - expectedSerial) & 0xffff;
      } else {
        const diff = (g.lastSerial - packetSerial) & 0xffff;
        if (diff < 2000) {
          lost = 0; // Late/out-of-order packet
        } else {
          lost = (0x10000 - expectedSerial) + packetSerial; // Rollover
        }
      }
      if (lost > 5000) lost = 0;
      g.expected += lost;
    }
    g.received++;
    g.lastSerial = packetSerial;

    // Process video frames (dataType 0, 1, 2) and audio frames (dataType 3)
    // Lightweight media stats: confirm whether we are actually receiving JT1078 packets per device/channel
    const statsKey = `${deviceId}_ch${logicalChannel}`;
    let stats = jt1078MediaStats.get(statsKey);
    if (!stats) {
      stats = { videoPackets: 0, audioPackets: 0, firstAt: Date.now() };
      jt1078MediaStats.set(statsKey, stats);
    }
    if (dataType === 3) stats.audioPackets++; else stats.videoPackets++;
    const totalPkts = stats.videoPackets + stats.audioPackets;
    // Log first packet and then every 500 packets to avoid log spam
    if (totalPkts === 1 || totalPkts % 500 === 0) {
      console.log(
        `[${deviceId}] ch${logicalChannel} JT1078 media via ${protocol}: ` +
        `videoPkts=${stats.videoPackets} audioPkts=${stats.audioPackets} (len=${dataBodyLength})`
      );
    }
    
    // Process both channels 1 and 2 separately
    // Channel 1 = Road camera, Channel 2 = Cabin camera
    if (logicalChannel !== 1 && logicalChannel !== 2) {
      logJt1078DropOnce(`${deviceId}_ch`, 'channel_ignored', `deviceId=${deviceId} ch=${logicalChannel} (only 1,2 supported)`);
      return;
    }

    const webrtcStreams = videoStreams.get(deviceId);
    const hlsDevice = hlsStreams.get(deviceId);
    const webrtcFfmpeg = webrtcStreams?.get(logicalChannel);
    const hlsFfmpeg = hlsDevice?.get(logicalChannel);
    const ffmpegs = [webrtcFfmpeg, hlsFfmpeg].filter(f => f && !f.killed);

    if (ffmpegs.length === 0) {
      logJt1078DropOnce(`${deviceId}_ch${logicalChannel}`, 'no_ffmpeg_for_channel', `deviceId=${deviceId} ch${logicalChannel} — call POST /video/:deviceId/start first`);
      return;
    }

    const firstFfmpeg = ffmpegs[0];
    const ffmpeg = firstFfmpeg;

    {
      // ---------------- AUDIO PROCESSING (JT/T 1078-2016 Table 19 dataType 0011 = Audio frame) ----------------
      // Data body: raw G.711. Table 19 fixed layout: length at 28-29, body at 30. Some devices use short layout for audio: length at 24-25, body at 26 (no video fields 24-27).
      if (dataType === 3) {
          const maxAudioBody = 950;
          let audioPayloadOffset = PAYLOAD_OFFSET; // 30
          let audioBodyLength = dataBodyLength;
          // Try alternate audio layout: length at 24-25, payload at 26 (Table 19 omits 24-27 for non-video)
          if (videoPacket.length >= 26) {
              const lenAt24 = videoPacket.readUInt16BE(24);
              if (lenAt24 >= 1 && lenAt24 <= maxAudioBody && videoPacket.length >= 26 + lenAt24) {
                  audioPayloadOffset = 26;
                  audioBodyLength = lenAt24;
                  if (!firstFfmpeg._audioAltLayoutLogged) {
                      firstFfmpeg._audioAltLayoutLogged = true;
                      console.log(`[${deviceId}] ch${logicalChannel} audio using short layout: length at 24-25=${lenAt24}, payload at 26`);
                  }
              }
          }
          if (audioBodyLength > maxAudioBody) {
              audioBodyLength = Math.min(audioBodyLength, videoPacket.length - audioPayloadOffset, maxAudioBody);
          } else {
              audioBodyLength = Math.min(audioBodyLength, videoPacket.length - audioPayloadOffset);
          }
          let es = videoPacket.subarray(audioPayloadOffset, audioPayloadOffset + audioBodyLength);
          if (es.length > 0) {
            const silenceByte = firstFfmpeg._audioSilenceByte != null ? firstFfmpeg._audioSilenceByte : 0xD5;
            let silenceCount = 0;
            for (let i = 0; i < es.length; i++) if (es[i] === silenceByte) silenceCount++;
            const silenceFrac = silenceCount / es.length;
            if (JT1078_AUDIO_SILENCE_GATE > 0 && silenceFrac >= JT1078_AUDIO_SILENCE_GATE) {
              es = Buffer.alloc(es.length, silenceByte);
            }
            for (const f of ffmpegs) {
              if (f._videoOnly) continue; // HLS video-only: no audio pipe
              if (!f._audioInput || f._audioInput.destroyed || !f._audioInput.writable) {
                if (!f._audioPipeWarnLogged) { f._audioPipeWarnLogged = true; console.warn(`[${deviceId}] ch${logicalChannel} audio dropped: no pipe`); }
                continue;
              }
              try {
                const align = JT1078_AUDIO_FRAME_SIZE > 0 ? JT1078_AUDIO_FRAME_SIZE : 0;
                if (align > 0) {
                  if (!f._audioBuffer) f._audioBuffer = Buffer.alloc(0);
                  f._audioBuffer = Buffer.concat([f._audioBuffer, es]);
                  while (f._audioBuffer.length >= align) {
                    const chunk = f._audioBuffer.subarray(0, align);
                    f._audioInput.write(chunk);
                    f._audioBuffer = f._audioBuffer.subarray(align);
                  }
                } else {
                  f._audioInput.write(es);
                }
                f._lastAudioTime = Date.now();
                if (typeof f._audioPacketCount === 'number') f._audioPacketCount++;
                if (!f._hasLoggedAudio) { f._hasLoggedAudio = true; console.log(`[${deviceId}] ch${logicalChannel} first audio to HLS: len=${es.length} (G.711A) — HLS needs both audio and video in sync to play`); }
              } catch (err) {
                if (err.code !== 'EPIPE') console.error(`[${deviceId}] Audio write error: ${err.message}`);
              }
            }
          }
          return;
      }

      if (dataType > 3) return;

      const es = videoPacket.subarray(PAYLOAD_OFFSET, PAYLOAD_OFFSET + dataBodyLength);
      const subcontract = videoPacket[15] & 0x0f;

      for (const f of ffmpegs) {
        if (!f._jitterBuffer) f._jitterBuffer = new JitterBuffer(f, deviceId, logicalChannel);
        if (!f._debugPacketCount) f._debugPacketCount = 0;
        f._debugPacketCount++;
        f._jitterBuffer.push(packetSerial, es, dataType, subcontract, timestamp);
      }
    }
  }
}

function getNalTypeName(type) {
  switch(type) {
    case 1: return 'Slice'; // Coded slice of a non-IDR picture
    case 5: return 'IDR';   // Coded slice of an IDR picture
    case 6: return 'SEI';   // Supplemental enhancement information
    case 7: return 'SPS';   // Sequence parameter set
    case 8: return 'PPS';   // Picture parameter set
    case 9: return 'AUD';   // Access unit delimiter
    default: return 'Unknown';
  }
}

// -------------------- UDP VIDEO SERVER (optional; when JT1078_PREFER_TCP=1 only TCP is used for seamless video) --------------------
const videoServer = dgram.createSocket('udp4');

videoServer.on('message', (videoPacket, rinfo) => {
  processJt1078Packet(videoPacket, 'UDP', `${rinfo.address}:${rinfo.port}`);
});

videoServer.on('listening', () => {
  const addr = videoServer.address();
  console.log(`JT1078 Video Server listening on UDP ${addr.address}:${addr.port}`);
});

videoServer.on('error', (err) => {
  console.error(`JT1078 Video Server error: ${err.message}`);
});

if (!JT1078_PREFER_TCP) {
  videoServer.bind(MEDIA_UDP_PORT, (err) => {
    if (err) console.error(`Error binding video server on port ${MEDIA_UDP_PORT}:`, err);
  });
} else {
  // TCP only: do not bind UDP so all JT1078 media must come over TCP — reliable, in-order, seamless video
}

// -------------------- JVT1440 HANDLER --------------------
function handleJvt1440Message(socket, buf, deviceName, logStream, remoteAddress) {
  //  RAW LOGGING
  const hex = buf.toString('hex').toUpperCase();
  const ascii = buf.toString('utf8').replace(/[\r\n]+/g, ' ').trim();
  logToFile(logStream, `RAW HEX: ${hex}`);
  logToFile(logStream, `RAW ASCII: ${ascii}`);
 

  const asciiClean = ascii.trim();
  if (!asciiClean.startsWith('$|JIOVTS')) {
    return;
  }

  const parts = asciiClean.split('|');
  if (parts.length < 6) return;

  const vendorId    = parts[2] || 'unknown';
  const firmwareVer = parts[3] || 'unknown';
  const packetType  = parts[4] || '';
  

  

  // 1. LOGIN PACKET (LR) - PDF Section 1
  if (packetType === 'LR') {
    const serialNo = parts[12] || '1'; // Field 13: SL.NO
    const imei     = parts[5] || 'unknown';
    logToFile(logStream, `LR LOGIN IMEI=${imei} Serial=${serialNo}`);
    
    // PDF Section 2: Login ACK Format → JIOVTS|RIL-0001|1.0.0|LA|IMEI|Serial|01
    const laResponse = `JIOVTS|${vendorId}|${firmwareVer}|LA|${imei}|1|01`;
    socket.write(laResponse + '\r\n');
    logToFile(logStream, `Sent LA LOGIN ACK: ${laResponse}`);
    return;
  }

  //  2. GPS PACKETS (NR/EA/IN/IF) - PDF Section 4
  const gpsTypes = ['NR', 'EA', 'IN', 'IF', 'BD', 'BR', 'BL', 'HB', 'HA', 'RT'];
  if (gpsTypes.includes(packetType) && parts.length >= 16) {
    const alertId  = parts[5] || '01';
    const imei     = parts[7] || 'unknown';
    const status   = parts[6] || 'L'; // L=Live, H=History
    const gpsFix   = parts[9] || '0';
    const lat      = parseFloat(parts[12] || '0');
    const latDir   = parts[13] || 'N';
    const lng      = parseFloat(parts[14] || '0');
    const lngDir   = parts[15] || 'E';
    const speed    = parseFloat(parts[16] || '0');
    
    // Try to extract additional fields if available
    const heading = parts.length > 17 ? parseFloat(parts[17] || '0') : 0;
    const altitude = parts.length > 18 ? parseFloat(parts[18] || '0') : 0;
    const timestamp = new Date().toISOString(); // Use current time if not in packet

    const coords = {
      latitude: latDir === 'S' ? -lat : lat,
      longitude: lngDir === 'W' ? -lng : lng,
      speed: speed,
      heading: heading,
      altitude: altitude,
      accuracy: gpsFix === '1' ? 'GPS' : (gpsFix === '0' ? 'NO_FIX' : ''),
      timestamp: timestamp,
      ignitionStatus: status === 'L' ? 'ON' : 'OFF' // L=Live might indicate ignition ON
    };

    // Event-only file log: first GPS per IMEI per connection (avoid repetitive lines)
    if (!socket._jvt1440FirstGpsLogged) {
      socket._jvt1440FirstGpsLogged = true;
      logToFile(logStream, `[JVT1440] First GPS: IMEI=${imei} Type=${packetType} Lat=${coords.latitude} Lng=${coords.longitude} → GPS API`);
    }
    sendGpsDataToApi(imei, coords);
    return;
  }

  //  3. HEALTH PACKET (HP) - PDF Section 3
  if (packetType === 'HP' && parts.length >= 12) {
    const battery    = parts[5] || '0';
    const lowThresh  = parts[6] || '0';
    const memory     = parts[7] || '0';
    const ignOnRate  = parts[8] || '0';
    const ignOffRate = parts[9] || '0';
    
    logToFile(logStream, `HP IMEI=${imei} Batt=${battery}% Mem=${memory}%`);
    return;
  }

  // 4. CONFIG ACK (DCA) - PDF Section 15
  if (packetType === 'DCA') {
  
    logToFile(logStream, `DCA IMEI=${imei}`);
    return;
  }

  logToFile(logStream, `UNKNOWN packetType=${packetType} parts=${parts.length}`);
}


// -------------------- TCP DEVICE SERVERS --------------------
// Throttle ECONNRESET/EPIPE logs (device reconnects cause many; log at most once per 60s per server)
const lastDeviceSocketErrorLog = new Map();
const DEVICE_SOCKET_ERROR_THROTTLE_MS = 60000;

function createDeviceServer(port, deviceName, logStream) {
  const server = net.createServer((socket) => {
    const remoteAddress = `${socket.remoteAddress}:${socket.remotePort}`;
    logToFile(logStream, `Connection from ${remoteAddress}`);
    
    // Track connection stats for summary on close
    const connectionStartTime = Date.now();
    let packetCount = 0;
    let lastDeviceId = null;

    socket.on('data', (data) => {
      const ascii = data.toString('utf8').trim();
      packetCount++;
      // Don't log every data reception - only log for new connections or errors
      // (This happens very frequently and clogs logs)

      if (ascii.startsWith('$|JIOVTS|')) {
        // Silent - routine detection
        handleJvt1440Message(socket, data, deviceName, logStream, remoteAddress);
      } else if (deviceName.startsWith('H20P')) {
        // Silent - routine detection
        handleJt808Message(socket, data, deviceName, logStream, remoteAddress);
      } else {
        const hex = data.toString('hex');
        logToFile(logStream, `RAW HEX: ${hex}`);
      }
    });

    socket.on('close', () => {
      logToFile(logStream, `Connection closed from ${remoteAddress}`);
      // Clear this socket from device context so we don't send 0x9101 on a dead connection
      for (const [deviceId, ctx] of deviceContext) {
        if (ctx && ctx.socket === socket) {
          ctx.socket = null;
          break;
        }
      }
    });

    socket.on('error', (err) => {
      const isReset = err.code === 'ECONNRESET' || err.code === 'EPIPE';
      const now = Date.now();
      const last = lastDeviceSocketErrorLog.get(deviceName) || 0;
      if (isReset && (now - last) < DEVICE_SOCKET_ERROR_THROTTLE_MS) {
        // Throttle: log to file only, no console spam
        logToFile(logStream, `Error from ${remoteAddress}: ${err.message}`);
        return;
      }
      if (isReset) lastDeviceSocketErrorLog.set(deviceName, now);
      console.error(`[${deviceName}] Error: ${err.message}`);
      logToFile(logStream, `Error from ${remoteAddress}: ${err.message}`);
    });
  });

  server.listen(port);
  return server;
}

const servers = [
  createDeviceServer(9300,  'H20P Device Port 9300',  port9300Log),
  createDeviceServer(59828, 'H20P Device Port 59828', port59828Log),
  createDeviceServer(9301,  'JVT1440 Device Port 9301', port9301Log),
];

startH20pRestGpsPollingIfEnabled();

// -------------------- EXPRESS API --------------------
const app = express();

// Trust first proxy (Apache/Nginx) so X-Forwarded-* headers are used; required when behind reverse proxy
app.set('trust proxy', 1);

// Basic CORS middleware to allow Angular app (different origin) to call this API
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, Content-Length, X-Requested-With, Accept');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

// Apply JSON parser for routes that need it
app.use(express.json());

app.get('/devices', (req, res) => {
  // Silent - routine API call
  const devices = Array.from(deviceContext.entries()).map(([deviceId, ctx]) => {
    const jt = ctx.jt1078 || {};
    const baseHlsUrl = jt.videoServer?.hlsUrl || null;

    return {
      deviceId,
      registered:    !!jt.registered,
      platformId:    jt.platformId || null,
      version:       jt.version || null,
      hlsUrl:        baseHlsUrl ? `${baseHlsUrl}/stream.m3u8` : null,
      activeStream:  videoStreams.has(deviceId) || hlsStreams.has(deviceId),
      remoteAddress: jt.remoteAddress || null
    };
  });

  res.json(devices);
});

// Simple serial counter for platform-originated commands
let platformSerial = 1;
function nextSerial() {
  const s = platformSerial & 0xffff;
  platformSerial = (platformSerial + 1) & 0xffff;
  return s || 1;
}

// Helper: send JT1078 0x9101 start command for a specific logical channel
function sendStartAvForChannel(deviceId, ctx, logicalChannel, dataType, streamType) {
  const serialNo = nextSerial();
  const cameraName = logicalChannel === 1 ? 'Road' : logicalChannel === 2 ? 'Cabin' : `Channel ${logicalChannel}`;
  
  // Prefer TCP: send UDP port 0 so device uses TCP only (reliable, no packet loss → seamless video). Server still listens on both.
  const packet = build9101StartAvPacket(deviceId, serialNo, {
    serverIp: PUBLIC_IP,
    tcpPort: MEDIA_UDP_PORT,
    udpPort: JT1078_PREFER_TCP ? 0 : MEDIA_UDP_PORT,  // 0 = use TCP only
    logicalChannel,
    dataType,    // 0=AV, 1=video, 2=intercom, 3=listening, 4=broadcast, 5=transparent
    streamType   // 0=main, 1=sub
  });

  if (!ctx || !ctx.socket) {
    // No socket for 0x9101 (pending start will send when device connects)
    // return; // Allow continuing even without socket for testing
  } else {
    ctx.socket.write(packet);
    // 0x9101 sent
  }
}

// Send 0x9102 "switch code stream" to same stream type — many devices respond with an I-frame (fixes black video under packet loss)
// Set quiet=true for periodic requests to avoid log spam (initial 300ms/1s/2s are logged).
function sendSwitchForIframe(deviceId, ctx, logicalChannel, streamType, quiet) {
  if (!ctx || !ctx.socket) return;
  const serialNo = nextSerial();
  const packet = build9102ControlAvPacket(deviceId, serialNo, {
    logicalChannel,
    controlInstr: 0x01,  // 1 = switch code stream
    closeType: 0x00,
    newStreamType: streamType & 0xff  // same stream (main/sub) so device may just send I-frame
  });
  ctx.socket.write(packet);
  if (!quiet) console.log(`[${deviceId}] ch${logicalChannel} 0x9102 switch (request I-frame)`);
}

// When device connects after /video/start was called without a socket, send 0x9101 for pending channels
function flushPendingVideoStart(deviceId) {
  const pending = pendingVideoStart.get(deviceId);
  if (!pending) return;
  const ctx = getDeviceContext(deviceId);
  if (!ctx || !ctx.socket) return;
  pendingVideoStart.delete(deviceId);
  const { channelList, dataType, streamType } = pending;
  channelList.forEach(ch => {
    sendStartAvForChannel(deviceId, ctx, Number(ch) || 1, dataType, streamType);
  });
  const streamTypeNum = Number(streamType) || 0;
  [300, 1000, 2000].forEach((delayMs) => {
    setTimeout(() => {
      const c = getDeviceContext(deviceId);
      if (c && c.socket) {
        channelList.forEach(ch => {
          sendSwitchForIframe(deviceId, c, Number(ch) || 1, streamTypeNum);
        });
      }
    }, delayMs);
  });
}

// Start AV (video+audio) using JT1078-compliant 0x9101
// For now, to test multi-camera behaviour, we request channels 1 and 2.
app.post('/video/:deviceId/start', async (req, res) => {
  try {
  const { deviceId } = req.params;
  const { dataType = 1, streamType = 1, channels, simulate } = req.body || {};
  // Video start (main event: Video ON logged after streamers start)

  // Full cleanup only when no HLS streams are running (avoids duplicate /video/start wiping live streams)
  const existingHls = hlsStreams.get(deviceId);
  if (!existingHls || existingHls.size === 0) {
    cleanupStreamFiles(deviceId, null);
  }

  const queryChannels = req.query?.channels ?? req.query?.channel;
  const simulateQuery = req.query?.simulate === '1' || req.query?.simulate === 'true';
  const isSimulate = simulate === true || simulateQuery;
  const requestedChannels = channels ?? queryChannels;
  let ctx = getDeviceContext(deviceId);
  // Fallback: app may use location.phone (e.g. 846062404842) while socket was registered under auth header (e.g. 10000086684) — find any context with socket that aliased this deviceId
  if ((!ctx || !ctx.socket) && deviceId) {
    for (const [id, c] of deviceContext) {
      if (c && c.socket && (c.deviceId === deviceId || c._locationPhone === deviceId)) {
        ctx = c;
        setDeviceContext(deviceId, ctx);
        // Resolved socket via alias
        break;
      }
    }
  }
  if (!ctx || !ctx.socket) {
    // Device not connected — pending start will be stored below
  }

  // Ensure device is registered for JT1078 video streaming
  if (!ctx || !ctx.jt1078 || !ctx.jt1078.registered) {
    // Silent - auto-registration is routine
    if (!ctx) ctx = {};
    ctx.jt1078 = {
      registered: true,
      platformId: 'H20P-Video',
      version: '1.0',
      registeredAt: new Date().toISOString(),
      remoteAddress: ctx.remoteAddress || ctx.socket?.remoteAddress,
      videoServer: {
        ip: PUBLIC_IP,
        controlPort: 9300,
        mediaPort: MEDIA_UDP_PORT,
        hlsPort: HTTP_PORT,
        hlsUrl: `/streams/${deviceId}`
      }
    };
    setDeviceContext(deviceId, ctx);
  }

  // Decide which channels to start: if client passes an array, use it; otherwise default to [1, 2]
  // Ensure channels is always an array
  let channelList = [1, 2]; // Default to both channels
  if (requestedChannels !== undefined && requestedChannels !== null) {
    if (Array.isArray(requestedChannels) && requestedChannels.length > 0) {
      channelList = requestedChannels.map(ch => Number(ch) || 1).filter(ch => ch === 1 || ch === 2);
    } else if (typeof requestedChannels === 'number') {
      channelList = [requestedChannels === 1 || requestedChannels === 2 ? requestedChannels : 1];
    } else if (typeof requestedChannels === 'string') {
      if (requestedChannels.includes(',')) {
        channelList = requestedChannels.split(',').map(ch => Number(ch) || 1).filter(ch => ch === 1 || ch === 2);
      } else {
        const parsed = Number(requestedChannels) || 1;
        channelList = [parsed === 1 || parsed === 2 ? parsed : 1];
      }
    }
  }
  
  // Always ensure we request both channels for dual camera setup
  if (channelList.length === 0) {
    channelList = [1, 2];
  }

  // If device not connected, store request so we send 0x9101 when it connects later
  if (!ctx || !ctx.socket) {
    const existing = pendingVideoStart.get(deviceId);
    const mergedChannels = existing
      ? [...new Set([...(existing.channelList || []), ...channelList])].sort((a, b) => a - b)
      : channelList;
    pendingVideoStart.set(deviceId, { channelList: mergedChannels, dataType, streamType });
  }

  channelList.forEach(ch => {
    const chNum = Number(ch) || 1;
    sendStartAvForChannel(deviceId, ctx, chNum, dataType, streamType);
  });

  // Request I-frame so first HLS segment can be written sooner (FFmpeg needs keyframe to start). Send 0x9102 at 0.3s, 1s, 2s, 4s, 6s, 8s, 10s so we get a keyframe even under decode errors.
  const streamTypeNum = Number(streamType) || 0;
  if (ctx && ctx.socket) {
    [300, 1000, 2000, 4000, 6000, 8000, 10000].forEach((delayMs) => {
      setTimeout(() => {
        const c = getDeviceContext(deviceId);
        if (c && c.socket) {
          channelList.forEach(ch => {
            sendSwitchForIframe(deviceId, c, Number(ch) || 1, streamTypeNum);
          });
        }
      }, delayMs);
    });
    // After stop/start some devices do not resume until they receive 0x9101 again. Retry start (0x9101) at 3s and 7s so stream recovers without "waiting for stream".
    [3000, 7000].forEach((delayMs) => {
      setTimeout(() => {
        const c = getDeviceContext(deviceId);
        if (c && c.socket) {
          channelList.forEach(ch => {
            sendStartAvForChannel(deviceId, c, Number(ch) || 1, dataType, streamType);
          });
        }
      }, delayMs);
    });
  }

  // Clear drop-reason cache for this device so we see fresh reasons if packets are dropped
  jt1078DropReasonLogged.delete(deviceId);
  jt1078DropReasonLogged.delete(`${deviceId}_ch`);
  jt1078DropReasonLogged.delete(`${deviceId}_ch1`);
  jt1078DropReasonLogged.delete(`${deviceId}_ch2`);
  // Reset HLS auto-restart count so this session gets one restart per channel on crash
  [1, 2].forEach(ch => hlsRestartCount.delete(`${deviceId}:${ch}`));

  // Always ensure FFmpeg is running for this device
  // Ensure FFmpeg streams are running for requested channels
  // Await so producers exist before client consumes (fixes "no video signal" when client connects too early)
  const deviceStreamsForStart = videoStreams.get(deviceId);
  const needsChannel1 = channelList.includes(1);
  const needsChannel2 = channelList.includes(2);
  const startOpts = isSimulate ? { simulate: true } : {};
  // Start streamers for requested channels

  if (needsChannel1) {
    const ch1Stream = deviceStreamsForStart?.get(1);
    if (!ch1Stream || ch1Stream.killed) await startWebRtcStreamer(deviceId, 1, startOpts);
    startHlsStreamer(deviceId, 1);
  }
  if (needsChannel2) {
    const ch2Stream = deviceStreamsForStart?.get(2);
    if (!ch2Stream || ch2Stream.killed) await startWebRtcStreamer(deviceId, 2, startOpts);
    startHlsStreamer(deviceId, 2);
  }
  activeVideoStreamType.set(deviceId, { streamType: streamTypeNum });
  console.log(`[${deviceId}] Video ON ch[${channelList.join(',')}]`);
  return res.json({ success: true, deviceId, dataType, streamType, channels: channelList, simulate: isSimulate });
  } catch (err) {
    console.error(`[${req.params.deviceId}] /video/start error:`, err);
    return res.status(500).json({ error: err.message || 'Failed to start video stream' });
  }
});

// Stop AV using JT1078-compliant 0x9102
// IMPORTANT: Always stop FFmpeg and clean up videoStreams when client closes dialog, even if device has no socket.
app.post('/video/:deviceId/stop', (req, res) => {
  const { deviceId } = req.params;
  const { closeType = 0, channels } = req.body || {};
  const ctx = getDeviceContext(deviceId);

  // Stop streamers and cleanup

  // Determine which channels to stop (default both 1 and 2)
  let channelList = [1, 2];
  if (channels !== undefined && channels !== null) {
    if (Array.isArray(channels) && channels.length > 0) {
      channelList = channels.map(ch => Number(ch) || 1).filter(ch => ch === 1 || ch === 2);
    } else if (typeof channels === 'number') {
      channelList = [channels === 1 || channels === 2 ? channels : 1];
    }
  }
  if (channelList.length === 0) channelList = [1, 2];

  // Send 0x9102 to device only if connected (so device stops sending media)
  if (ctx && ctx.socket) {
    channelList.forEach(channel => {
      const serialNo = nextSerial();
      const packet = build9102ControlAvPacket(deviceId, serialNo, {
        logicalChannel: channel,
        controlInstr: 0x00,
        closeType,
        newStreamType: 0x00
      });
      ctx.socket.write(packet);
    });
  }

  if (closeType === 0) {
    packetLossTrackers.delete(deviceId);
    highPacketLossLogged.delete(deviceId);
    activeVideoStreamType.delete(deviceId);
    lastIframeSendByDevice.delete(deviceId);
    adaptiveQualityState.delete(deviceId);
    [1, 2].forEach(ch => hlsRestartCount.delete(`${deviceId}:${ch}`));

    const deviceStreams = videoStreams.get(deviceId);
    const startedAt = videoStreamStartedAt.get(deviceId);
    if (startedAt) {
      console.log(`[${deviceId}] Video OFF — duration ${Math.round((Date.now() - startedAt) / 1000)}s`);
      videoStreamStartedAt.delete(deviceId);
    }

    const killFfmpeg = (ffmpeg, channel) => {
      if (ffmpeg && !ffmpeg.killed) {
        try {
          ffmpeg._exiting = true;
          if (ffmpeg._jitterBuffer) ffmpeg._jitterBuffer.destroy();
          ffmpeg.kill('SIGTERM');
          setTimeout(() => cleanupStreamFiles(deviceId, channel), 500);
        } catch (e) { /* ignore */ }
      } else {
        cleanupStreamFiles(deviceId, channel);
      }
    };

    if (deviceStreams) {
      deviceStreams.forEach((ffmpeg, ch) => killFfmpeg(ffmpeg, ch));
      videoStreams.delete(deviceId);
    }
    const hlsDevice = hlsStreams.get(deviceId);
    if (hlsDevice) {
      hlsDevice.forEach((ffmpeg, ch) => killFfmpeg(ffmpeg, ch));
      hlsStreams.delete(deviceId);
    }
    setTimeout(() => cleanupAllStreamFiles(deviceId), 1000);
  } else {
    channelList.forEach(channel => {
      const deviceStreams = videoStreams.get(deviceId);
      if (deviceStreams) {
        const ffmpeg = deviceStreams.get(channel);
        if (ffmpeg && !ffmpeg.killed) {
          try {
            ffmpeg._exiting = true;
            if (ffmpeg._jitterBuffer) ffmpeg._jitterBuffer.destroy();
            ffmpeg.kill('SIGTERM');
          } catch (e) { /* ignore */ }
        }
        setTimeout(() => cleanupStreamFiles(deviceId, channel), 500);
      }
      const hlsDevice = hlsStreams.get(deviceId);
      if (hlsDevice && hlsDevice.has(channel)) {
        const hlsFfmpeg = hlsDevice.get(channel);
        if (hlsFfmpeg && !hlsFfmpeg.killed) {
          try {
            hlsFfmpeg._exiting = true;
            if (hlsFfmpeg._jitterBuffer) hlsFfmpeg._jitterBuffer.destroy();
            hlsFfmpeg.kill('SIGTERM');
          } catch (e) { /* ignore */ }
        }
        hlsDevice.delete(channel);
        setTimeout(() => cleanupStreamFiles(deviceId, channel), 500);
      }
    });
  }

  return res.json({ success: true, deviceId, channels: channelList, closeType });
});

// Endpoint to receive audio from browser and forward to device via JT1078
// This MUST be defined BEFORE /audio/:deviceId/:command to avoid route conflict
app.post('/audio/:deviceId/send', express.raw({ type: '*/*', limit: '1mb' }), (req, res) => {
  const { deviceId } = req.params;
  
  // Check if body exists and is a buffer
  if (!req.body) {
    return res.status(400).json({ error: 'No request body received' });
  }
  
  const audioSize = Buffer.isBuffer(req.body) ? req.body.length : (typeof req.body === 'string' ? Buffer.byteLength(req.body) : 0);
  
  if (audioSize === 0) {
    return res.status(400).json({ error: 'Empty request body' });
  }
  
  // Silent for routine audio chunks - only log errors
  
  const ctx = getDeviceContext(deviceId);
  if (!ctx || !ctx.socket) {
    return res.status(404).json({ error: 'Device not connected' });
  }
  
  // Get TCP media socket for this device
  // For intercom, the device should connect to TCP media port when we send 0x9101 with dataType=2
  // If video is already streaming, the device might reuse that connection
  let mediaSocket = tcpMediaSockets.get(deviceId);
  
  if (!mediaSocket || mediaSocket.destroyed) {
    // Check if device has an active video stream - if so, the TCP media connection should exist
      // It might take a moment for the device to connect after starting intercom
      const hasVideoStream = videoStreams.has(deviceId) || hlsStreams.has(deviceId);
      if (hasVideoStream) {
        return res.status(503).json({ 
          error: 'Device media connection establishing',
          message: 'Device is connecting to media port. Please retry in a moment.'
        });
      }
      
      // No video stream and no media socket - device needs to start a stream first
      return res.status(404).json({
      error: 'Device media connection not active',
      message: 'Device must have an active video or intercom stream. Start video first, or wait a few seconds after starting intercom for the device to connect.'
    });
  }
  
  // Build JT1078 audio packet
  // Note: Browser sends WebM/Opus, but device may expect G.711 PCM
  // For now, we'll send the raw audio data - proper transcoding would require FFmpeg or similar
  try {
    const audioPacket = buildJt1078AudioPacket(deviceId, req.body);
    mediaSocket.write(audioPacket);
    // Silent - routine audio transmission
  } catch (err) {
    console.error(`[${deviceId}] Error building/sending audio packet: ${err.message}`);
    return res.status(500).json({ error: 'Failed to send audio to device' });
  }
  
  res.json({ success: true, received: audioSize, sent: true });
});

// Build JT1078 audio packet for intercom (Table 19 format). Aligns with downlink: short layout + G.711 frame size.
// audioData: Buffer containing audio payload (G.711 mulaw/alaw preferred; aligned to 160-byte frames when short layout).
function buildJt1078AudioPacket(deviceId, audioData) {
  const INTERCOM_FRAME = 160; // 20ms at 8kHz G.711 — align intercom payload like downlink
  const silenceByte = 0xD5; // G.711A
  let body = Buffer.isBuffer(audioData) ? audioData : Buffer.from(audioData);
  // Align payload to 160-byte frames so device decoder gets clean boundaries (same as downlink)
  if (body.length % INTERCOM_FRAME !== 0) {
    const padded = Buffer.alloc(Math.ceil(body.length / INTERCOM_FRAME) * INTERCOM_FRAME, silenceByte);
    body.copy(padded, 0);
    body = padded;
  }
  const bodyLength = body.length;

  const useShort = JT1078_INTERCOM_SHORT_LAYOUT;
  const PAYLOAD_OFFSET = useShort ? 26 : 30;
  const packet = Buffer.alloc(PAYLOAD_OFFSET + bodyLength);

  packet.writeUInt32BE(0x30316364, 0);
  packet[4] = 0x80;
  if (!audioPacketSerials.has(deviceId)) audioPacketSerials.set(deviceId, 0);
  const serial = (audioPacketSerials.get(deviceId) + 1) & 0xffff;
  audioPacketSerials.set(deviceId, serial);
  packet.writeUInt16BE(serial, 5);
  packet[7] = 0x00;

  const deviceIdPadded = deviceId.padStart(12, '0').substring(0, 12);
  for (let i = 0; i < 6; i++) {
    const digit1 = parseInt(deviceIdPadded[i * 2] || '0', 10);
    const digit2 = parseInt(deviceIdPadded[i * 2 + 1] || '0', 10);
    packet[8 + i] = ((digit1 << 4) | digit2) & 0xff;
  }

  packet[14] = 1;   // Logical channel (intercom)
  packet[15] = (3 << 4) | 0x00; // dataType=3 (audio)

  // Table 19: Timestamp BYTE[8] at offset 16 (ms). Use 64-bit ms for JT/T 1078-2016 compliance.
  const timestamp = BigInt(Date.now());
  packet.writeBigUInt64BE(timestamp, 16);
  if (!useShort) packet.fill(0, 24, 28);

  if (useShort) {
    packet.writeUInt16BE(bodyLength, 24);
    body.copy(packet, 26);
    // No bytes 28-29 in short layout (payload starts at 26; Table 19 omits 24-27 for non-video)
  } else {
    packet.writeUInt16BE(bodyLength, 28);
    body.copy(packet, 30);
  }

  return packet;
}

// Audio control API: maps to JT1078 0x9101/0x9102 audio semantics
app.post('/audio/:deviceId/:command', (req, res) => {
  const { deviceId, command } = req.params;
  const ctx = getDeviceContext(deviceId);

  if (!ctx || !ctx.socket) {
    return res.status(404).json({ error: 'Device not connected or no socket' });
  }

  const cmd = command.toLowerCase();
  const serialNo = nextSerial();

  if (cmd === 'start-listen') {
    const packet = build9101StartAvPacket(deviceId, serialNo, {
      serverIp: PUBLIC_IP,
      tcpPort: MEDIA_UDP_PORT,
      udpPort: JT1078_PREFER_TCP ? 0 : MEDIA_UDP_PORT,
      logicalChannel: 1,
      dataType: 3,  // listening (audio only from terminal) [file:202]
      streamType: 0
    });
    // Silent - routine command
    ctx.socket.write(packet);
  } else if (cmd === 'start-intercom') {
    const packet = build9101StartAvPacket(deviceId, serialNo, {
      serverIp: PUBLIC_IP,
      tcpPort: MEDIA_UDP_PORT,
      udpPort: JT1078_PREFER_TCP ? 0 : MEDIA_UDP_PORT,
      logicalChannel: 1,
      dataType: 2,  // two-way intercom [file:202]
      streamType: 0
    });
    ctx.socket.write(packet);
  } else if (cmd === 'stop-audio') {
    const packet = build9102ControlAvPacket(deviceId, serialNo, {
      logicalChannel: 1,
      controlInstr: 0x00,
      closeType: 0x01, // close only audio, keep video [file:202]
      newStreamType: 0x00
    });
    ctx.socket.write(packet);
  } else {
    return res.status(400).json({ error: 'Unsupported audio command' });
  }

  res.json({ success: true, deviceId, command: cmd, serialNo });
});

// Helper: read m3u8 content from main file or FFmpeg's .tmp file (HLS muxer writes to .tmp then renames)
function readM3u8Content(m3u8Path) {
  let content = '';
  let stats = { size: 0 };
  if (fs.existsSync(m3u8Path)) {
    stats = fs.statSync(m3u8Path);
    content = fs.readFileSync(m3u8Path, 'utf8');
  }
  if ((!content || stats.size === 0) && fs.existsSync(m3u8Path + '.tmp')) {
    const tmpStats = fs.statSync(m3u8Path + '.tmp');
    if (tmpStats.size > 0) {
      content = fs.readFileSync(m3u8Path + '.tmp', 'utf8');
      stats = tmpStats;
    }
  }
  return { content, stats };
}

// Check if stream is ready endpoint (CORS set explicitly so proxy/timeout responses still allow client to read)
app.get('/streams/:deviceId/ready', (req, res) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');

  const { deviceId } = req.params;
  const { channel } = req.query;
  const channelNum = channel ? parseInt(channel) : 1;
  
  // Check specific channel or default to channel 1
  const m3u8File = channelNum === 1 ? 'stream_ch1.m3u8' : 'stream_ch2.m3u8';
  const m3u8Path = path.join(__dirname, 'streams', deviceId, m3u8File);
  
  try {
    const { content, stats } = readM3u8Content(m3u8Path);
    if (content) {
      // Check if file has valid HLS content (from main or .tmp)
      const hasExtM3U = content.includes('#EXTM3U');
      const hasSegments = content.includes('.ts') || content.includes('#EXTINF');
      const isReady = hasExtM3U && stats.size > 0 && content.length > 10;
      // Log so client "waiting for stream" can be diagnosed (confirm requests hit this server and what we return)
      if (isReady) {
        console.log(`[${deviceId}] /ready?channel=${channelNum} → ready=true (size=${stats.size})`);
      }
      return res.json({ 
        ready: isReady, 
        size: stats.size, 
        exists: true, 
        channel: channelNum,
        hasExtM3U,
        hasSegments,
        contentLength: content.length
      });
    }
    
    const streamDir = path.join(__dirname, 'streams', deviceId);
    if (fs.existsSync(streamDir)) {
      return res.json({ ready: false, exists: true, size: 0, channel: channelNum, hasExtM3U: false, hasSegments: false });
    }
    return res.json({ ready: false, exists: false, channel: channelNum });
  } catch (err) {
    console.error(`[${deviceId}] Error checking channel ${channelNum} stream:`, err.message);
    return res.json({ ready: false, error: err.message, channel: channelNum });
  }
});

// Serve HLS streams with CORS headers and proper Range request handling
app.use('/streams', (req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET,HEAD,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Range');
  res.header('Access-Control-Expose-Headers', 'Content-Length, Content-Range');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  
  // For .m3u8 files, check if they exist and are valid before serving (use .tmp if main is empty)
  // req.path is relative to mount /streams and may have leading slash; normalize so path.join does not treat as absolute
  if (req.path.endsWith('.m3u8')) {
    const subPath = (req.path && req.path.startsWith('/')) ? req.path.slice(1) : req.path;
    const filePath = path.join(__dirname, 'streams', subPath);
    try {
      const { content, stats } = readM3u8Content(filePath);
      if (!content || stats.size === 0) {
        return res.status(503).json({ error: 'Stream file is empty, not ready yet' });
      }
      if (!content.includes('#EXTM3U')) {
        return res.status(503).json({ error: 'Stream file is invalid, not ready yet' });
      }
      // Serve playlist content (from main or .tmp) so client gets valid HLS even before FFmpeg renames
      res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Content-Length', Buffer.byteLength(content, 'utf8'));
      return res.send(content);
    } catch (err) {
      if (!fs.existsSync(filePath) && !fs.existsSync(filePath + '.tmp')) {
        return res.status(404).json({ error: 'Stream not ready yet' });
      }
      console.error(`[HLS] Error reading m3u8 file ${req.path}:`, err.message);
      return res.status(500).json({ error: 'Error reading stream file' });
    }
  }
  
  next();
}, express.static(path.join(__dirname, 'streams'), {
  // Handle Range requests properly for HLS
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.m3u8')) {
      res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Accept-Ranges', 'bytes');
    } else if (filePath.endsWith('.ts')) {
      res.setHeader('Content-Type', 'video/mp2t');
      res.setHeader('Accept-Ranges', 'bytes');
    }
  }
}));

// Serve video player page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'player.html'));
});

// Ensure CORS on all error responses (e.g. 404, 500) so browser does not hide body
app.use((err, req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (!res.headersSent) {
    res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
  } else {
    next(err);
  }
});

const httpServer = app.listen(HTTP_PORT, () => {
  console.log(`HTTP API listening on port ${HTTP_PORT}`);
  console.log(`📺 Video Player: http://${PUBLIC_IP}:${HTTP_PORT}/`);
});

const io = new SocketIOServer(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

io.on('connection', (socket) => {
  // console.log('[Socket.io] Client connected:', socket.id);

  socket.on('disconnect', () => {
    // console.log('[Socket.io] Client disconnected:', socket.id);
  });
  
  // Mediasoup Signaling
  
  socket.on('getRouterRtpCapabilities', (callback) => {
    // Event-only: capabilities/transport/consume — log only errors or first consume
    if (!mediasoupService.router) {
       console.error('[Socket.io] Mediasoup router not ready');
       return callback({ error: 'Mediasoup router not ready' });
    }
    callback(mediasoupService.router.rtpCapabilities);
  });
  
  socket.on('createWebRtcTransport', async (callback) => {
    try {
      const transportData = await mediasoupService.createWebRtcTransport();
      // Transport created (no per-client log)
      callback({ transportData });
    } catch (err) {
      console.error('[Socket.io] createWebRtcTransport error:', err);
      callback({ error: err.message });
    }
  });
  
  socket.on('connectWebRtcTransport', async ({ transportId, dtlsParameters }, callback) => {
    try {
      await mediasoupService.connectWebRtcTransport(transportId, dtlsParameters);
      callback({});
    } catch (err) {
      callback({ error: err.message });
    }
  });
  
  // Consume: producer is looked up by deviceId + channel + kind (NOT by socket ID). Client must send the same deviceId used for POST /video/:deviceId/start.
  socket.on('consume', async ({ transportId, deviceId, channel, rtpCapabilities, kind }, callback) => {
    // Consume: log only when producer missing or after wait

    try {
      const targetKind = kind || 'video';
      const key = `${deviceId}_${channel}_${targetKind}`;
      let producer = mediasoupService.producers.get(key);

      // Producer may not exist yet if client called consume right after /video/start (FFmpeg still starting)
      if (!producer) {
        await new Promise((r) => setTimeout(r, 2000));
        producer = mediasoupService.producers.get(key);
      }

      if (!producer) {
        const keys = Array.from(mediasoupService.producers.keys()).join(', ');
        console.error(`[Socket.io] No ${targetKind} producer for key "${key}". Known: ${keys}`);
        return callback({ error: `No ${targetKind} producer found. Available keys: [${keys}]` });
      }

      // For video: if producer has 0 bytes (FFmpeg not outputting RTP yet), wait up to ~25s for first RTP so client doesn't get "no video signal"
      const getProducerBytes = async (p) => {
        try {
          const stats = await p.getStats();
          const rtp = Array.isArray(stats) && stats.find(s => (s.type === 'inbound-rtp' || s.type === 'mediasoup-inbound-rtp'));
          return rtp ? (rtp.bytesReceived ?? rtp.rtpBytesReceived ?? 0) : 0;
        } catch (e) { return 0; }
      };

      if (targetKind === 'video') {
        let bytes = await getProducerBytes(producer);
        const maxWaitMs = 25000;
        const stepMs = 5000;
        let waited = 0;
        while (bytes === 0 && waited < maxWaitMs && !producer.closed) {
          await new Promise((r) => setTimeout(r, stepMs));
          waited += stepMs;
          bytes = await getProducerBytes(producer);
        }
        if (bytes === 0) { /* producer not ready yet */ }
      }

      const consumeData = await mediasoupService.consume(transportId, producer.id, rtpCapabilities);
      callback({ consumeData });
    } catch (err) {
      console.error(`[Socket.io] Consume failed: ${err.message}`);
      callback({ error: err.message });
    }
  });
  
  socket.on('resumeConsumer', async ({ consumerId }, callback) => {
     try {
       await mediasoupService.resumeConsumer(consumerId);
       callback({});
     } catch (err) {
       console.error(`[Socket.io] resumeConsumer failed: ${err.message}`);
       callback({ error: err.message });
     }
  });
});

// -------------------- PERIODIC 0x9105 STATUS NOTIFICATIONS --------------------
// Send 0x9105 status notifications every 5 seconds for active video streams
// As per JT1078 spec: "the platform sends notification packets to the terminal according to the set time interval"
// Use global packet loss rate per device (JT/T 1078 packet serial is per connection, not per channel)
setInterval(() => {
  packetLossTrackers.forEach((deviceTracker, deviceId) => {
    const ctx = getDeviceContext(deviceId);
    if (!ctx || !ctx.socket || !ctx.jt1078?.registered) {
      return;
    }
    const g = deviceTracker.global;
    const totalExpected = g.expected || 1;
    const totalReceived = g.received || 0;
    const packetLossRate = Math.max(0, Math.min(1, (totalExpected - totalReceived) / totalExpected));

    if (totalReceived === 0) return;

    // Log high loss once per device (global; on TCP this should stay 0 or near 0)
    if (packetLossRate > 0.20 && !highPacketLossLogged.has(deviceId)) {
      console.warn(
        `[${deviceId}] High packet loss (global): ` +
        `loss=${(packetLossRate * 100).toFixed(1)}%, expected=${totalExpected}, received=${totalReceived}`
      );
      highPacketLossLogged.set(deviceId, true);
    }

    // Send 0x9105 for each channel we've seen (same global loss rate per channel per spec)
    const channelsToNotify = deviceTracker.channelsSeen && deviceTracker.channelsSeen.size > 0
      ? Array.from(deviceTracker.channelsSeen)
      : [1, 2];
    for (const logicalChannel of channelsToNotify) {
      try {
        const serialNo = nextSerial();
        const packet = build9105StatusNotification(deviceId, serialNo, logicalChannel, packetLossRate);
        ctx.socket.write(packet);
      } catch (err) {
        console.error(`[${deviceId}] Error sending 0x9105 status notification: ${err.message}`);
      }
    }
  });
}, 5000); // Send every 5 seconds

// Periodic I-frame request (0x9102) for active HLS streams — adaptive: interval per device from packet speed/quality (getAdaptiveHlsParams). Quiet to avoid log spam.
const ADAPTIVE_IFRAME_TICK_MS = 1000; // check every 1s whether to send 0x9102 per device/channel
setInterval(() => {
  const now = Date.now();
  hlsStreams.forEach((deviceChannels, deviceId) => {
    const meta = activeVideoStreamType.get(deviceId);
    if (!meta || meta.streamType == null) return;
    const ctx = getDeviceContext(deviceId);
    if (!ctx || !ctx.socket) return;
    const streamTypeNum = Number(meta.streamType) || 0;
    if (!lastIframeSendByDevice.has(deviceId)) lastIframeSendByDevice.set(deviceId, { 1: 0, 2: 0 });
    const lastSend = lastIframeSendByDevice.get(deviceId);
    [1, 2].forEach((ch) => {
      const proc = deviceChannels.get(ch);
      if (!proc || proc.killed) return;
      const params = getAdaptiveHlsParams(deviceId, ch);
      const intervalMs = params.iframeIntervalMs || JT1078_IFRAME_INTERVAL_MS;
      if (now - (lastSend[ch] || 0) >= intervalMs) {
        sendSwitchForIframe(deviceId, ctx, ch, streamTypeNum, true);
        lastSend[ch] = now;
      }
    });
  });
}, ADAPTIVE_IFRAME_TICK_MS);

// -------------------- GRACEFUL SHUTDOWN --------------------
process.on('SIGINT', () => {
  console.log('Shutting down...');
  if (h20pRestGpsPollIntervalHandle) {
    clearInterval(h20pRestGpsPollIntervalHandle);
    h20pRestGpsPollIntervalHandle = null;
  }
  servers.forEach(server => server.close());
  [port9300Log, port59828Log, port9301Log].forEach(stream => stream.end());
  try { videoServer.close(); } catch (e) { /* may not be bound when JT1078_PREFER_TCP=1 */ }
  // Kill all FFmpeg processes for all devices and channels
  const killAll = (streamMap) => {
    streamMap.forEach((deviceStreams) => {
      deviceStreams.forEach((proc) => {
        try {
          proc._exiting = true;
          if (proc._jitterBuffer) proc._jitterBuffer.destroy();
          proc.kill('SIGTERM');
        } catch (e) { /* ignore */ }
      });
    });
  };
  killAll(videoStreams);
  killAll(hlsStreams);
  process.exit();
});