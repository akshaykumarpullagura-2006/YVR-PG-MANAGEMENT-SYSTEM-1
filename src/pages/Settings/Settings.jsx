import React, { useState, useEffect } from "react";
import { useBuilding } from "../../context/BuildingContext";
import { 
  User, 
  Shield, 
  Moon, 
  Building, 
  Save, 
  Key, 
  MessageSquare, 
  History, 
  Database, 
  Layers, 
  Download, 
  Upload,
  CheckSquare,
  Plus,
  Trash2,
  Edit2,
  Check,
  X
} from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { db } from "../../firebase/firebaseConfig";
import { collection, getDocs, doc, setDoc } from "firebase/firestore";
import { saveFloorFacilities, getFloorFacilities, getFacilityTypes, saveFacilityTypes } from "../../services/facilitiesService";
import { updateBuilding } from "../../services/buildingService";
import { getActivityLogs } from "../../services/activityService";
import "./Settings.css";

const TABS = [
  { id: "profile", name: "Account Profile", icon: User },
  { id: "floors", name: "Floor Facilities", icon: Layers },
  { id: "roles", name: "Role Permissions", icon: Shield },
  { id: "whatsapp", name: "WhatsApp Templates", icon: MessageSquare },
  { id: "activity", name: "Activity Logs", icon: History },
  { id: "backup", name: "Backup & Restore", icon: Database },
];

