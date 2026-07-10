import {
  collection,
  getDocs,
  setDoc,
  getDoc,
  doc,
} from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import { logActivity } from "./activityService";

const facilitiesRef = collection(db, "floor_facilities");

export const getFloorFacilities = async () => {
  const snapshot = await getDocs(facilitiesRef);
  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  }));
};

export const saveFloorFacilities = async (buildingName, floorNumber, facilities) => {
  const docId = `${buildingName.replace(/\s+/g, "_")}_floor_${String(floorNumber).replace(/\s+/g, "_")}`;
  const ref = doc(db, "floor_facilities", docId);
  const data = {
    building: buildingName,
    floor: isNaN(Number(floorNumber)) ? floorNumber : Number(floorNumber),
    facilities,
    updatedAt: new Date().toISOString()
  };
  const res = await setDoc(ref, data);
  await logActivity("Floor Facilities Updated", `Configured facilities for floor ${floorNumber} of ${buildingName}`);
  return res;
};

export const getFacilityTypes = async () => {
  const ref = doc(db, "settings", "facilities_config");
  const snap = await getDoc(ref);
  if (snap.exists() && snap.data().types) {
    return snap.data().types;
  }
  // Default static list as fallback
  return ["wifi", "roWater", "ac", "washingMachine", "geyser", "cctv", "lift"];
};

export const saveFacilityTypes = async (types) => {
  const ref = doc(db, "settings", "facilities_config");
  return await setDoc(ref, { types });
};
