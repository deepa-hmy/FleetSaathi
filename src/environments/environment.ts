// Copy values of environment.ts here for when you want to run the app locally.
export const environment: any = {
  firebase: {
    apiKey: "AIzaSyCDvxf1UZbSYHMTNf4hd8Id11QoqU1lmtQ",
  authDomain: "fs-test-14f54.firebaseapp.com",
  databaseURL: "https://fs-test-14f54-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "fs-test-14f54",
  storageBucket: "fs-test-14f54.appspot.com",
  messagingSenderId: "105714982528",
  appId: "1:105714982528:web:8e89de077cd3f898d79065"
  },

  // Google Maps API Key
   googleMapsApiKey: 'AIzaSyBG4wBO4sL7x00N7vZtZ7scj5d48NFzPA0',

   // API URLs for GPS Control Center
 // apiUrl: 'http://localhost:5004/api',
  apiUrl: 'https://fs-gps.fleetsaathi.com/api',
  wsUrl: 'ws://localhost:5004',
  /** Set to true when the real-time backend (Socket.io on port 5004) is running. Avoids connection errors in dev. */
  realTimeSocketEnabled: false,

  // WebSocket configuration
  socketConfig: {
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000
  },
  
  // Map configuration
  mapConfig: {
    defaultCenter: { lat: 20.5937, lng: 78.9629 }, // Center of India
    defaultZoom: 6,
    minZoom: 3,
    maxZoom: 18
  },
 

  // firebase: {
  //   apiKey: "AIzaSyD2DbNgnincHf_XX1tPFDTbBEFBITDonuM",
  //   authDomain: "fs-prd.firebaseapp.com",
  //   databaseURL: "https://fs-prd-default-rtdb.asia-southeast1.firebasedatabase.app",
  //   projectId: "fs-prd",
  //   storageBucket: "fs-prd.appspot.com",
  //   messagingSenderId: "401036926997",
  //   appId: "1:401036926997:web:eac7dc9a5ded8650c7ae1c"
  // },
  /** JT1078/dashcam: domain (Apache proxies 443 → Node 9302). */
  hlsServer: 'https://fs-dashcam.fleetsaathi.com',
  /** API/HLS port: 0 = use default (443 for https). Set 9302 only when hitting IP directly. */
  hlsServerPort: 0,
  /** Fallback when domain fails (e.g. proxy down). */
  hlsServerFallback: 'http://173.212.240.245:9302',
  production: false,

  /** Hugging Face API token for FleetSaathi model (viditshah36/FleetSaathi). Optional fallback when Firebase aiChat is not configured (e.g. local dev). Production should use Firebase config (firebase functions:config:set hf.apikey="hf_..."). */
  huggingFaceApiKey: '',

  /** AI chatbot HTTP endpoint with CORS (use from localhost to avoid CORS). Deploy aiChatHttp and set this to e.g. https://us-central1-fs-test-14f54.cloudfunctions.net/aiChatHttp */
  aiChatHttpUrl: 'https://us-central1-fs-test-14f54.cloudfunctions.net/aiChatHttp',

  /** AI chatbot: your FleetSaathi Navigator Space. Gradio 6 uses /gradio_api prefix; endpoint from Space is fleet_saathi_bot. */
  gradioSpaceUrl: 'https://viditshah36-fleetsaathi.hf.space/gradio_api',
  /** Gradio API name — must match Space (e.g. fleet_saathi_bot for Gradio 6, or "navigate" if you set api_name in app.py). */
  gradioApiName: 'fleet_saathi_bot',
};
