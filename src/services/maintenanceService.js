import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
} from "firebase/firestore";

import { db } from "../firebase/firebaseConfig";

const maintenanceRef = collection(db, "maintenance");

export const getMaintenance = async () => {
  const snapshot = await getDocs(maintenanceRef);

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
};

export const addMaintenance = async (task) => {
  return await addDoc(maintenanceRef, task);
};

export const updateMaintenance = async (id, task) => {
  const ref = doc(db, "maintenance", id);
  return await updateDoc(ref, task);
};

export const deleteMaintenance = async (id) => {
  const ref = doc(db, "maintenance", id);
  return await deleteDoc(ref);
};