function Settings() {
  const { selectedBuilding, refreshBuildings } = useBuilding();

  const [activeTab, setActiveTab] = useState("profile");
  const [darkMode, setDarkMode] = useState(
    document.documentElement.classList.contains("dark")
  );

  // Profile fields
  const [profile, setProfile] = useState({
    name: "Akshay",
    email: "AKSHAYKUMARPULLAGURA@GMAIL.COM",
    role: "Administrator",
    phone: "+91 9876543210",
  });

  // Dynamic Floor & Facilities states
  const [selectedFloor, setSelectedFloor] = useState("");
  const [facilityTypes, setFacilityTypes] = useState(["wifi", "roWater", "ac", "washingMachine", "geyser", "cctv", "lift"]);
  const [newFacilityName, setNewFacilityName] = useState("");
  
  const [floorNames, setFloorNames] = useState([]);
  const [editingFloorIndex, setEditingFloorIndex] = useState(null);
  const [editingFloorName, setEditingFloorName] = useState("");
  const [newFloorName, setNewFloorName] = useState("");

  const [facilities, setFacilities] = useState({});

  // Roles & Permissions state
  const [permissions, setPermissions] = useState({
    warden: { manageBuildings: true, manageRooms: true, manageStudents: true, collectRent: true, viewReports: false },
    staff: { manageBuildings: false, manageRooms: false, manageStudents: false, collectRent: false, viewReports: false },
    security: { manageBuildings: false, manageRooms: false, manageStudents: false, collectRent: false, viewReports: false }
  });

  // WhatsApp templates state
  const [templates, setTemplates] = useState({
    welcome: "Hello {{name}}, welcome to YVR PG! You have been checked into Room {{room}} in {{building}}.",
    paymentDue: "Dear {{name}}, your monthly PG rent of ₹{{amount}} is pending for the month of {{month}}.",
    confirmation: "Hi {{name}}, payment of ₹{{amount}} received successfully for your room stay."
  });

  // System Activity Logs
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);

  // Sync theme
  useEffect(() => {
    const handleThemeChange = () => {
      setDarkMode(document.documentElement.classList.contains("dark"));
    };
    window.addEventListener("theme-change", handleThemeChange);
    return () => window.removeEventListener("theme-change", handleThemeChange);
  }, []);

  // Fetch facility types on mount
  useEffect(() => {
    const loadTypes = async () => {
      try {
        const types = await getFacilityTypes();
        setFacilityTypes(types);
      } catch (err) {
        console.error("Failed to load facility types:", err);
      }
    };
    loadTypes();
  }, []);

  // Sync floorNames when selectedBuilding changes
  useEffect(() => {
    if (selectedBuilding) {
      if (selectedBuilding.floorNames && selectedBuilding.floorNames.length > 0) {
        setFloorNames(selectedBuilding.floorNames);
      } else {
        const defaults = Array.from({ length: Number(selectedBuilding.floors || 0) }, (_, idx) => 
          idx === 0 ? "Ground Floor" : `Floor ${idx}`
        );
        setFloorNames(defaults);
      }
      setSelectedFloor("");
    }
  }, [selectedBuilding]);

  // Fetch facilities when selected floor or facility types change
  useEffect(() => {
    if (selectedBuilding && selectedFloor) {
      const fetchFacilities = async () => {
        try {
          const list = await getFloorFacilities();
          const docId = `${selectedBuilding.name.replace(/\s+/g, "_")}_floor_${selectedFloor.replace(/\s+/g, "_")}`;
          const current = list.find((item) => item.id === docId);
          
          const loadedFacilities = {};
          facilityTypes.forEach((type) => {
            loadedFacilities[type] = current?.facilities?.[type] || false;
          });
          setFacilities(loadedFacilities);
        } catch (err) {
          console.error(err);
        }
      };
      fetchFacilities();
    }
  }, [selectedFloor, selectedBuilding, facilityTypes]);

  // Load activity logs when tab is selected
  useEffect(() => {
    if (activeTab === "activity") {
      const loadLogs = async () => {
        setLogsLoading(true);
        try {
          const data = await getActivityLogs();
          setLogs(data);
        } catch (err) {
          console.error(err);
        } finally {
          setLogsLoading(false);
        }
      };
      loadLogs();
    }
  }, [activeTab]);

  const handleProfileChange = (e) => {
    setProfile({
      ...profile,
      [e.target.name]: e.target.value,
    });
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    toast.success("Profile details saved successfully!");
  };

  const handleToggleTheme = () => {
    const isDark = document.documentElement.classList.toggle("dark");
    setDarkMode(isDark);
    localStorage.setItem("theme", isDark ? "dark" : "light");
    window.dispatchEvent(new Event("theme-change"));
    toast.success(`${isDark ? "Dark" : "Light"} mode enabled!`);
  };

  // Floor Operations Saving
  const handleSaveFloorFacilities = async () => {
    if (!selectedBuilding || !selectedFloor) {
      toast.warning("Please select a floor");
      return;
    }
    try {
      await saveFloorFacilities(selectedBuilding.name, selectedFloor, facilities);
      toast.success(`Facilities saved for floor ${selectedFloor}!`);
    } catch (err) {
      console.error(err);
      toast.error("Failed to save floor facilities");
    }
  };

  // Manage facility types dynamically
  const handleAddFacilityType = async () => {
    const trimmed = newFacilityName.trim();
    if (!trimmed) return;
    const key = trimmed.charAt(0).toLowerCase() + trimmed.slice(1).replace(/\s+/g, "");
    if (facilityTypes.includes(key)) {
      toast.warning("Facility type already exists");
      return;
    }
    const updatedTypes = [...facilityTypes, key];
    try {
      await saveFacilityTypes(updatedTypes);
      setFacilityTypes(updatedTypes);
      setFacilities((prev) => ({ ...prev, [key]: false }));
      setNewFacilityName("");
      toast.success(`Facility type "${trimmed}" added!`);
    } catch (err) {
      console.error(err);
      toast.error("Failed to add facility type");
    }
  };

  const handleDeleteFacilityType = async (typeToDelete) => {
    const updatedTypes = facilityTypes.filter((t) => t !== typeToDelete);
    try {
      await saveFacilityTypes(updatedTypes);
      setFacilityTypes(updatedTypes);
      setFacilities((prev) => {
        const copy = { ...prev };
        delete copy[typeToDelete];
        return copy;
      });
      toast.success("Facility type deleted!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete facility type");
    }
  };

  // Manage floor configuration dynamically
  const handleRenameFloor = async (index) => {
    const trimmed = editingFloorName.trim();
    if (!trimmed) return;
    if (floorNames.includes(trimmed) && floorNames.indexOf(trimmed) !== index) {
      toast.warning("Floor name already exists");
      return;
    }
    const updatedNames = [...floorNames];
    const oldName = updatedNames[index];
    updatedNames[index] = trimmed;
    
    try {
      await updateBuilding(selectedBuilding.id, {
        floorNames: updatedNames,
      });
      setFloorNames(updatedNames);
      setEditingFloorIndex(null);
      setEditingFloorName("");
      if (selectedFloor === oldName) {
        setSelectedFloor(trimmed);
      }
      await refreshBuildings();
      toast.success(`Floor renamed to "${trimmed}"`);
    } catch (err) {
      console.error(err);
      toast.error("Failed to rename floor");
    }
  };

  const handleAddFloor = async () => {
    const trimmed = newFloorName.trim();
    if (!trimmed) return;
    if (floorNames.includes(trimmed)) {
      toast.warning("Floor name already exists");
      return;
    }
    const updatedNames = [...floorNames, trimmed];
    try {
      await updateBuilding(selectedBuilding.id, {
        floors: Number(selectedBuilding.floors || 0) + 1,
        floorNames: updatedNames,
      });
      setFloorNames(updatedNames);
      setNewFloorName("");
      await refreshBuildings();
      toast.success(`Floor "${trimmed}" added!`);
    } catch (err) {
      console.error(err);
      toast.error("Failed to add floor");
    }
  };

  const handleDeleteFloor = async (index) => {
    const floorToDelete = floorNames[index];
    const updatedNames = floorNames.filter((_, idx) => idx !== index);
    try {
      await updateBuilding(selectedBuilding.id, {
        floors: Math.max(0, Number(selectedBuilding.floors || 0) - 1),
        floorNames: updatedNames,
      });
      setFloorNames(updatedNames);
      if (selectedFloor === floorToDelete) {
        setSelectedFloor("");
      }
      await refreshBuildings();
      toast.success("Floor deleted successfully!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete floor");
    }
  };

  // Role permissions toggle
  const togglePermission = (role, permission) => {
    setPermissions(prev => ({
      ...prev,
      [role]: {
        ...prev[role],
        [permission]: !prev[role][permission]
      }
    }));
  };

  const handleSavePermissions = () => {
    toast.success("Role configurations and permissions updated!");
  };

  // WhatsApp Templates saving
  const handleTemplateChange = (e) => {
    setTemplates({
      ...templates,
      [e.target.name]: e.target.value
    });
  };

  const handleSaveTemplates = () => {
    toast.success("WhatsApp alert templates saved!");
  };

  // Full Database Backup Download
  const handleBackupExport = async () => {
    try {
      const collections = ["buildings", "rooms", "beds", "students", "staff", "visitors", "rent", "expenses", "complaints", "maintenance", "floor_facilities"];
      const backupData = {};

      for (const name of collections) {
        const snap = await getDocs(collection(db, name));
        backupData[name] = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      }

      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `YVR_PG_backup_${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success("Database backup JSON downloaded successfully!");
    } catch (err) {
      console.error("Backup failed:", err);
      toast.error("Failed to compile database backup");
    }
  };

  // Full Database Restore Upload
  const handleBackupRestore = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = JSON.parse(event.target.result);
        let docsCount = 0;

        for (const [colName, docsList] of Object.entries(data)) {
          if (Array.isArray(docsList)) {
            for (const docObj of docsList) {
              const { id, ...payload } = docObj;
              if (id) {
                await setDoc(doc(db, colName, id), payload);
                docsCount++;
              }
            }
          }
        }
        toast.success(`Restore completed! Restored ${docsCount} documents into Firestore.`);
      } catch (err) {
        console.error("Restore failed:", err);
        toast.error("Failed to parse or restore JSON backup file");
      }
    };
    reader.readAsText(file);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="crud-page settings-page"
    >
      <div className="page-header mb-6">
        <div>
          <h2>System Control & Settings</h2>
          <p className="text-slate-500">Configure visual themes, backup datasets, update templates, and configure roles.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Column: Tab switcher list */}
        <div className="lg:col-span-1 bg-white dark:bg-slate-800 p-4 rounded-xl shadow-xs border border-slate-100 dark:border-slate-700/60 flex flex-col gap-2">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-semibold border-none text-left cursor-pointer transition ${
                  activeTab === t.id
                    ? "bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400"
                    : "bg-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/30"
                }`}
              >
                <Icon size={18} />
                <span>{t.name}</span>
              </button>
            );
          })}

          <div className="border-t border-slate-100 dark:border-slate-700 my-4" />

          {/* Theme Quick toggle in sidebar */}
          <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-700/40 rounded-xl">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Dark Mode</span>
            <button
              onClick={handleToggleTheme}
              className={`w-12 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors border-none ${
                darkMode ? "bg-blue-600" : "bg-slate-300"
              }`}
            >
              <div
                className={`bg-white w-4.5 h-4.5 rounded-full transform transition-transform duration-200 ${
                  darkMode ? "translate-x-6" : ""
                }`}
              />
            </button>
          </div>
        </div>

        {/* Right Column: Tab Viewport details */}
        <div className="lg:col-span-3">
          {/* PROFILE TAB */}
          {activeTab === "profile" && (
            <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-xs border border-slate-100 dark:border-slate-700/60">
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
                <User size={18} className="text-blue-500" />
                <span>Admin Account Settings</span>
              </h3>
              <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Full Name</label>
                    <input
                      name="name"
                      value={profile.name}
                      onChange={handleProfileChange}
                      required
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-3 outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Email Address</label>
                    <input
                      name="email"
                      value={profile.email}
                      onChange={handleProfileChange}
                      required
                      type="email"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-3 outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Phone Number</label>
                    <input
                      name="phone"
                      value={profile.phone}
                      onChange={handleProfileChange}
                      required
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-3 outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Access Role</label>
                    <input
                      name="role"
                      value={profile.role}
                      readOnly
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-500 dark:text-slate-400 px-4 py-3 outline-none"
                    />
                  </div>
                </div>

                <button type="submit" className="add-btn self-start mt-4 cursor-pointer">
                  <Save size={18} />
                  <span>Save Profile</span>
                </button>
              </form>
            </div>
          )}

          {/* FLOOR FACILITIES TAB */}
          {activeTab === "floors" && (
            <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-xs border border-slate-100 dark:border-slate-700/60">
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
                <Layers size={18} className="text-blue-500" />
                <span>Floor Operations & Facilities</span>
              </h3>

              {!selectedBuilding ? (
                <div className="text-center py-6 text-slate-400">Select a building first</div>
              ) : (
                <div className="flex flex-col gap-5">
                  <div className="p-4 bg-slate-50 dark:bg-slate-900/30 rounded-xl border border-slate-100 dark:border-slate-700 flex justify-between items-center flex-wrap gap-3">
                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                      Configure facilities for building: <strong>{selectedBuilding.name}</strong>
                    </span>
                    <select
                      value={selectedFloor}
                      onChange={(e) => setSelectedFloor(e.target.value)}
                      className="px-3 py-2 border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 rounded-lg outline-none"
                    >
                      <option value="">Choose Floor</option>
                      {floorNames.map((name, idx) => (
                        <option key={idx} value={name}>{name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Dynamic Floor & Facilities configuration panels */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Floor Manager */}
                    <div className="p-5 bg-slate-50/50 dark:bg-slate-900/10 border border-slate-100 dark:border-slate-700 rounded-2xl">
                      <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-3">Manage Building Floors</h4>
                      <div className="flex flex-col gap-2 max-h-48 overflow-y-auto mb-4 border border-slate-200/50 dark:border-slate-700/50 rounded-xl p-2 bg-white dark:bg-slate-900/50">
                        {floorNames.map((name, idx) => (
                          <div key={idx} className="flex justify-between items-center px-3 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 rounded-lg group transition hover:bg-slate-100 dark:hover:bg-slate-700">
                            {editingFloorIndex === idx ? (
                              <div className="flex items-center gap-2 w-full">
                                <input
                                  type="text"
                                  value={editingFloorName}
                                  onChange={(e) => setEditingFloorName(e.target.value)}
                                  className="flex-1 px-2 py-1 text-xs border border-slate-300 dark:border-slate-600 rounded outline-none"
                                  autoFocus
                                />
                                <button
                                  onClick={() => handleRenameFloor(idx)}
                                  className="p-1 bg-emerald-500 hover:bg-emerald-600 text-white rounded border-none cursor-pointer flex items-center justify-center"
                                  title="Confirm Rename"
                                >
                                  <Check size={12} />
                                </button>
                                <button
                                  onClick={() => {
                                    setEditingFloorIndex(null);
                                    setEditingFloorName("");
                                  }}
                                  className="p-1 bg-slate-400 hover:bg-slate-500 text-white rounded border-none cursor-pointer flex items-center justify-center"
                                  title="Cancel"
                                >
                                  <X size={12} />
                                </button>
                              </div>
                            ) : (
                              <>
                                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{name}</span>
                                <div className="flex gap-1.5 opacity-60 group-hover:opacity-100 transition">
                                  <button
                                    onClick={() => {
                                      setEditingFloorIndex(idx);
                                      setEditingFloorName(name);
                                    }}
                                    className="p-1 text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-700 rounded border-none bg-transparent cursor-pointer"
                                    title="Rename Floor"
                                  >
                                    <Edit2 size={12} />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteFloor(idx)}
                                    className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-slate-700 rounded border-none bg-transparent cursor-pointer"
                                    title="Delete Floor"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        ))}
                      </div>

                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="e.g. Basement, Floor 3"
                          value={newFloorName}
                          onChange={(e) => setNewFloorName(e.target.value)}
                          className="flex-1 px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-xl text-xs outline-none bg-white dark:bg-slate-700 focus:border-blue-500"
                        />
                        <button
                          onClick={handleAddFloor}
                          className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold border-none cursor-pointer flex items-center justify-center text-xs gap-1 transition"
                        >
                          <Plus size={14} />
                          <span>Add Floor</span>
                        </button>
                      </div>
                    </div>

                    {/* Facility Type Manager */}
                    <div className="p-5 bg-slate-50/50 dark:bg-slate-900/10 border border-slate-100 dark:border-slate-700 rounded-2xl">
                      <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-3">Manage Facility Types</h4>
                      <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto mb-4 border border-slate-200/50 dark:border-slate-700/50 rounded-xl p-3 bg-white dark:bg-slate-900/50">
                        {facilityTypes.map((type) => (
                          <div key={type} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 dark:bg-slate-700 border border-blue-100/50 dark:border-slate-600 text-blue-600 dark:text-blue-400 rounded-lg text-xs font-semibold">
                            <span className="capitalize">{type.replace(/([A-Z])/g, " $1")}</span>
                            <button
                              onClick={() => handleDeleteFacilityType(type)}
                              className="p-0.5 hover:bg-blue-100 dark:hover:bg-slate-600 text-blue-650 dark:text-blue-450 rounded border-none bg-transparent cursor-pointer inline-flex"
                              title={`Delete ${type}`}
                            >
                              <X size={10} />
                            </button>
                          </div>
                        ))}
                        {facilityTypes.length === 0 && (
                          <span className="text-xs text-slate-400">No facility types defined yet.</span>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="e.g. Fridge, Parking, TV"
                          value={newFacilityName}
                          onChange={(e) => setNewFacilityName(e.target.value)}
                          className="flex-1 px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-xl text-xs outline-none bg-white dark:bg-slate-700 focus:border-blue-500"
                        />
                        <button
                          onClick={handleAddFacilityType}
                          className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold border-none cursor-pointer flex items-center justify-center text-xs gap-1 transition"
                        >
                          <Plus size={14} />
                          <span>Add Facility</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Floor facilities Checklist */}
                  {selectedFloor && (
                    <div className="p-6 bg-slate-50/50 dark:bg-slate-900/10 border border-slate-100 dark:border-slate-700 rounded-2xl mt-2">
                      <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-4">
                        Configure Facilities for <strong>{selectedFloor}</strong>
                      </h4>
                      {facilityTypes.length === 0 ? (
                        <p className="text-xs text-slate-400 dark:text-slate-400">
                          Please define some facility types above to get started.
                        </p>
                      ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                          {facilityTypes.map((key) => (
                            <label key={key} className="flex items-center gap-2 cursor-pointer text-sm font-semibold text-slate-700 dark:text-slate-300">
                              <input
                                type="checkbox"
                                checked={facilities[key] || false}
                                onChange={(e) => setFacilities(prev => ({ ...prev, [key]: e.target.checked }))}
                                className="w-4.5 h-4.5 text-blue-600 rounded"
                              />
                              <span className="capitalize">{key.replace(/([A-Z])/g, " $1")}</span>
                            </label>
                          ))}
                        </div>
                      )}

                      <button
                        onClick={handleSaveFloorFacilities}
                        className="add-btn mt-6 cursor-pointer"
                      >
                        <Save size={18} />
                        <span>Save Facilities</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ROLE PERMISSIONS TAB */}
          {activeTab === "roles" && (
            <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-xs border border-slate-100 dark:border-slate-700/60">
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
                <Shield size={18} className="text-blue-500" />
                <span>Role Permissions Matrix</span>
              </h3>

              <div className="table-responsive border border-slate-100 dark:border-slate-700 rounded-xl overflow-hidden mb-6">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-300 text-xs font-semibold uppercase">
                      <th className="p-4">Module Permission</th>
                      <th className="p-4 text-center">Warden</th>
                      <th className="p-4 text-center">Helper / Staff</th>
                      <th className="p-4 text-center">Security</th>
                    </tr>
                  </thead>
                  <tbody>
                    {["manageBuildings", "manageRooms", "manageStudents", "collectRent", "viewReports"].map((permission) => (
                      <tr key={permission} className="border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50/50 transition">
                        <td className="p-4 text-slate-700 dark:text-slate-300 text-sm font-semibold capitalize">
                          {permission.replace(/([A-Z])/g, " $1")}
                        </td>
                        {["warden", "staff", "security"].map((role) => (
                          <td key={role} className="p-4 text-center">
                            <input
                              type="checkbox"
                              checked={permissions[role][permission]}
                              onChange={() => togglePermission(role, permission)}
                              className="w-4 h-4 text-blue-600 rounded"
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <button onClick={handleSavePermissions} className="add-btn cursor-pointer">
                <Save size={18} />
                <span>Save Role Rules</span>
              </button>
            </div>
          )}

          {/* WHATSAPP TEMPLATES TAB */}
          {activeTab === "whatsapp" && (
            <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-xs border border-slate-100 dark:border-slate-700/60">
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
                <MessageSquare size={18} className="text-blue-500" />
                <span>WhatsApp Template Manager</span>
              </h3>

              <div className="flex flex-col gap-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-2">Welcome Alert Text</label>
                  <textarea
                    name="welcome"
                    value={templates.welcome}
                    onChange={handleTemplateChange}
                    rows="3"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 p-4 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-2">Payment Reminder Text</label>
                  <textarea
                    name="paymentDue"
                    value={templates.paymentDue}
                    onChange={handleTemplateChange}
                    rows="3"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 p-4 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-2">Payment Confirmation Text</label>
                  <textarea
                    name="confirmation"
                    value={templates.confirmation}
                    onChange={handleTemplateChange}
                    rows="3"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 p-4 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <button onClick={handleSaveTemplates} className="add-btn self-start cursor-pointer">
                  <Save size={18} />
                  <span>Save Templates</span>
                </button>
              </div>
            </div>
          )}

          {/* SYSTEM ACTIVITY LOGS TAB */}
          {activeTab === "activity" && (
            <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-xs border border-slate-100 dark:border-slate-700/60">
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
                <History size={18} className="text-blue-500" />
                <span>System Activity Logs</span>
              </h3>

              {logsLoading ? (
                <div className="py-10 text-center text-slate-400">Loading live logs...</div>
              ) : logs.length === 0 ? (
                <div className="py-10 text-center text-slate-400">No actions recorded in database</div>
              ) : (
                <div className="table-responsive border border-slate-100 dark:border-slate-700 rounded-xl overflow-hidden max-h-[400px] overflow-y-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-300 text-xs font-semibold uppercase sticky top-0">
                        <th className="p-3 bg-slate-50 dark:bg-slate-800">Action</th>
                        <th className="p-3 bg-slate-50 dark:bg-slate-800">Details</th>
                        <th className="p-3 bg-slate-50 dark:bg-slate-800">Operator</th>
                        <th className="p-3 bg-slate-50 dark:bg-slate-800">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logs.map((log) => (
                        <tr key={log.id} className="border-b border-slate-100 dark:border-slate-700 text-xs">
                          <td className="p-3 font-bold text-slate-800 dark:text-slate-200">{log.action}</td>
                          <td className="p-3 text-slate-600 dark:text-slate-300">{log.details}</td>
                          <td className="p-3 text-slate-500 font-semibold">{log.user}</td>
                          <td className="p-3 text-slate-400">{new Date(log.timestamp).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* BACKUP & RESTORE TAB */}
          {activeTab === "backup" && (
            <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-xs border border-slate-100 dark:border-slate-700/60">
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
                <Database size={18} className="text-blue-500" />
                <span>Backup & System Recovery</span>
              </h3>

              <div className="flex flex-col gap-6">
                <div className="p-5 border border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/30 rounded-2xl flex items-center justify-between flex-wrap gap-4">
                  <div>
                    <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm">Download Database Backup</h4>
                    <p className="text-xs text-slate-400 mt-1">Saves all collections (rooms, students, rent etc.) as a JSON file.</p>
                  </div>
                  <button onClick={handleBackupExport} className="add-btn flex items-center gap-2 cursor-pointer">
                    <Download size={18} />
                    <span>Download JSON</span>
                  </button>
                </div>

                <div className="p-5 border border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/30 rounded-2xl flex items-center justify-between flex-wrap gap-4">
                  <div>
                    <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm">Restore from JSON Backup</h4>
                    <p className="text-xs text-slate-400 mt-1">Upload a valid YVR database backup file to restore records.</p>
                  </div>
                  <div className="relative">
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleBackupRestore}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <button className="add-btn flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 cursor-pointer border-none shadow-md shadow-emerald-600/10">
                      <Upload size={18} />
                      <span>Upload & Restore</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export default Settings;
