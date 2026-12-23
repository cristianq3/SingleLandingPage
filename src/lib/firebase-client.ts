import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getFirestore, type Firestore } from 'firebase/firestore';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type Auth,
  type User,
} from 'firebase/auth';

export const FIREBASE_CONFIG = {
  projectId: 'soluweb-la',
  appId: '1:903844931058:web:82804f554e078e3af9376b',
  storageBucket: 'soluweb-la.firebasestorage.app',
  apiKey: 'AIzaSyBBguOuTWmUk1LnpPUvXOHMNDzEDe1HBQs',
  authDomain: 'soluweb-la.firebaseapp.com',
  messagingSenderId: '903844931058',
  measurementId: 'G-DY3ZKM7SCG',
};

export const ADMIN_EMAILS = [
  'cristianq3@gmail.com',
  'soluweb@gmail.com',
  'soluwebargentina@gmail.com',
];

let appInstance: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;
let authInstance: Auth | null = null;

export function getFirebaseApp(): FirebaseApp {
  if (!appInstance) {
    appInstance = getApps().length ? getApp() : initializeApp(FIREBASE_CONFIG);
  }
  return appInstance;
}

export function getFirebaseDb(): Firestore {
  if (!dbInstance) {
    dbInstance = getFirestore(getFirebaseApp());
  }
  return dbInstance;
}

export function getFirebaseAuth(): Auth {
  if (!authInstance) {
    authInstance = getAuth(getFirebaseApp());
  }
  return authInstance;
}

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function isAuthorizedAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

export { signInWithPopup, signInWithEmailAndPassword, signOut, onAuthStateChanged };
export type { User };
