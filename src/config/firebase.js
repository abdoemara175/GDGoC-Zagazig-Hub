import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export const FIREBASE_CONFIG = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDywkWG795Ft-THawY-pRSGjml9cCX-vg0',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'gdgoc-zagazig-hub.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'gdgoc-zagazig-hub',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'gdgoc-zagazig-hub.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '409035013508',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:409035013508:web:0962d9e7f3423749e531d1',
};

export const EMAIL_DOMAIN = import.meta.env.VITE_EMAIL_DOMAIN || 'gdg-zagazig.app';
export const APPS_SCRIPT_URL =
  import.meta.env.VITE_APPS_SCRIPT_URL ||
  'https://script.google.com/macros/s/AKfycbzOzT7eylQ_0PhvYBvgQh9N8jIW_N9FY8XQf4LpY8hBnODN_cviYJpMWyCxjRpHr2DQ/exec';

// Use Demo Mode if explicitly requested via VITE_DEMO_MODE=true or if no apiKey
export const IS_LIVE =
  import.meta.env.VITE_DEMO_MODE === 'true'
    ? false
    : Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.authDomain && FIREBASE_CONFIG.projectId);

const app = IS_LIVE
  ? getApps().find((a) => a.name === '[DEFAULT]') || initializeApp(FIREBASE_CONFIG)
  : null;

export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;

export function getSecondaryAuth() {
  if (!IS_LIVE) return null;
  const sec =
    getApps().find((a) => a.name === 'secondary-provisioner') ||
    initializeApp(FIREBASE_CONFIG, 'secondary-provisioner');
  return getAuth(sec);
}
