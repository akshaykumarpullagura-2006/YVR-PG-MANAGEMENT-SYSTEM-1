import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
} from "firebase/firestore";

import { db } from "../firebase/firebaseConfig";

const foodRef = collection(db, "food");

export const getFoodMenu = async () => {
  const snapshot = await getDocs(foodRef);

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
};

export const addFoodMenuItem = async (item) => {
  return await addDoc(foodRef, item);
};

export const updateFoodMenuItem = async (id, item) => {
  const ref = doc(db, "food", id);
  return await updateDoc(ref, item);
};

export const deleteFoodMenuItem = async (id) => {
  const ref = doc(db, "food", id);
  return await deleteDoc(ref);
};
