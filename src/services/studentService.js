import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
} from "firebase/firestore";

import { db } from "../firebase/firebaseConfig";

const studentRef = collection(db, "students");

export const getStudents = async () => {
  const snapshot = await getDocs(studentRef);

  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  }));
};

export const addStudent = async (student) => {
  return await addDoc(studentRef, student);
};

export const updateStudent = async (id, student) => {
  const ref = doc(db, "students", id);
  return await updateDoc(ref, student);
};

export const deleteStudent = async (id) => {
  const ref = doc(db, "students", id);
  return await deleteDoc(ref);
};