// Proxy /api/* to Cloud Functions; /api/aiChat -> /aiChatHttp
const CLOUD_FUNCTIONS = 'https://us-central1-fs-test-14f54.cloudfunctions.net';

module.exports = {
  '/gpstracktech-vendor': {
    target: 'https://y.gpstracktech.com',
    secure: true,
    changeOrigin: true,
    logLevel: 'warn',
    pathRewrite: { '^/gpstracktech-vendor': '/api' },
  },
  '/jt1078': {
    target: 'http://173.212.240.245:9302',
    secure: false,
    changeOrigin: true,
    logLevel: 'info',
    pathRewrite: { '^/jt1078': '' },
  },
  '/api': {
    target: CLOUD_FUNCTIONS,
    secure: true,
    changeOrigin: true,
    logLevel: 'debug',
    pathRewrite: {
      '^/api/aiChat': '/aiChatHttp',
    },
  },
};
