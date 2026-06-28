import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";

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
const db = getFirestore(app);

const collections = ["buildings", "rooms", "beds", "students", "rent", "expenses", "inventory", "food", "maintenance", "complaints"];

async function inspect() {
  for (const name of collections) {
    console.log(`=== Collection: ${name} ===`);
    try {
      const snap = await getDocs(collection(db, name));
      console.log(`Count: ${snap.size}`);
      snap.forEach(doc => {
        console.log(`${doc.id}: ${JSON.stringify(doc.data())}`);
      });
    } catch (e) {
      console.error(`Error fetching ${name}:`, e.message);
    }
  }
}

inspect().then(() => process.exit(0));
