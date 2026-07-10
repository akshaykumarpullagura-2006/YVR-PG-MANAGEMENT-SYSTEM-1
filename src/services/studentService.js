import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  limit,
} from "firebase/firestore";

import { db } from "../firebase/firebaseConfig";
import { logActivity } from "./activityService";

const studentRef = collection(db, "students");

// Helper to set bed status
const updateBedStatus = async (building, roomNumber, bedNumber, status) => {
  try {
    const bedsRef = collection(db, "beds");
    const q = query(
      bedsRef,
      where("building", "==", building),
      where("roomNumber", "==", roomNumber),
      where("bedNumber", "==", bedNumber),
      limit(1)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      const bedDoc = snap.docs[0];
      await updateDoc(doc(db, "beds", bedDoc.id), { status });
    }
  } catch (error) {
    console.error("Error updating bed status:", error);
  }
};

export const getStudents = async () => {
  const snapshot = await getDocs(studentRef);
  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  }));
};

export const addStudent = async (student) => {
  const res = await addDoc(studentRef, student);
  
  // Set assigned bed status to Occupied
  if (student.building && student.room && student.bedNumber) {
    await updateBedStatus(student.building, student.room, student.bedNumber, "Occupied");
  }
  
  await logActivity(
    "Student Admitted",
    `Admitted ${student.name} in Room ${student.room || "N/A"} Bed ${student.bedNumber || "N/A"}`
  );
  return res;
};

export const updateStudent = async (id, student, oldStudentData = null) => {
  const ref = doc(db, "students", id);
  const res = await updateDoc(ref, student);

  // Handle transfer logic if room or bed changed
  if (oldStudentData && student.status === "Active") {
    const bedChanged = oldStudentData.bedNumber !== student.bedNumber || oldStudentData.room !== student.room;
    if (bedChanged) {
      // Release old bed
      if (oldStudentData.building && oldStudentData.room && oldStudentData.bedNumber) {
        await updateBedStatus(oldStudentData.building, oldStudentData.room, oldStudentData.bedNumber, "Available");
      }
      // Occupy new bed
      if (student.building && student.room && student.bedNumber) {
        await updateBedStatus(student.building, student.room, student.bedNumber, "Occupied");
      }
      await logActivity(
        "Student Transferred",
        `Transferred ${student.name} from Room ${oldStudentData.room} Bed ${oldStudentData.bedNumber} to Room ${student.room} Bed ${student.bedNumber}`
      );
    }
  }

  return res;
};

export const checkoutStudent = async (id, studentData) => {
  const ref = doc(db, "students", id);
  const time = new Date().toISOString().split("T")[0];
  const res = await updateDoc(ref, {
    status: "Left",
    checkoutDate: time
  });

  // Release bed
  if (studentData.building && studentData.room && studentData.bedNumber) {
    await updateBedStatus(studentData.building, studentData.room, studentData.bedNumber, "Available");
  }

  await logActivity(
    "Student Checked Out",
    `Checked out ${studentData.name} from Room ${studentData.room} Bed ${studentData.bedNumber}`
  );
  return res;
};

export const deleteStudent = async (id) => {
  // Fetch details first to release bed
  try {
    const snap = await getDocs(query(collection(db, "students")));
    const studentDoc = snap.docs.find(d => d.id === id);
    if (studentDoc) {
      const student = studentDoc.data();
      if (student.building && student.room && student.bedNumber) {
        await updateBedStatus(student.building, student.room, student.bedNumber, "Available");
      }
      await logActivity("Student Deleted", `Deleted student profile for ${student.name}`);
    }
  } catch (e) {
    console.error("Error during student deletion logic:", e);
  }

  const ref = doc(db, "students", id);
  return await deleteDoc(ref);
};