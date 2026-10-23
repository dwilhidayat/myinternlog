import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import { firebaseConfig, isFirebaseConfigured } from '../config/firebase';

const effectiveConfig = isFirebaseConfigured()
  ? firebaseConfig
  : {
      apiKey: 'AIzaSyDemoKeyForLocalTestingOnly000000',
      authDomain: 'myinternlog-demo.firebaseapp.com',
      projectId: 'myinternlog-demo',
      storageBucket: 'myinternlog-demo.appspot.com',
      messagingSenderId: '1234567890',
      appId: '1:1234567890:web:abcdef123456',
    };

const app: FirebaseApp =
  getApps().length === 0 ? initializeApp(effectiveConfig) : getApps()[0];

export const auth: Auth = getAuth(app);
export const db: Firestore = getFirestore(app);
export const storage: FirebaseStorage = getStorage(app);

export default app;
