import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
} from "firebase/firestore";

import { db } from "../firebase/firebaseConfig";

const expenseRef = collection(db, "expenses");

export const getExpenses = async () => {
  const snapshot = await getDocs(expenseRef);

  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  }));
};

export const addExpense = async (expense) => {
  return await addDoc(expenseRef, expense);
};

export const updateExpense = async (id, expense) => {
  const ref = doc(db, "expenses", id);
  return await updateDoc(ref, expense);
};

export const deleteExpense = async (id) => {
  const ref = doc(db, "expenses", id);
  return await deleteDoc(ref);
};