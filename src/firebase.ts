import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  projectId: "grand-haiku-mttsj",
  appId: "1:1085678882574:web:d5f54209d09077789a115f",
  apiKey: "AIzaSyAw58Gulc63HctMdUWoNy6GGu2V2dt8Abo",
  authDomain: "grand-haiku-mttsj.firebaseapp.com",
  storageBucket: "grand-haiku-mttsj.firebasestorage.app",
  messagingSenderId: "1085678882574",
  measurementId: ""
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, "ai-studio-4d0f4668-b3ed-4437-9694-4c01edf7a82c");
export const storage = getStorage(app);
