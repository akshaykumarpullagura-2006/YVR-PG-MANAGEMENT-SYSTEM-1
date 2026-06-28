import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
} from "firebase/firestore";

import { db } from "../firebase/firebaseConfig";

const roomRef = collection(db, "rooms");

export const getRooms = async () => {
  const snapshot = await getDocs(roomRef);

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
};

export const addRoom = async (room) => {
  return await addDoc(roomRef, room);
};

export const updateRoom = async (id, room) => {
  const ref = doc(db, "rooms", id);
  return await updateDoc(ref, room);
};

export const deleteRoom = async (id) => {
  const ref = doc(db, "rooms", id);
  return await deleteDoc(ref);
};

// IMPORTANT
export const getRoomsByBuilding = async (buildingName) => {
  const snapshot = await getDocs(roomRef);

  return snapshot.docs
    .map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }))
    .filter((room) => room.building === buildingName);
};