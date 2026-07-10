import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
} from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import { logActivity } from "./activityService";

const visitorRef = collection(db, "visitors");

export const getVisitors = async () => {
  const snapshot = await getDocs(visitorRef);
  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  }));
};

export const addVisitor = async (visitor) => {
  const res = await addDoc(visitorRef, visitor);
  await logActivity("Visitor Checked In", `${visitor.name} visited student ${visitor.studentVisited}`);
  return res;
};

export const updateVisitor = async (id, visitor) => {
  const ref = doc(db, "visitors", id);
  const res = await updateDoc(ref, visitor);
  return res;
};

export const deleteVisitor = async (id, name) => {
  const ref = doc(db, "visitors", id);
  const res = await deleteDoc(ref);
  return res;
};

export const checkoutVisitor = async (id, name) => {
  const ref = doc(db, "visitors", id);
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const res = await updateDoc(ref, {
    status: "Checked Out",
    checkOutTime: time
  });
  await logActivity("Visitor Checked Out", `${name || "Visitor"} left the premises`);
  return res;
};
