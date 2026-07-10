import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  doc,
  query,
  where,
  getDoc
} from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";

const messComplaintsRef = collection(db, "mess_complaints");

/**
 * Generate a unique short complaint ID, e.g., #M-4821
 */
const generateComplaintId = () => {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `M-${num}`;
};

/**
 * Add a public mess complaint
 */
export const addMessComplaint = async (complaintData) => {
  const customId = generateComplaintId();
  const timestamp = new Date().toISOString();
  
  const finalComplaint = {
    ...complaintData,
    complaintId: customId,
    status: "Submitted",
    date: new Date().toISOString().split("T")[0],
    timestamp,
    assignedTo: "Unassigned",
    internalNotes: "",
    history: [
      {
        status: "Submitted",
        note: "Complaint submitted successfully via QR portal.",
        timestamp,
      }
    ]
  };
  
  const docRef = await addDoc(messComplaintsRef, finalComplaint);
  return { id: docRef.id, ...finalComplaint };
};

/**
 * Get all mess complaints
 */
export const getMessComplaints = async () => {
  const snapshot = await getDocs(messComplaintsRef);
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
};

/**
 * Get mess complaints for a building
 */
export const getMessComplaintsByBuilding = async (buildingName) => {
  if (!buildingName) return [];
  const q = query(messComplaintsRef, where("building", "==", buildingName));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
};

/**
 * Update mess complaint (assign, change status, add notes, history)
 */
export const updateMessComplaint = async (id, updates) => {
  const ref = doc(db, "mess_complaints", id);
  
  // If status is changing, automatically add to history
  if (updates.status) {
    const docSnap = await getDoc(ref);
    if (docSnap.exists()) {
      const currentData = docSnap.data();
      if (currentData.status !== updates.status) {
        const historyItem = {
          status: updates.status,
          note: updates.statusChangeNote || `Status updated to ${updates.status}.`,
          timestamp: new Date().toISOString()
        };
        const currentHistory = currentData.history || [];
        updates.history = [...currentHistory, historyItem];
      }
    }
  }
  
  // Clean up helper parameters before writing to firestore
  const cleanUpdates = { ...updates };
  delete cleanUpdates.statusChangeNote;
  
  return await updateDoc(ref, cleanUpdates);
};

/**
 * Track a complaint using Complaint ID or Phone Number
 */
export const trackComplaints = async (identifier) => {
  if (!identifier) return [];
  const cleaned = identifier.trim();
  
  // Try searching by Complaint ID first
  const qId = query(messComplaintsRef, where("complaintId", "==", cleaned));
  const snapId = await getDocs(qId);
  if (!snapId.empty) {
    return snapId.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  }
  
  // Try searching by Phone Number
  const qPhone = query(messComplaintsRef, where("phone", "==", cleaned));
  const snapPhone = await getDocs(qPhone);
  return snapPhone.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};
