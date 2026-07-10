import React, { createContext, useContext, useState, useEffect } from "react";
import { getBuildings } from "../services/buildingService";

const BuildingContext = createContext();

export function BuildingProvider({ children }) {
  const [buildings, setBuildings] = useState([]);
  const [selectedBuilding, setSelectedBuildingState] = useState(() => {
    const stored = localStorage.getItem("selectedBuilding");
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {
        return null;
      }
    }
    return null;
  });
  const [loading, setLoading] = useState(true);

  const loadBuildings = async () => {
    try {
      const data = await getBuildings();
      setBuildings(data);
      
      if (data.length === 0) {
        setSelectedBuildingState(null);
        localStorage.removeItem("selectedBuilding");
      } else {
        const stored = localStorage.getItem("selectedBuilding");
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            const exists = data.find((b) => b.id === parsed.id || b.name === parsed.name);
            if (exists) {
              setSelectedBuildingState(exists);
              localStorage.setItem("selectedBuilding", JSON.stringify(exists));
            } else {
              setSelectedBuildingState(null);
              localStorage.removeItem("selectedBuilding");
            }
          } catch (e) {
            // Ignore parse errors
          }
        }
      }
    } catch (err) {
      console.error("Failed to load buildings in context:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBuildings();
  }, []);

  const setSelectedBuilding = (building) => {
    setSelectedBuildingState(building);
    if (building) {
      localStorage.setItem("selectedBuilding", JSON.stringify(building));
    } else {
      localStorage.removeItem("selectedBuilding");
    }
  };

  const refreshBuildings = async () => {
    setLoading(true);
    await loadBuildings();
  };

  return (
    <BuildingContext.Provider
      value={{
        buildings,
        selectedBuilding,
        setSelectedBuilding,
        loading,
        refreshBuildings,
      }}
    >
      {children}
    </BuildingContext.Provider>
  );
}

export function useBuilding() {
  const context = useContext(BuildingContext);
  if (!context) {
    throw new Error("useBuilding must be used within a BuildingProvider");
  }
  return context;
}
