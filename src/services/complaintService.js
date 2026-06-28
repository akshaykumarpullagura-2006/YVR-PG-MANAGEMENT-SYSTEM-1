import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
} from "firebase/firestore";

import { db } from "../firebase/firebaseConfig";

const complaintRef = collection(db, "complaints");

export const getComplaints = async () => {
  const snapshot = await getDocs(complaintRef);

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
};

export const addComplaint = async (complaint) => {
  return await addDoc(complaintRef, complaint);
};

export const updateComplaint = async (id, complaint) => {
  const ref = doc(db, "complaints", id);
  return await updateDoc(ref, complaint);
};

export const deleteComplaint = async (id) => {
  const ref = doc(db, "complaints", id);
  return await deleteDoc(ref);
};
