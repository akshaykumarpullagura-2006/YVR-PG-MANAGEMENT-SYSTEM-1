import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
} from "firebase/firestore";

import { db } from "../firebase/firebaseConfig";

const bedRef = collection(db, "beds");

export const getBeds = async () => {
  const snapshot = await getDocs(bedRef);

  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  }));
};

export const addBed = async (bed) => {
  return await addDoc(bedRef, bed);
};

export const updateBed = async (id, bed) => {
  const ref = doc(db, "beds", id);
  return await updateDoc(ref, bed);
};

export const deleteBed = async (id) => {
  const ref = doc(db, "beds", id);
  return await deleteDoc(ref);
};