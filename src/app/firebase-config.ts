import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getDatabase } from 'firebase/database';
import { getAuth } from 'firebase/auth';
import { getStorage } from 'firebase/storage';
import { environment } from '../environments/environment';

// Initialize Firebase
export const firebaseApp = initializeApp(environment.firebase);

// Initialize services
export const firestore = getFirestore(firebaseApp);
export const realtimeDb = getDatabase(firebaseApp);
export const auth = getAuth(firebaseApp);
export const storage = getStorage(firebaseApp);

// Export for use in services
export const initFirebase = () => {
  console.log('Firebase initialized for GPS Control Center');
  return firebaseApp;
};