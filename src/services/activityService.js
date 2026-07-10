import { collection, getDocs, addDoc, query, orderBy, limit } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";

const activityRef = collection(db, "activity_logs");

export const logActivity = async (action, details, user = "Akshay") => {
  try {
    const log = {
      action,
      details,
      user,
      timestamp: new Date().toISOString(),
    };
    await addDoc(activityRef, log);
  } catch (error) {
    console.error("Failed to log activity:", error);
  }
};

export const getActivityLogs = async (maxCount = 50) => {
  try {
    const snapshot = await getDocs(activityRef);
    const list = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    return list.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, maxCount);
  } catch (error) {
    console.error("Failed to fetch activity logs:", error);
    return [];
  }
};
