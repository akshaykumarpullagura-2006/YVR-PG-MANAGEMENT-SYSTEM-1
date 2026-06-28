import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyChEg5tHLUccuvxRg4RMoYcg-uJysBfPyU",
  authDomain: "hail-mary-aed63.firebaseapp.com",
  projectId: "hail-mary-aed63",
  storageBucket: "hail-mary-aed63.firebasestorage.app",
  messagingSenderId: "637635846840",
  appId: "1:637635846840:web:8c666440bc8cc2063b4a4d",
  measurementId: "G-1P39MCSJYQ",
};

const app = initializeApp(firebaseConfig);

const analytics = getAnalytics(app);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;