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

const staffRef = collection(db, "staff");

export const getStaff = async () => {
  const snapshot = await getDocs(staffRef);
  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  }));
};

export const addStaff = async (staff) => {
  const res = await addDoc(staffRef, staff);
  await logActivity("Staff Added", `Registered new staff member ${staff.name} (${staff.role})`);
  return res;
};

export const updateStaff = async (id, staff) => {
  const ref = doc(db, "staff", id);
  const res = await updateDoc(ref, staff);
  await logActivity("Staff Updated", `Updated details for staff member ${staff.name}`);
  return res;
};

export const deleteStaff = async (id, name) => {
  const ref = doc(db, "staff", id);
  const res = await deleteDoc(ref);
  await logActivity("Staff Deleted", `Removed staff member ${name || id}`);
  return res;
};
