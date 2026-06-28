import React, { useState, useEffect } from "react";
import { useBuilding } from "../../context/BuildingContext";
import { User, Shield, Moon, Building, Save } from "lucide-react";
import { toast } from "sonner";
import "./Settings.css";
import { motion } from "framer-motion";

function Settings() {
  const { selectedBuilding } = useBuilding();

  const [profile, setProfile] = useState({
    name: "Akshay",
    email: "AKSHAYKUMARPULLAGURA@GMAIL.COM",
    role: "Administrator",
    phone: "+91 9876543210",
  });

  const [darkMode, setDarkMode] = useState(
    document.documentElement.classList.contains("dark")
  );

  useEffect(() => {
    const handleThemeChange = () => {
      setDarkMode(document.documentElement.classList.contains("dark"));
    };
    window.addEventListener("theme-change", handleThemeChange);
    return () => window.removeEventListener("theme-change", handleThemeChange);
  }, []);

  const handleProfileChange = (e) => {
    setProfile({
      ...profile,
      [e.target.name]: e.target.value,
    });
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    toast.success("Account settings updated successfully!");
  };

  const handleToggleTheme = () => {
    const isDark = document.documentElement.classList.toggle("dark");
    setDarkMode(isDark);
    localStorage.setItem("theme", isDark ? "dark" : "light");
    window.dispatchEvent(new Event("theme-change"));
    toast.success(`${isDark ? "Dark" : "Light"} mode enabled!`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="crud-page settings-page"
    >
      <div className="page-header mb-6">
        <div>
          <h2>System Settings</h2>
          <p className="text-slate-500">Configure account parameters and building info.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column: Profile details */}
        <motion.div 
          className="lg:col-span-2"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          <div className="bg-white p-6 rounded-2xl shadow-xs border border-slate-100">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
              <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                <User size={20} />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800">Admin Account Info</h3>
                <p className="text-xs text-slate-400">Update personal profile and contacts</p>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Full Name</label>
                  <input
                    name="name"
                    value={profile.name}
                    onChange={handleProfileChange}
                    required
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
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
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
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
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Access Role</label>
                  <input
                    name="role"
                    value={profile.role}
                    readOnly
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none bg-slate-50 text-slate-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="add-btn mt-4 cursor-pointer self-start"
              >
                <Save size={18} />
                <span>Save Profile</span>
              </button>
            </form>
          </div>
        </motion.div>

        {/* Right column: Building details & Visual Preferences */}
        <motion.div 
          className="lg:col-span-1 flex flex-col gap-6"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
        >
          <div className="bg-white p-6 rounded-2xl shadow-xs border border-slate-100 flex flex-col gap-6">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
                <Building size={20} />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800">Active Building Details</h3>
                <p className="text-xs text-slate-400">Viewing active operational building details</p>
              </div>
            </div>

            {selectedBuilding ? (
              <div className="flex flex-col gap-4">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-center">
                  <div className="text-3xl mb-2">🏢</div>
                  <h4 className="font-bold text-slate-800 text-base">{selectedBuilding.name}</h4>
                  <p className="text-xs text-slate-400 mt-1">{selectedBuilding.address}</p>
                </div>

                <div className="flex flex-col gap-3">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-400 font-semibold">Total Floors:</span>
                    <span className="text-slate-700 font-bold">{selectedBuilding.floors} floors</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-400 font-semibold">Room Capacity:</span>
                    <span className="text-slate-700 font-bold">{selectedBuilding.rooms} rooms</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-400 font-semibold">Active Status:</span>
                    <span className="text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md font-bold text-xs">
                      Active
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 text-slate-400">
                <Shield size={36} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm">No active building selected.</p>
              </div>
            )}
          </div>

          {/* Theme Preferences */}
          <div className="bg-white p-6 rounded-2xl shadow-xs border border-slate-100">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
              <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl">
                <Moon size={20} />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800">Visual Preferences</h3>
                <p className="text-xs text-slate-400">Manage dark mode styling rules</p>
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
              <div>
                <h4 className="text-sm font-bold text-slate-700">Dark Mode Interface</h4>
                <p className="text-xs text-slate-400 mt-1">Convert color palette to a dark premium setup</p>
              </div>
              <button
                onClick={handleToggleTheme}
                className={`w-14 h-8 flex items-center rounded-full p-1 cursor-pointer transition-colors border-none ${
                  darkMode ? "bg-blue-600" : "bg-slate-300"
                }`}
              >
                <div
                  className={`bg-white w-6 h-6 rounded-full shadow-md transform transition-transform duration-200 ${
                    darkMode ? "translate-x-6" : ""
                  }`}
                />
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

export default Settings;
