// Copy values of environment.ts here for when you want to run the app locally.
import { gpstracktechVendorConfig } from './environment.vendor.shared';

export const environment = {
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
  production: true,

  /** Bundled in client — use backend proxy in production if the key must stay secret. */
  ...gpstracktechVendorConfig,
};
