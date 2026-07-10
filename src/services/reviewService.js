import {
  collection,
  getDocs,
  addDoc,
  doc,
  setDoc,
  getDoc,
  query,
  where,
  orderBy
} from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";

const reviewsRef = collection(db, "food_reviews");
const summariesRef = collection(db, "daily_summaries");

/**
 * Add an anonymous food review
 */
export const addFoodReview = async (reviewData) => {
  return await addDoc(reviewsRef, {
    ...reviewData,
    timestamp: new Date().toISOString(),
    anonymous: true,
  });
};

/**
 * Get all food reviews
 */
export const getFoodReviews = async () => {
  const snapshot = await getDocs(reviewsRef);
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
};

/**
 * Get reviews by building
 */
export const getFoodReviewsByBuilding = async (buildingName) => {
  if (!buildingName) return [];
  const q = query(reviewsRef, where("building", "==", buildingName));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
};

/**
 * Get daily AI summary for a specific date, building, and meal
 */
export const getDailyMealSummary = async (dateStr, buildingName, mealType) => {
  const docId = `${dateStr}_${buildingName.replace(/\s+/g, "_")}_${mealType}`;
  const docRef = doc(summariesRef, docId);
  const snap = await getDoc(docRef);
  if (snap.exists()) {
    return snap.data();
  }
  return null;
};

/**
 * Save daily AI summary for a specific date, building, and meal
 */
export const saveDailyMealSummary = async (dateStr, buildingName, mealType, summaryData) => {
  const docId = `${dateStr}_${buildingName.replace(/\s+/g, "_")}_${mealType}`;
  const docRef = doc(summariesRef, docId);
  await setDoc(docRef, {
    ...summaryData,
    date: dateStr,
    building: buildingName,
    mealType,
    updatedAt: new Date().toISOString(),
  });
};
