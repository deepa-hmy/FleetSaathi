const net   = require('net');
const fs    = require('fs');
const path  = require('path');
const dgram = require('dgram');
const { spawn } = require('child_process');
const express = require('express');

// -------------------- CONFIG --------------------
const HTTP_PORT      = 9302;
// Public IP that devices use for JT1078 media (UDP 1078) and HTTP control (9302)
const PUBLIC_IP      = '173.212.240.245';
const MEDIA_UDP_PORT = 1078; // Must match videoServer.bind and 0x9101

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
    console.log('JT808 checksum mismatch');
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
    timestamp += hi.toString().padStart(2, '0') + lo.toString().padStart(2, '0');
  }

  return {
    phone: header.phoneNumber,
    latitude,
    longitude,
    altitude,
    speed,
    direction,
    timestamp,
    alarmFlag,
    statusFlag
  };
}

// -------------------- DEVICE CONTEXT STORAGE --------------------
const deviceContext = new Map();   // deviceId -> context
// Video stream processes (FFmpeg) per device and channel
// Structure: deviceId -> Map<channel, ffmpeg process>
const videoStreams  = new Map();   // deviceId -> Map<channel, ffmpeg process>
// Packet loss tracking per device/channel for 0x9105 status notifications
const packetLossTrackers = new Map(); // deviceId -> { channel -> { expected: number, received: number, lastSerial: number } }
// TCP media sockets for sending audio to devices (deviceId -> socket)
const tcpMediaSockets = new Map(); // deviceId -> net.Socket
// Audio packet serial numbers per device (for JT1078 packet serial)
const audioPacketSerials = new Map(); // deviceId -> serial number
// Logging throttling to prevent log spam
const lastLogTime = new Map(); // deviceId -> { auth: timestamp, location: timestamp, ack: timestamp }
// Track if high packet loss has been logged per device/channel (to log only once per connection)
const highPacketLossLogged = new Map(); // deviceId -> Set<channel>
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

