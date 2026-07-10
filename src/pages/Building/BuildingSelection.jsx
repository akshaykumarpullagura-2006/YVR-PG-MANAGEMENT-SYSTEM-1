import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Building2, Plus, Search } from "lucide-react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../../firebase/firebaseConfig";

import BuildingCard from "../../components/BuildingCard/BuildingCard";
import BuildingForm from "../../components/BuildingForm";
import { getBuildings, addBuilding } from "../../services/buildingService";
import { toast } from "sonner";
import { useBuilding } from "../../context/BuildingContext";

import "./BuildingSelection.css";

function BuildingSelection() {
  const navigate = useNavigate();
  const { setSelectedBuilding } = useBuilding();

  const [buildings, setBuildings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [opening, setOpening] = useState(false);
  const [search, setSearch] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [stats, setStats] = useState({});

  const loadBuildings = async () => {
    try {
      const data = await getBuildings();

      // Fetch dynamic stats in parallel
      const [roomsSnap, studentsSnap, rentSnap] = await Promise.all([
        getDocs(collection(db, "rooms")),
        getDocs(collection(db, "students")),
        getDocs(collection(db, "rent")),
      ]);

      const rooms = roomsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const students = studentsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const rents = rentSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      const statsMap = {};
      data.forEach(b => {
        const bRooms = rooms.filter(r => r.building === b.name);
        const bStudents = students.filter(s => s.building === b.name && s.status === "Active");
        
        // Capacity & Vacancy
        const totalBeds = bRooms.reduce((sum, r) => sum + Number(r.beds || 0), 0);
        const vacantBeds = Math.max(0, totalBeds - bStudents.length);

        // Sum revenue
        let revenue = 0;
        rents.forEach(r => {
          if (r.status === "Paid") {
            const matchesBuilding = r.building === b.name || 
              students.some(s => s.name === r.student && s.building === b.name);
            if (matchesBuilding) {
              revenue += Number(r.amount || 0);
            }
          }
        });

        statsMap[b.id] = {
          rooms: bRooms.length || Number(b.rooms || 0),
          students: bStudents.length,
          vacantBeds: vacantBeds || Math.max(0, Number(b.rooms || 0) * 3 - bStudents.length),
          revenue: revenue
        };
      });

      setStats(statsMap);
      setBuildings(data);
      if (data.length === 0) {
        setShowAddForm(true);
      }
    } catch (err) {
      console.error("Error loading building data:", err);
      toast.error("Failed to load buildings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBuildings();
  }, []);

  const handleOpen = (building) => {
    setOpening(true);

    setSelectedBuilding(building);

    setTimeout(() => {
      navigate("/dashboard");
    }, 1200);
  };

  const handleSaveBuilding = async (newBuildingData) => {
    try {
      await addBuilding({
        ...newBuildingData,
        floors: Number(newBuildingData.floors),
        rooms: Number(newBuildingData.rooms),
        status: "Active"
      });
      toast.success("Building added successfully!");
      setShowAddForm(false);
      await loadBuildings();
    } catch (err) {
      console.error(err);
      toast.error("Failed to add building");
    }
  };

  const filteredBuildings = buildings.filter((building) =>
    building.name?.toLowerCase().includes(search.toLowerCase()) ||
    building.address?.toLowerCase().includes(search.toLowerCase())
  );

  if (opening) {
    const building = JSON.parse(
      localStorage.getItem("selectedBuilding")
    );

    return (
      <div className="loading-screen">
        <div className="loader"></div>
        <h2>Opening {building?.name}</h2>
        <p>Please wait while we prepare your dashboard...</p>
      </div>
    );
  }

  return (
    <div className="building-selection text-white">
      <div className="overlay"></div>
      
      {/* Top Bar Navigation */}
      <header className="top-bar">
        <div className="brand">
          <Building2 size={24} className="text-blue-500" />
          <span>YVR</span>
        </div>
        <div className="top-right">
          <span className="welcome">
            Welcome, Akshay 👋
          </span>
        </div>
      </header>

      {/* Main Section */}
      <div className="max-w-7xl mx-auto px-4 py-8 relative z-10 flex flex-col items-center">
        <motion.div
          className="header text-center"
          initial={{ opacity: 0, y: -40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="logo-circle">
            <Building2 size={42} />
          </div>
          <h1>YVR</h1>
          <p>
            Select one of your buildings to continue managing your PG.
          </p>
        </motion.div>

        {/* Filter and Add Button Section */}
        <div className="controls-row flex flex-col md:flex-row gap-4 justify-between items-center w-full max-w-4xl my-8 relative z-10">
          <div className="search-bar-container relative w-full md:max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Search buildings by name or address..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-white/10 hover:bg-white/15 focus:bg-white/20 border-none outline-none rounded-xl text-white placeholder-slate-400 transition backdrop-blur-md"
            />
          </div>

          <button
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 active:scale-98 transition text-white px-5 py-3 rounded-xl font-semibold shadow-lg border-none cursor-pointer"
            onClick={() => setShowAddForm(true)}
          >
            <Plus size={18} />
            <span>Add Building</span>
          </button>
        </div>

        {/* Buildings Grid */}
        {loading ? (
          <div className="loading">
            Loading Buildings...
          </div>
        ) : filteredBuildings.length === 0 ? (
          <div className="loading">
            No Buildings Found. Add your first building to begin!
          </div>
        ) : (
          <div className="building-grid w-full">
            {filteredBuildings.map((building) => (
              <BuildingCard
                key={building.id}
                building={{
                  ...building,
                  rooms: stats[building.id]?.rooms ?? building.rooms,
                  students: stats[building.id]?.students ?? 0,
                  vacantBeds: stats[building.id]?.vacantBeds ?? 0,
                  revenue: stats[building.id]?.revenue ?? 0,
                }}
                onOpen={handleOpen}
              />
            ))}
          </div>
        )}
      </div>

      {showAddForm && (
        <BuildingForm
          onSave={handleSaveBuilding}
          onClose={() => setShowAddForm(false)}
        />
      )}
    </div>
  );
}

export default BuildingSelection;