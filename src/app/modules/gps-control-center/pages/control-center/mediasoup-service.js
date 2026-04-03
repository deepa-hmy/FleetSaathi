const mediasoup = require('mediasoup');
const config = {
  worker: {
    rtcMinPort: 40000,
    rtcMaxPort: 49999,
    logLevel: 'warn',
    logTags: [
      'info',
      'ice',
      'dtls',
      'rtp',
      'srtp',
      'rtcp',
      // 'rtx',
      // 'bwe',
      // 'score',
      // 'simulcast',
      // 'svc',
      // 'sctp',
    ],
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
          'profile-level-id': '42e02a',  // baseline level 4.2 (device stream can exceed level 3.0)
          'level-asymmetry-allowed': 1
        }
      }
    ]
  },
  webRtcTransport: {
    listenIps: [
      {
        ip: '0.0.0.0',
        announcedIp: '173.212.240.245' // PUBLIC_IP from server.js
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
      this.worker = await mediasoup.createWorker(config.worker);
      
      this.worker.on('died', () => {
        console.error('mediasoup worker died, exiting in 2 seconds... [pid:%d]', this.worker.pid);
        setTimeout(() => process.exit(1), 2000);
      });

      this.router = await this.worker.createRouter({ mediaCodecs: config.router.mediaCodecs });
      console.log('Mediasoup worker and router initialized');
    } catch (err) {
      console.error('Failed to initialize Mediasoup:', err);
    }
  }

  // Create a PlainTransport and Producer for FFmpeg
  async createFfmpegProducer(deviceId, channel, kind = 'video') {
    const transport = await this.router.createPlainTransport(config.plainTransport);
    
    let rtpParameters;
    
    if (kind === 'audio') {
      // Audio RTP Parameters (Opus)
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
            ssrc: 22222222 + (Number(channel) || 0) // Unique SSRC per channel for audio
          }
        ]
      };
    } else {
      // Video RTP Parameters (H.264)
      rtpParameters = {
        codecs: [
          {
            mimeType: 'video/H264',
            clockRate: 90000,
            payloadType: 96,
            parameters: {
              'packetization-mode': 1,
              'profile-level-id': '42e02a',  // baseline level 4.2 (device stream can exceed level 3.0)
              'level-asymmetry-allowed': 1
            }
          }
        ],
        encodings: [
          {
            ssrc: 11111111 + (Number(channel) || 0) // Unique SSRC per channel for video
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
      ...config.webRtcTransport,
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
    // This is for WebRTC producers (browser), not FFmpeg
    // For FFmpeg, we call transport.produce() directly in server.js logic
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

module.exports = new MediasoupService();