function attachSocketToDevice(deviceId, socket) {
  const ctx = getDeviceContext(deviceId) || {};
  ctx.deviceId = deviceId;
  ctx.socket   = socket;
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
        // Log unknown/unusual messages
        console.log(`[${deviceName}] msgId=0x${header.msgId.toString(16)}, phone=${header.phoneNumber}`);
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
	  const deviceCtx = {
	    deviceId: header.phoneNumber,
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
	    console.log(`[${header.phoneNumber}] Device authenticated - registered for JT1078 video`);
	  }
  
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
      if (location && location.alarmFlag !== 0) {
        // Only log if there's an alarm
        console.log(
          `[${deviceName}] LOCATION ALARM: ` +
          `phone=${location.phone}, alarm=0x${location.alarmFlag.toString(16)}, ` +
          `lat=${location.latitude}, lng=${location.longitude}`
        );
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

// -------------------- HLS STREAMER (Per Channel) --------------------
function startHlsStreamer(deviceId, channel) {
  // Initialize device map if needed
  if (!videoStreams.has(deviceId)) {
    videoStreams.set(deviceId, new Map());
  }
  
  const deviceStreams = videoStreams.get(deviceId);
  
  // Check if stream already exists for this channel
  if (deviceStreams.has(channel)) {
    const existing = deviceStreams.get(channel);
    if (existing && !existing.killed) {
      return; // Stream already running
    }
  }

  const streamDir = path.join(__dirname, 'streams', deviceId);
  fs.mkdirSync(streamDir, { recursive: true });

  // Create separate m3u8 file for each channel
  const m3u8File = channel === 1 ? 'stream_ch1.m3u8' : 'stream_ch2.m3u8';
  const segmentPattern = channel === 1 ? 'segment_ch1_%03d.ts' : 'segment_ch2_%03d.ts';

  const cameraName = channel === 1 ? 'Road' : 'Cabin';
  console.log(`[${deviceId}] Starting FFmpeg for ${cameraName} camera (channel ${channel})...`);
  
  const ffmpeg = spawn('ffmpeg', [
    '-f', 'h264',
    '-use_wallclock_as_timestamps', '1',  // Use wallclock for timestamps (better for raw H.264)
    '-r', '15',                      // Set frame rate (15 fps as detected by FFmpeg)
    '-i', 'pipe:0',
    '-c:v', 'copy',
    '-vsync', '0',                   // Passthrough timestamps as-is
    '-an',  // No audio - audio comes in separate packets (dataType 3)
    '-f', 'hls',
    '-hls_time', '1',              // 1 second segments (balance between speed and quality)
    '-hls_list_size', '0',          // 0 = unlimited segments for true live streaming
    '-hls_flags', 'delete_segments+independent_segments+append_list+program_date_time+omit_endlist',  // Delete old segments, independent segments, append to playlist, add program date time, omit endlist for live
    '-hls_delete_threshold', '3',   // Keep at least 3 segments before deleting
    '-hls_wrap', '0',               // Don't wrap segment numbering
    '-strftime', '0',               // Don't use strftime for segment names
    '-hls_segment_type', 'mpegts',
    '-hls_segment_filename', path.join(streamDir, segmentPattern),  // Channel-specific segment naming
    '-start_number', '0',           // Start segment numbering from 0
    '-hls_allow_cache', '0',         // Disable caching for live streams
    path.join(streamDir, m3u8File)
  ], {
    stdio: ['pipe', 'pipe', 'pipe']  // Explicitly set stdout to pipe for channel 2 debugging
  });

  console.log(`[${deviceId}] FFmpeg spawned for ${cameraName} camera (channel ${channel}) with PID=${ffmpeg.pid}`);
  
  // Log FFmpeg stdin status for channel 2
  if (channel === 2) {
    console.log(`[${deviceId}] Cabin camera FFmpeg stdin writable: ${ffmpeg.stdin.writable}, destroyed: ${ffmpeg.stdin.destroyed}`);
  }
  
  ffmpeg.on('error', (err) => {
    if (err.code === 'ENOENT') {
      console.error(`❌ FFmpeg not found! Install with: sudo apt-get install ffmpeg`);
    } else {
      console.error(`[${deviceId}] ${cameraName} camera FFmpeg error (channel ${channel}): ${err.message}`);
    }
    deviceStreams.delete(channel);
    if (deviceStreams.size === 0) {
    videoStreams.delete(deviceId);
    }
  });
  
  // Track bytes written to FFmpeg (reduced logging)
  let ffmpegBytesWritten = 0;
  const originalStdinWrite = ffmpeg.stdin.write.bind(ffmpeg.stdin);
  ffmpeg.stdin.write = function(chunk) {
    ffmpegBytesWritten += chunk.length;
    // Only log first write and then every 500KB (reduced from 50KB)
    if (ffmpegBytesWritten <= 1000 || (ffmpegBytesWritten % 500000) === 0) {
      // Silent - too verbose
    }
    return originalStdinWrite(chunk);
  };
  
  ffmpeg.stderr.on('data', (data) => {
    const log = data.toString();
    // For channel 2, log all stderr to debug empty m3u8 issue
    const isChannel2 = channel === 2;
    const lines = log.split('\n').filter(l => l.trim());
    lines.forEach(line => {
      const lower = line.toLowerCase();
      // Log all stderr for channel 2 (to debug), or errors for channel 1
      if (isChannel2) {
        // Log everything for channel 2, but throttle verbose messages
        if (!lower.includes('frame=') || line.includes('error') || line.includes('warning') || line.includes('fatal')) {
          console.log(`FFmpeg[${deviceId}:ch${channel}] ${line.trim()}`);
        }
      } else if (lower.includes('error') || 
          (lower.includes('warning') && (lower.includes('invalid') || lower.includes('failed'))) ||
          lower.includes('fatal')) {
        console.log(`FFmpeg[${deviceId}:ch${channel}] ${line.trim()}`);
      }
    });
  });
  
  // Log when FFmpeg stdout receives data (for channel 2 debugging)
  if (channel === 2) {
    ffmpeg.stdout.on('data', (data) => {
      console.log(`FFmpeg[${deviceId}:ch${channel}] stdout: ${data.length} bytes`);
    });
  }

  ffmpeg.on('close', (code, signal) => {
    if (code !== 0) {
      console.warn(`[${deviceId}] ${cameraName} camera FFmpeg (channel ${channel}) stopped with code ${code}, signal=${signal}`);
    } else {
      console.log(`[${deviceId}] ${cameraName} camera FFmpeg (channel ${channel}) exited normally`);
    }
    deviceStreams.delete(channel);
    if (deviceStreams.size === 0) {
    videoStreams.delete(deviceId);
    }
  });
  
  // Log when FFmpeg stdin is closed (for channel 2 debugging)
  if (channel === 2) {
    ffmpeg.stdin.on('close', () => {
      console.warn(`[${deviceId}] Cabin camera FFmpeg stdin closed!`);
    });
    ffmpeg.stdin.on('error', (err) => {
      console.error(`[${deviceId}] Cabin camera FFmpeg stdin error:`, err.message);
    });
  }

  deviceStreams.set(channel, ffmpeg);
  console.log(`[${deviceId}] ${cameraName} camera HLS stream started: ${streamDir}/${m3u8File}`);
  
  // Monitor for first segment creation and continuously update playlist for channel 2
  const m3u8Path = path.join(streamDir, m3u8File);
  let checkCount = 0;
  let lastSegmentCount = 0;
  let streamReadyLogged = false;
  // Check every 1 second for channel 2 (to keep playlist updated), 2 seconds for channel 1
  const checkIntervalMs = channel === 2 ? 1000 : 2000;
  const checkInterval = setInterval(() => {
    checkCount++;
    if (fs.existsSync(m3u8Path)) {
      try {
        const stats = fs.statSync(m3u8Path);
        const content = fs.readFileSync(m3u8Path, 'utf8');
        if (content.includes('#EXTM3U') && content.includes('.ts')) {
          if (!streamReadyLogged) {
            console.log(`[${deviceId}] ${cameraName} camera HLS stream ready: ${m3u8File} (${content.split('.ts').length - 1} segments, size=${stats.size})`);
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
                
                const segmentsToInclude = sortedSegments.slice(-10);
                const firstSegmentNum = segmentsToInclude[0] ? parseInt(segmentsToInclude[0].match(/\d+/)?.[0] || '0') : 0;
                const currentLatestSeg = sortedSegments[sortedSegments.length - 1];
                const oldCount = lastSegmentCount;
                
                // Update playlist if segment count changed
                if (sortedSegments.length !== lastSegmentCount || !content.includes(currentLatestSeg)) {
                  let playlist = '#EXTM3U\n';
                  playlist += '#EXT-X-VERSION:3\n';
                  playlist += '#EXT-X-TARGETDURATION:2\n';
                  playlist += `#EXT-X-MEDIA-SEQUENCE:${firstSegmentNum}\n`;
                  
                  segmentsToInclude.forEach(seg => {
                    playlist += `#EXTINF:1.0,\n`;
                    playlist += `${seg}\n`;
                  });
                  
                  fs.writeFileSync(m3u8Path, playlist, 'utf8');
                  lastSegmentCount = sortedSegments.length;
                  
                  // Log only when segment count changes (throttled)
                  if (oldCount !== sortedSegments.length && checkCount % 5 === 0) {
                    const chName = channel === 1 ? 'Road' : 'Cabin';
                    console.log(`[${deviceId}] Updated channel ${channel} (${chName}) playlist: ${segmentsToInclude.length} segments (latest: ${currentLatestSeg})`);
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
            // Check if segment files exist
            const segmentPattern = channel === 1 ? 'segment_ch1_*.ts' : 'segment_ch2_*.ts';
            const segmentFiles = fs.readdirSync(streamDir).filter(f => f.match(new RegExp(segmentPattern.replace('*', '\\d+'))));
            
            if (segmentFiles.length > 0) {
              try {
                // Sort segments by number
                const sortedSegments = segmentFiles.sort((a, b) => {
                  const numA = parseInt(a.match(/\d+/)?.[0] || '0');
                  const numB = parseInt(b.match(/\d+/)?.[0] || '0');
                  return numA - numB;
                });
                
                // Always update playlist manually (faster than waiting for FFmpeg)
                // Keep only last 10 segments for live streaming (or all if less than 10)
                const segmentsToInclude = sortedSegments.slice(-10);
                const firstSegmentNum = segmentsToInclude[0] ? parseInt(segmentsToInclude[0].match(/\d+/)?.[0] || '0') : 0;
                
                // Always update playlist to keep it live
                const currentLatestSeg = sortedSegments[sortedSegments.length - 1];
                const oldCount = lastSegmentCount;
                
                // Create/update HLS playlist
                let playlist = '#EXTM3U\n';
                playlist += '#EXT-X-VERSION:3\n';
                playlist += '#EXT-X-TARGETDURATION:2\n';
                playlist += `#EXT-X-MEDIA-SEQUENCE:${firstSegmentNum}\n`;
                
                segmentsToInclude.forEach(seg => {
                  playlist += `#EXTINF:1.0,\n`;
                  playlist += `${seg}\n`;
                });
                
                fs.writeFileSync(m3u8Path, playlist, 'utf8');
                lastSegmentCount = sortedSegments.length;
                
                // Log when segment count changes or every 10 seconds (throttled)
                if (oldCount !== sortedSegments.length || (checkCount % 10 === 0 && channel === 2)) {
                  const chName = channel === 1 ? 'Road' : 'Cabin';
                  console.log(`[${deviceId}] Updated channel ${channel} (${chName}) m3u8 playlist: ${segmentsToInclude.length} segments (total: ${sortedSegments.length}, latest: ${currentLatestSeg})`);
                }
              } catch (err) {
                if (checkCount % 10 === 0) {
                  console.error(`[${deviceId}] Failed to update channel ${channel} m3u8:`, err.message);
                }
              }
            }
          }
        }
      } catch (err) {
        // File might be locked, try again
        if (channel === 2 && checkCount % 5 === 0) {
          console.warn(`[${deviceId}] Cabin camera m3u8 file read error:`, err.message);
        }
      }
    } else {
      // Log every 5 seconds for channel 2 if file doesn't exist
      if (channel === 2 && checkCount % 5 === 0) {
        const ffmpegRunning = ffmpeg && !ffmpeg.killed;
        const ffmpegExitCode = ffmpeg ? (ffmpeg.exitCode !== null ? ffmpeg.exitCode : 'running') : 'null';
        console.warn(`[${deviceId}] Cabin camera m3u8 file does not exist after ${checkCount} seconds: ${m3u8Path}, FFmpeg running=${ffmpegRunning}, exitCode=${ffmpegExitCode}`);
        // Check if FFmpeg is still running
        if (ffmpeg && ffmpeg.killed) {
          console.error(`[${deviceId}] Cabin camera FFmpeg has been killed!`);
        }
      }
    }
  }, 1000);
  
  // Timeout after 60 seconds if stream doesn't become ready (longer for channel 2)
  setTimeout(() => {
    clearInterval(checkInterval);
    if (!fs.existsSync(m3u8Path)) {
      console.warn(`[${deviceId}] ${cameraName} camera HLS stream not ready after 60s: ${m3u8File} does not exist`);
      // Check FFmpeg status
      if (ffmpeg) {
        console.warn(`[${deviceId}] ${cameraName} camera FFmpeg status: killed=${ffmpeg.killed}, pid=${ffmpeg.pid}`);
      }
    } else {
      const stats = fs.statSync(m3u8Path);
      const content = fs.readFileSync(m3u8Path, 'utf8');
      console.warn(`[${deviceId}] ${cameraName} camera m3u8 exists but not ready after 60s: size=${stats.size}, contentLength=${content.length}, hasExtM3U=${content.includes('#EXTM3U')}, hasSegments=${content.includes('.ts')}`);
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

  console.log(`Device ${deviceId} JT1078 context updated (remote=${remoteAddress})`);
  startHlsStreamer(deviceId);
  console.log(`HLS Stream: ${context.jt1078.videoServer.hlsUrl}/stream.m3u8`);
}

function handleJt1078PlatformMessage(socket, data, deviceIdHint, logStream, remoteAddress) {
  try {
    const packet = parseJt808Frame(data);
    if (!packet) {
      logToFile(logStream, `Invalid JT808 frame from ${deviceIdHint} in JT1078 handler`);
      return;
    }

    if (packet.msgId !== 0x4054) {
      const msg = `Expected 0x4054, got 0x${packet.msgId.toString(16).padStart(4, '0')} from ${deviceIdHint}`;
      console.log(msg);
      logToFile(logStream, msg);
      return;
    }

    const regInfo = parse4054RegistrationBody(packet.body);
    if (!regInfo) {
      logToFile(logStream, `Failed to parse 0x4054 body from ${deviceIdHint}`);
      return;
    }

    const logMsg =
      `JT1078 Platform Reg[${deviceIdHint}]: Platform=${regInfo.platformId}, ` +
      `Ver=${regInfo.version}, Serial=${packet.serialNo}, DevId=${regInfo.deviceId}`;
    console.log(logMsg);
    logToFile(logStream, logMsg);

    const deviceId = regInfo.deviceId || packet.deviceId || deviceIdHint;

    const ackPacket = build8001AckPacket(deviceId, packet.serialNo, 0x00, 0x4054);
    socket.write(ackPacket);
    console.log(`[${deviceId}] Sent 0x8001 ACK for 0x4054, origSerial=${packet.serialNo}`);
    logToFile(logStream, `[${deviceId}] Sent 0x8001 ACK for 0x4054`);

    const params = [];
    if (params.length) {
      const paramsPacket = build8103ParamsPacket(deviceId, params);
      socket.write(paramsPacket);
      console.log(`[${deviceId}] Sent 0x8103 JT1078 params`);
      logToFile(logStream, `[${deviceId}] Sent 0x8103 JT1078 params`);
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
  console.log(`[TCP-MEDIA:${MEDIA_UDP_PORT}] Device connected: ${remote}`);
  
  let buffer = Buffer.alloc(0);
  let tcpPacketCount = 0;
  let deviceIdForSocket = null; // Track which device this socket belongs to
  
  socket.on('data', (data) => {
    // Log first data received for debugging
    if (tcpPacketCount === 0) {
      console.log(`[TCP-MEDIA:${MEDIA_UDP_PORT}] Received first data (${data.length} bytes) from ${remote}`);
    }
    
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
          console.log(`[TCP-MEDIA] Device ${deviceId} connected for media streaming (first ${data.length} bytes received)`);
        }
      } else {
        // Log if magic number doesn't match
        if (tcpPacketCount === 0) {
          console.warn(`[TCP-MEDIA:${MEDIA_UDP_PORT}] Invalid magic number: ${buffer.readUInt32BE(0).toString(16)} (expected 0x30316364)`);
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
    console.error(`[TCP-MEDIA:${MEDIA_UDP_PORT}] Socket error from ${remote}: ${err.message}`);
    if (deviceIdForSocket) {
      tcpMediaSockets.delete(deviceIdForSocket);
    }
  });
  
  socket.on('close', () => {
    if (deviceIdForSocket) {
      console.log(`[TCP-MEDIA] Device ${deviceIdForSocket} disconnected (${tcpPacketCount} packets)`);
      tcpMediaSockets.delete(deviceIdForSocket);
    }
    // Silent if device ID not identified
  });
});

tcpMediaServer.listen(MEDIA_UDP_PORT, '0.0.0.0', () => {
  console.log(`[TCP-MEDIA:${MEDIA_UDP_PORT}] Listening for JT1078 media over TCP on port ${MEDIA_UDP_PORT}`);
});

// -------------------- SHARED JT1078 PACKET PROCESSOR --------------------
// Processes JT1078 RTP packets from either TCP or UDP
function processJt1078Packet(videoPacket, protocol, sourceInfo) {
  const PAYLOAD_OFFSET = 30;
  const isUDP = protocol === 'UDP';
  const packetSource = isUDP ? sourceInfo : `${sourceInfo}`;
  
  if (videoPacket.length < PAYLOAD_OFFSET) {
    return;
  }

  // Validate JT1078 magic number (bytes 0-3)
  if (videoPacket.readUInt32BE(0) !== 0x30316364) {
    return;
  }
  
  // Validate RTP version (byte 4, bits 0-1 should be 2)
  const rtpVersion = (videoPacket[4] >> 6) & 0x03;
  if (rtpVersion !== 2) {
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
  const dataBodyLength = videoPacket.readUInt16BE(28);

  const context = getDeviceContext(deviceId);
      
  // Log first few packets
  if (!context) {
        console.log(
      `[${protocol}:${MEDIA_UDP_PORT}] JT1078 packet from ${packetSource}: ` +
      `deviceId=${deviceId}, channel=${logicalChannel}, type=${dataTypeName}, ` +
      `serial=${packetSerial}, bodyLen=${dataBodyLength}`
    );
  }
  
  if (context && context.jt1078?.registered) {
    // Track packet loss for 0x9105 status notifications
    if (!packetLossTrackers.has(deviceId)) {
      packetLossTrackers.set(deviceId, new Map());
    }
    const deviceTracker = packetLossTrackers.get(deviceId);
    if (!deviceTracker.has(logicalChannel)) {
      deviceTracker.set(logicalChannel, { expected: packetSerial, received: 0, lastSerial: packetSerial });
    }
    const channelTracker = deviceTracker.get(logicalChannel);
    
    // Calculate packet loss
    const expectedSerial = (channelTracker.lastSerial + 1) & 0xffff;
    if (packetSerial !== expectedSerial && packetSerial !== channelTracker.lastSerial) {
      let lost = 0;
      if (packetSerial > channelTracker.lastSerial) {
        lost = packetSerial - expectedSerial;
    } else {
        lost = (0x10000 - expectedSerial) + packetSerial;
      }
      channelTracker.expected += lost;
    }
    channelTracker.received++;
    channelTracker.lastSerial = packetSerial;
    
    // Process video frames (dataType 0, 1, 2) and only channel 1 for now
    // dataType 0 = audio+video (but JT1078 typically sends them separately)
    // dataType 1 = video P-frame
    // dataType 2 = video B-frame  
    // dataType 3 = audio frame (we skip for now since FFmpeg is video-only)
    // Note: Audio comes in separate packets (dataType 3), we're not processing it yet
    if (dataType >= 3) {
      // Skip audio frames for now - they come in separate packets
      // TODO: Implement audio stream merging if needed
      return;
    }
    
    // Process both channels 1 and 2 separately
    // Channel 1 = Road camera, Channel 2 = Cabin camera
    if (logicalChannel !== 1 && logicalChannel !== 2) {
      // Silent - only process channels 1 and 2
      return;
    }
    
    // Get the FFmpeg process for this specific channel
    const deviceStreams = videoStreams.get(deviceId);
    const cameraName = logicalChannel === 1 ? 'Road' : logicalChannel === 2 ? 'Cabin' : `Channel ${logicalChannel}`;
    
    if (!deviceStreams) {
      // No streams initialized yet - start one for this channel
      console.log(`[${deviceId}] No device streams map, starting ${cameraName} camera FFmpeg for channel ${logicalChannel}...`);
      startHlsStreamer(deviceId, logicalChannel);
      return; // Will process next packet
    }
    
    const ffmpeg = deviceStreams.get(logicalChannel);
    if (!ffmpeg || ffmpeg.killed) {
      // Start stream for this channel if not running
      console.log(`[${deviceId}] ${cameraName} camera FFmpeg not running (exists=${!!ffmpeg}, killed=${ffmpeg?.killed}), starting...`);
      startHlsStreamer(deviceId, logicalChannel);
      return; // Will process next packet
    }
    
    // Debug: Log channel 2 status
    if (logicalChannel === 2) {
      if (channelTracker.received <= 10 || channelTracker.received % 100 === 0) {
        console.log(`[${deviceId}] Cabin camera: FFmpeg exists=${!!ffmpeg}, killed=${ffmpeg?.killed}, received=${channelTracker.received} packets`);
      }
    }
    
    if (ffmpeg && !ffmpeg.killed) {
      // Extract H.264 payload starting at byte 30 - Table 19
      const es = videoPacket.subarray(PAYLOAD_OFFSET);
      
      // Validate payload length
      if (es.length !== dataBodyLength && es.length < 100) {
        console.warn(
          `[${deviceId}] Payload length mismatch: header says ${dataBodyLength}, actual=${es.length}`
        );
      }
      
      // Log first packet for each channel
      if (channelTracker.received === 1) {
        const cameraName = logicalChannel === 1 ? 'Road' : logicalChannel === 2 ? 'Cabin' : `Channel ${logicalChannel}`;
        console.log(`[${deviceId}] ${cameraName} camera stream started: channel=${logicalChannel}, type=${dataTypeName}`);
      }
      
      // Log every 100th packet to confirm stream is active
      if (channelTracker.received % 100 === 0) {
        const cameraName = logicalChannel === 1 ? 'Road' : logicalChannel === 2 ? 'Cabin' : `Channel ${logicalChannel}`;
        console.log(`[${deviceId}] ${cameraName} camera: ${channelTracker.received} packets received`);
      }
      
      // Silent for routine packet processing - only log every 50000 packets
      if ((channelTracker.received % 50000) === 0) {
        console.log(`[${deviceId}] Processed ${channelTracker.received} packets (channel ${logicalChannel})`);
      }
      
      try {
        const written = ffmpeg.stdin.write(es);
        // Log first few writes for channel 2 to debug empty m3u8 issue
        if (logicalChannel === 2 && channelTracker.received <= 5) {
          const cameraName = logicalChannel === 1 ? 'Road' : logicalChannel === 2 ? 'Cabin' : `Channel ${logicalChannel}`;
          console.log(`[${deviceId}] Writing packet ${channelTracker.received} to ${cameraName} camera FFmpeg (${es.length} bytes, written=${written})`);
        }
        // Log first write for channel 1
        if (logicalChannel === 1 && channelTracker.received === 1) {
          const cameraName = logicalChannel === 1 ? 'Road' : logicalChannel === 2 ? 'Cabin' : `Channel ${logicalChannel}`;
          console.log(`[${deviceId}] Writing first packet to ${cameraName} camera FFmpeg (${es.length} bytes)`);
        }
        if (!written) {
          // Backpressure - FFmpeg stdin buffer is full
          if (logicalChannel === 2) {
            console.warn(`[${deviceId}] Cabin camera FFmpeg stdin buffer full (backpressure)`);
          }
          ffmpeg.stdin.once('drain', () => {
            // Buffer drained, can continue
            if (logicalChannel === 2) {
              console.log(`[${deviceId}] Cabin camera FFmpeg stdin buffer drained`);
            }
          });
        }
      } catch (err) {
        const cameraName = logicalChannel === 1 ? 'Road' : logicalChannel === 2 ? 'Cabin' : `Channel ${logicalChannel}`;
        console.error(`[${deviceId}] Error writing to ${cameraName} camera FFmpeg (channel ${logicalChannel}): ${err.message}`);
        // If stdin is closed, try to restart FFmpeg
        if (err.code === 'EPIPE' || err.message.includes('write after end')) {
          console.warn(`[${deviceId}] ${cameraName} camera FFmpeg stdin closed, restarting...`);
          startHlsStreamer(deviceId, logicalChannel);
        }
    }
  } else {
      if (channelTracker.received <= 5) {
        console.log(`[${deviceId}] No active ffmpeg process, dropping ${protocol} packet from ${packetSource}`);
      }
    }
  }
}

// -------------------- UDP VIDEO SERVER --------------------
const videoServer = dgram.createSocket('udp4');
let packetCount = 0;
let lastPacketLog = 0;

videoServer.on('message', (videoPacket, rinfo) => {
  packetCount++;
  
  // Log first few packets and then periodically
  if (packetCount <= 5 || (packetCount - lastPacketLog) >= 100) {
    const firstBytes = videoPacket.subarray(0, Math.min(16, videoPacket.length)).toString('hex');
    console.log(`[UDP:${MEDIA_UDP_PORT}] Packet #${packetCount} from ${rinfo.address}:${rinfo.port}, len=${videoPacket.length}, first16=${firstBytes}`);
    lastPacketLog = packetCount;
  }
  
  // Process the UDP packet
  processJt1078Packet(videoPacket, 'UDP', `${rinfo.address}:${rinfo.port}`);
});

videoServer.on('listening', () => {
  const addr = videoServer.address();
  console.log(`JT1078 Video Server listening on UDP ${addr.address}:${addr.port}`);
});

videoServer.on('error', (err) => {
  console.error(`JT1078 Video Server error: ${err.message}`);
});

// Bind AFTER constants
//videoServer.bind(MEDIA_UDP_PORT, '0.0.0.0');
videoServer.bind(MEDIA_UDP_PORT,(err)=>{
  if(!err){
    console.log(`Video Server bound  on port ${MEDIA_UDP_PORT}`);
  }
  else{
    console.log(`Error in bound`,err);
  }
})

// -------------------- JVT1440 HANDLER --------------------
function handleJvt1440Message(socket, buf, deviceName, logStream, remoteAddress) {
  //  RAW LOGGING
  const hex = buf.toString('hex').toUpperCase();
  const ascii = buf.toString('utf8').replace(/[\r\n]+/g, ' ').trim();
  logToFile(logStream, `RAW HEX: ${hex}`);
  logToFile(logStream, `RAW ASCII: ${ascii}`);
 

  const asciiClean = ascii.trim();
  if (!asciiClean.startsWith('$|JIOVTS')) {
    console.log(`[${deviceName}] Not JVT1440 (missing JIOVTS header)`);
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
    console.log(`[${deviceName}] → LA OK: ${laResponse}`);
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

    const coords = {
      latitude: latDir === 'S' ? -lat : lat,
      longitude: lngDir === 'W' ? -lng : lng,
      speed: speed
    };

    
    logToFile(logStream, `Packet Type=${packetType} IMEI=${imei} Alert=${alertId} Lat=${coords.latitude} Lng=${coords.longitude} Speed=${speed} imei = ${imei}`);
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

  console.log(`[${deviceName}] UNKNOWN JVT1440 packetType=${packetType}`);
  logToFile(logStream, `UNKNOWN packetType=${packetType} parts=${parts.length}`);
}


// -------------------- TCP DEVICE SERVERS --------------------
function createDeviceServer(port, deviceName, logStream) {
  const server = net.createServer((socket) => {
    const remoteAddress = `${socket.remoteAddress}:${socket.remotePort}`;
    console.log(`[${deviceName}] New connection from ${remoteAddress}`);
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
      const duration = ((Date.now() - connectionStartTime) / 1000).toFixed(1);
      const deviceInfo = (socket._lastDeviceId || lastDeviceId) ? ` device=${socket._lastDeviceId || lastDeviceId}` : '';
      console.log(`[${deviceName}] Connection closed: ${remoteAddress}${deviceInfo} (${duration}s, ${packetCount} packets)`);
      logToFile(logStream, `Connection closed from ${remoteAddress}`);
    });

    socket.on('error', (err) => {
      console.error(`[${deviceName}] Error: ${err.message}`);
      logToFile(logStream, `Error from ${remoteAddress}: ${err.message}`);
    });
  });

  server.listen(port, () => {
    console.log(`[${deviceName}] Listening on port ${port}`);
  });
  return server;
}

const servers = [
  createDeviceServer(9300,  'H20P Device Port 9300',  port9300Log),
  createDeviceServer(59828, 'H20P Device Port 59828', port59828Log),
  createDeviceServer(9301,  'JVT1440 Device Port 9301', port9301Log),
];

// -------------------- EXPRESS API --------------------
const app = express();

// Basic CORS middleware to allow Angular app (different origin) to call this API
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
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
      activeStream:  videoStreams.has(deviceId),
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
  
  // Send MEDIA_UDP_PORT for BOTH TCP and UDP (device may use either protocol)
  const packet = build9101StartAvPacket(deviceId, serialNo, {
    serverIp: PUBLIC_IP,
    tcpPort: MEDIA_UDP_PORT,  // Device may use TCP for media
    udpPort: MEDIA_UDP_PORT,  // Device may use UDP for media
    logicalChannel,
    dataType,    // 0=AV, 1=video, 2=intercom, 3=listening, 4=broadcast, 5=transparent
    streamType   // 0=main, 1=sub
  });

  console.log(`[${deviceId}] Sending 0x9101 start command for ${cameraName} camera (channel ${logicalChannel}, serial=${serialNo}, socket=${!!ctx.socket})`);
  if (!ctx.socket) {
    console.error(`[${deviceId}] ERROR: Cannot send 0x9101 - no socket available!`);
    return;
  }
  ctx.socket.write(packet);
}

// Start AV (video+audio) using JT1078-compliant 0x9101
// For now, to test multi-camera behaviour, we request channels 1 and 2.
app.post('/video/:deviceId/start', (req, res) => {
  const { deviceId } = req.params;
  const { dataType = 1, streamType = 1, channels } = req.body || {};
  let ctx = getDeviceContext(deviceId);

  console.log(`[API] POST /video/${deviceId}/start (channels=${channels || '[1,2]'})`);

  if (!ctx || !ctx.socket) {
    console.warn(`[${deviceId}] /video/start failed: device not connected (no socket)`);
    console.warn(`[${deviceId}] Device must connect via JT808 (port 9300/59828) and authenticate (0x0102) first`);
    return res.status(404).json({ 
      error: 'Device not connected', 
      message: `Device ${deviceId} must be connected via JT808 and authenticated before starting video. Check /devices endpoint to see connected devices.` 
    });
  }

  // Ensure device is registered for JT1078 video streaming
  if (!ctx.jt1078 || !ctx.jt1078.registered) {
    // Silent - auto-registration is routine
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
  if (channels !== undefined && channels !== null) {
    if (Array.isArray(channels) && channels.length > 0) {
      channelList = channels.map(ch => Number(ch) || 1).filter(ch => ch === 1 || ch === 2);
    } else if (typeof channels === 'number') {
      channelList = [channels === 1 || channels === 2 ? channels : 1];
    }
  }
  
  // Always ensure we request both channels for dual camera setup
  if (channelList.length === 0) {
    channelList = [1, 2];
  }

  channelList.forEach(ch => {
    const chNum = Number(ch) || 1;
    const cameraName = chNum === 1 ? 'Road' : chNum === 2 ? 'Cabin' : `Channel ${chNum}`;
    console.log(`[${deviceId}] Requesting ${cameraName} camera (channel ${chNum})...`);
    sendStartAvForChannel(deviceId, ctx, chNum, dataType, streamType);
  });

  // Always ensure FFmpeg is running for this device
  // Ensure FFmpeg streams are running for requested channels
  const deviceStreams = videoStreams.get(deviceId);
  const needsChannel1 = channelList.includes(1);
  const needsChannel2 = channelList.includes(2);
  
  if (needsChannel1) {
    const ch1Stream = deviceStreams?.get(1);
    if (!ch1Stream || ch1Stream.killed) {
      startHlsStreamer(deviceId, 1);
    }
  }
  
  if (needsChannel2) {
    const ch2Stream = deviceStreams?.get(2);
    if (!ch2Stream || ch2Stream.killed) {
      startHlsStreamer(deviceId, 2);
    }
  }
  
  // Log which channels are active
  if (deviceStreams) {
    const activeChannels = [];
    if (deviceStreams.get(1) && !deviceStreams.get(1).killed) activeChannels.push('1');
    if (deviceStreams.get(2) && !deviceStreams.get(2).killed) activeChannels.push('2');
    if (activeChannels.length > 0) {
      console.log(`[${deviceId}] FFmpeg streams active for channels: ${activeChannels.join(', ')}`);
    }
  }
  
  return res.json({ success: true, deviceId, dataType, streamType, channels: channelList });
});

// Stop AV using JT1078-compliant 0x9102
app.post('/video/:deviceId/stop', (req, res) => {
  const { deviceId } = req.params;
  const { closeType = 0, channels } = req.body || {};
  const ctx = getDeviceContext(deviceId);

  console.log(`[API] POST /video/${deviceId}/stop (closeType=${closeType}, channels=${channels || 'all'})`);
  if (!ctx || !ctx.socket) {
    console.warn(`[${deviceId}] /video/stop failed: no socket`);
    return res.status(404).json({ error: 'Device not connected or no socket' });
  }

  // Determine which channels to stop
  // Default to stopping both channels 1 and 2 (same as start endpoint)
  let channelList = [1, 2];
  if (channels !== undefined && channels !== null) {
    if (Array.isArray(channels) && channels.length > 0) {
      channelList = channels.map(ch => Number(ch) || 1).filter(ch => ch === 1 || ch === 2);
    } else if (typeof channels === 'number') {
      channelList = [channels === 1 || channels === 2 ? channels : 1];
    }
  }
  
  if (channelList.length === 0) {
    channelList = [1, 2]; // Default to both
  }

  // Send stop command for each channel
  channelList.forEach(channel => {
    const serialNo = nextSerial();
    const packet = build9102ControlAvPacket(deviceId, serialNo, {
      logicalChannel: channel,
      controlInstr: 0x00, // close
      closeType,         // 0 both, 1 audio-only, 2 video-only
      newStreamType: 0x00
    });

    const cameraName = channel === 1 ? 'Road' : channel === 2 ? 'Cabin' : `Channel ${channel}`;
    console.log(`[${deviceId}] Sending 0x9102 stop command for ${cameraName} camera (channel ${channel}, serial=${serialNo})`);
    ctx.socket.write(packet);
  });
  
  // Clean up packet loss tracking and streams when video stops
  if (closeType === 0) { // Only cleanup if closing both audio and video
    packetLossTrackers.delete(deviceId);
    highPacketLossLogged.delete(deviceId); // Reset high packet loss logging for this device
    
    // Stop all FFmpeg processes for this device
    const deviceStreams = videoStreams.get(deviceId);
    if (deviceStreams) {
      deviceStreams.forEach((ffmpeg, channel) => {
        if (ffmpeg && !ffmpeg.killed) {
          try {
            ffmpeg.kill('SIGTERM');
          } catch (e) {
            // Ignore errors
          }
        }
      });
      videoStreams.delete(deviceId);
    }
  }
  
  return res.json({ success: true, deviceId, channels: channelList, closeType });
});

// Endpoint to receive audio from browser and forward to device via JT1078
// This MUST be defined BEFORE /audio/:deviceId/:command to avoid route conflict
app.post('/audio/:deviceId/send', express.raw({ type: '*/*', limit: '1mb' }), (req, res) => {
  const { deviceId } = req.params;
  
  // Check if body exists and is a buffer
  if (!req.body) {
    console.error(`[API] POST /audio/${deviceId}/send: No request body`);
    return res.status(400).json({ error: 'No request body received' });
  }
  
  const audioSize = Buffer.isBuffer(req.body) ? req.body.length : (typeof req.body === 'string' ? Buffer.byteLength(req.body) : 0);
  
  if (audioSize === 0) {
    console.warn(`[API] POST /audio/${deviceId}/send: Empty request body`);
    return res.status(400).json({ error: 'Empty request body' });
  }
  
  // Silent for routine audio chunks - only log errors
  
  const ctx = getDeviceContext(deviceId);
  if (!ctx || !ctx.socket) {
    console.warn(`[${deviceId}] /audio/send failed: device not connected`);
    return res.status(404).json({ error: 'Device not connected' });
  }
  
  // Get TCP media socket for this device
  // For intercom, the device should connect to TCP media port when we send 0x9101 with dataType=2
  // If video is already streaming, the device might reuse that connection
  let mediaSocket = tcpMediaSockets.get(deviceId);
  
  if (!mediaSocket || mediaSocket.destroyed) {
    // Check if device has an active video stream - if so, the TCP media connection should exist
    // It might take a moment for the device to connect after starting intercom
    const hasVideoStream = videoStreams.has(deviceId);
    
    if (hasVideoStream) {
      // Device has video stream, so TCP media connection should exist
      // It might just not be in the map yet - wait a moment and check again
      // Throttle logging to avoid spam
      const now = Date.now();
      const lastLog = lastLogTime.get(deviceId)?.mediaSocket || 0;
      if (now - lastLog > 5000) { // Log max once per 5 seconds
        console.warn(`[${deviceId}] TCP media socket not found but video stream active - device may be connecting`);
        if (!lastLogTime.has(deviceId)) {
          lastLogTime.set(deviceId, {});
        }
        lastLogTime.get(deviceId).mediaSocket = now;
      }
      return res.status(503).json({ 
        error: 'Device media connection establishing',
        message: 'Device is connecting to media port. Please retry in a moment.'
      });
    }
    
    // No video stream and no media socket - device needs to start a stream first
    console.warn(`[${deviceId}] No active TCP media socket for sending audio`);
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

// Build JT1078 audio packet (Table 19 format)
// audioData: Buffer containing audio payload (should be G.711 PCM, but accepting any for now)
function buildJt1078AudioPacket(deviceId, audioData) {
  const PAYLOAD_OFFSET = 30;
  const bodyLength = audioData.length;
  const packet = Buffer.alloc(PAYLOAD_OFFSET + bodyLength);
  
  // Bytes 0-3: Magic number (0x30 0x31 0x63 0x64)
  packet.writeUInt32BE(0x30316364, 0);
  
  // Byte 4: RTP version (0x80 = version 2, no padding, no extension, no CSRC count)
  packet[4] = 0x80;
  
  // Bytes 5-6: Packet serial number (increment per device)
  if (!audioPacketSerials.has(deviceId)) {
    audioPacketSerials.set(deviceId, 0);
  }
  const serial = (audioPacketSerials.get(deviceId) + 1) & 0xffff;
  audioPacketSerials.set(deviceId, serial);
  packet.writeUInt16BE(serial, 5);
  
  // Byte 7: Reserved (0x00)
  packet[7] = 0x00;
  
  // Bytes 8-13: SIM card number (BCD, 6 bytes)
  // Convert deviceId to BCD format
  const deviceIdPadded = deviceId.padStart(12, '0').substring(0, 12);
  for (let i = 0; i < 6; i++) {
    const digit1 = parseInt(deviceIdPadded[i * 2] || '0', 10);
    const digit2 = parseInt(deviceIdPadded[i * 2 + 1] || '0', 10);
    packet[8 + i] = ((digit1 << 4) | digit2) & 0xff;
  }
  
  // Byte 14: Logical channel number (1 for intercom)
  packet[14] = 1;
  
  // Byte 15: Data type (upper 4 bits = 3 for audio) and subpacket mark (lower 4 bits = 0 for single packet)
  packet[15] = (3 << 4) | 0x00; // dataType=3 (audio), subpacket=0
  
  // Bytes 16-19: Timestamp (4 bytes, milliseconds since epoch)
  const timestamp = Date.now();
  packet.writeUInt32BE(timestamp & 0xffffffff, 16);
  
  // Bytes 20-27: Reserved/other fields (set to 0)
  packet.fill(0, 20, 28);
  
  // Bytes 28-29: Data body length
  packet.writeUInt16BE(bodyLength, 28);
  
  // Bytes 30+: Audio payload
  audioData.copy(packet, PAYLOAD_OFFSET);
  
  return packet;
}

// Audio control API: maps to JT1078 0x9101/0x9102 audio semantics
app.post('/audio/:deviceId/:command', (req, res) => {
  const { deviceId, command } = req.params;
  const ctx = getDeviceContext(deviceId);

  console.log(`[API] POST /audio/${deviceId}/${command}`);
  if (!ctx || !ctx.socket) {
    console.warn(`[${deviceId}] /audio/${command} failed: no socket`);
    return res.status(404).json({ error: 'Device not connected or no socket' });
  }

  const cmd = command.toLowerCase();
  const serialNo = nextSerial();

  if (cmd === 'start-listen') {
    const packet = build9101StartAvPacket(deviceId, serialNo, {
      serverIp: PUBLIC_IP,
      tcpPort: MEDIA_UDP_PORT,  // Device may use TCP for media
      udpPort: MEDIA_UDP_PORT,
      logicalChannel: 1,
      dataType: 3,  // listening (audio only from terminal) [file:202]
      streamType: 0
    });
    // Silent - routine command
    ctx.socket.write(packet);
  } else if (cmd === 'start-intercom') {
    const packet = build9101StartAvPacket(deviceId, serialNo, {
      serverIp: PUBLIC_IP,
      tcpPort: MEDIA_UDP_PORT,  // Device may use TCP for media
      udpPort: MEDIA_UDP_PORT,
      logicalChannel: 1,
      dataType: 2,  // two-way intercom [file:202]
      streamType: 0
    });
    // Silent - routine command
    ctx.socket.write(packet);
  } else if (cmd === 'stop-audio') {
    const packet = build9102ControlAvPacket(deviceId, serialNo, {
      logicalChannel: 1,
      controlInstr: 0x00,
      closeType: 0x01, // close only audio, keep video [file:202]
      newStreamType: 0x00
    });
    // Silent - routine command
    ctx.socket.write(packet);
  } else {
    console.warn(`Unsupported audio command "${command}" for ${deviceId}`);
    return res.status(400).json({ error: 'Unsupported audio command' });
  }

  res.json({ success: true, deviceId, command: cmd, serialNo });
});

// Check if stream is ready endpoint
app.get('/streams/:deviceId/ready', (req, res) => {
  const { deviceId } = req.params;
  const { channel } = req.query;
  const channelNum = channel ? parseInt(channel) : 1;
  
  // Check specific channel or default to channel 1
  const m3u8File = channelNum === 1 ? 'stream_ch1.m3u8' : 'stream_ch2.m3u8';
  const m3u8Path = path.join(__dirname, 'streams', deviceId, m3u8File);
  
  try {
    if (fs.existsSync(m3u8Path)) {
      const stats = fs.statSync(m3u8Path);
      const content = fs.readFileSync(m3u8Path, 'utf8');
      // Check if file has valid HLS content and at least one segment reference
      const hasExtM3U = content.includes('#EXTM3U');
      const hasSegments = content.includes('.ts') || content.includes('#EXTINF');
      // Less strict: just need EXTM3U and some content (segments might be in temp file)
      const isReady = hasExtM3U && stats.size > 0 && content.length > 10;
      
      // Log for debugging channel 2 issues
      if (channelNum === 2 && !isReady) {
        console.log(`[${deviceId}] Channel 2 stream check: exists=${true}, hasExtM3U=${hasExtM3U}, hasSegments=${hasSegments}, size=${stats.size}, contentLength=${content.length}`);
        if (content.length > 0 && content.length < 200) {
          console.log(`[${deviceId}] Channel 2 m3u8 content preview: ${content.substring(0, 100)}`);
        }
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
    
    // Log if file doesn't exist
    if (channelNum === 2) {
      console.log(`[${deviceId}] Channel 2 stream file does not exist: ${m3u8Path}`);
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
  
  // For .m3u8 files, check if they exist and are valid before serving
  if (req.path.endsWith('.m3u8')) {
    const filePath = path.join(__dirname, 'streams', req.path);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Stream not ready yet' });
    }
    
    // Validate m3u8 file content
    try {
      const stats = fs.statSync(filePath);
      if (stats.size === 0) {
        console.log(`[HLS] Empty m3u8 file requested: ${req.path}`);
        return res.status(503).json({ error: 'Stream file is empty, not ready yet' });
      }
      
      const content = fs.readFileSync(filePath, 'utf8');
      if (!content.includes('#EXTM3U')) {
        console.log(`[HLS] Invalid m3u8 file (no EXTM3U): ${req.path}, size=${stats.size}, preview=${content.substring(0, 100)}`);
        return res.status(503).json({ error: 'Stream file is invalid, not ready yet' });
      }
      
      // Log channel 2 requests for debugging
      if (req.path.includes('stream_ch2.m3u8')) {
        console.log(`[HLS] Serving channel 2 m3u8: ${req.path}, size=${stats.size}, segments=${(content.match(/\.ts/g) || []).length}`);
      }
    } catch (err) {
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

app.listen(HTTP_PORT, () => {
  console.log(`HTTP API listening on port ${HTTP_PORT}`);
  console.log(`📺 Video Player: http://${PUBLIC_IP}:${HTTP_PORT}/`);
});

// -------------------- PERIODIC 0x9105 STATUS NOTIFICATIONS --------------------
// Send 0x9105 status notifications every 5 seconds for active video streams
// As per JT1078 spec: "the platform sends notification packets to the terminal according to the set time interval"
setInterval(() => {
  packetLossTrackers.forEach((deviceTracker, deviceId) => {
    const ctx = getDeviceContext(deviceId);
    if (!ctx || !ctx.socket || !ctx.jt1078?.registered) {
      return; // Device not connected or not registered
    }
    
    deviceTracker.forEach((channelTracker, logicalChannel) => {
      // Calculate packet loss rate (0.0 to 1.0)
      const totalExpected = channelTracker.expected || 1;
      const totalReceived = channelTracker.received || 0;
      const packetLossRate = Math.max(0, Math.min(1, (totalExpected - totalReceived) / totalExpected));
      
      // Only send if we've received at least some packets
      if (totalReceived > 0) {
        const serialNo = nextSerial();
        const packet = build9105StatusNotification(deviceId, serialNo, logicalChannel, packetLossRate);
        try {
          ctx.socket.write(packet);
          // Only log if packet loss is very high (>20%) to reduce log spam
          // Log only once per device/channel connection to avoid spam
          if (packetLossRate > 0.20) {
            if (!highPacketLossLogged.has(deviceId)) {
              highPacketLossLogged.set(deviceId, new Set());
            }
            const loggedChannels = highPacketLossLogged.get(deviceId);
            
            if (!loggedChannels.has(logicalChannel)) {
              console.warn(
                `[${deviceId}] High packet loss: channel=${logicalChannel}, ` +
                `loss=${(packetLossRate * 100).toFixed(1)}%, expected=${totalExpected}, received=${totalReceived}`
              );
              loggedChannels.add(logicalChannel);
            }
          }
        } catch (err) {
          console.error(`[${deviceId}] Error sending 0x9105 status notification: ${err.message}`);
        }
      }
    });
  });
}, 5000); // Send every 5 seconds

// -------------------- GRACEFUL SHUTDOWN --------------------
process.on('SIGINT', () => {
  console.log('Shutting down...');
  servers.forEach(server => server.close());
  [port9300Log, port59828Log, port9301Log].forEach(stream => stream.end());
  videoServer.close();
  // Kill all FFmpeg processes for all devices and channels
  videoStreams.forEach((deviceStreams) => {
    deviceStreams.forEach((proc) => {
      try {
        proc.kill('SIGTERM');
      } catch (e) {
        // Ignore errors
      }
    });
  });
  process.exit();
});