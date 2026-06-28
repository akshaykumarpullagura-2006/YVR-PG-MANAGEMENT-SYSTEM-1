import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
} from "firebase/firestore";

import { db } from "../firebase/firebaseConfig";

const inventoryRef = collection(db, "inventory");

export const getInventory = async () => {
  const snapshot = await getDocs(inventoryRef);

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
};

export const addInventory = async (item) => {
  return await addDoc(inventoryRef, item);
};

export const updateInventory = async (id, item) => {
  const ref = doc(db, "inventory", id);
  return await updateDoc(ref, item);
};

export const deleteInventory = async (id) => {
  const ref = doc(db, "inventory", id);
  return await deleteDoc(ref);
};
