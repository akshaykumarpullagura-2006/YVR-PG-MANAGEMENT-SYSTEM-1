import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
} from "firebase/firestore";

import { db } from "../firebase/firebaseConfig";

const rentRef = collection(db, "rent");

export const getRents = async () => {
  const snapshot = await getDocs(rentRef);

  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  }));
};

export const addRent = async (rent) => {
  return await addDoc(rentRef, rent);
};

export const updateRent = async (id, rent) => {
  const ref = doc(db, "rent", id);
  return await updateDoc(ref, rent);
};

export const deleteRent = async (id) => {
  const ref = doc(db, "rent", id);
  return await deleteDoc(ref);
};