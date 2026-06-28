import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
} from "firebase/firestore";

import { db } from "../firebase/firebaseConfig";

const buildingRef = collection(db, "buildings");

export const getBuildings = async () => {
  const snapshot = await getDocs(buildingRef);

  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  }));
};

export const addBuilding = async (building) => {
  return await addDoc(buildingRef, building);
};

export const updateBuilding = async (id, building) => {
  const ref = doc(db, "buildings", id);
  return await updateDoc(ref, building);
};

export const deleteBuilding = async (id) => {
  const ref = doc(db, "buildings", id);
  return await deleteDoc(ref);
};
export const getBuildingNames = async () => {
  const snapshot = await getDocs(buildingRef);

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    name: doc.data().name,
  }));
};