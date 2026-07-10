import "./Navbar.css";
import React, { useState, useEffect, useRef } from "react";
import { Search, Bell, Moon, Sun, ChevronDown, Menu, LogOut, Settings as SettingsIcon } from "lucide-react";
import { useBuilding } from "../../context/BuildingContext";
import { useNavigate } from "react-router-dom";
import { collection, getDocs } from "firebase/firestore";
import { db, auth } from "../../firebase/firebaseConfig";
import { signOut } from "firebase/auth";

function Navbar({ onMenuClick }) {
  const { buildings, selectedBuilding, setSelectedBuilding } = useBuilding();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [profileOpen, setProfileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(
    document.documentElement.classList.contains("dark")
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);

  useEffect(() => {
    if (!selectedBuilding || searchQuery.trim().length <= 1) {
      setSearchResults([]);
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const queryStr = searchQuery.toLowerCase();
        const [studSnap, roomSnap, rentSnap] = await Promise.all([
          getDocs(collection(db, "students")),
          getDocs(collection(db, "rooms")),
          getDocs(collection(db, "rent")),
        ]);

        const matches = [];

        studSnap.forEach((doc) => {
          const s = doc.data();
          if (
            s.building === selectedBuilding.name &&
            (s.name?.toLowerCase().includes(queryStr) ||
              s.email?.toLowerCase().includes(queryStr) ||
              s.phone?.includes(queryStr))
          ) {
            matches.push({
              id: doc.id,
              type: "Student",
              title: s.name,
              subtitle: `Room: ${s.room || "N/A"} • ${s.phone || "No phone"}`,
              path: "/students",
            });
          }
        });

        roomSnap.forEach((doc) => {
          const r = doc.data();
          if (
            r.building === selectedBuilding.name &&
            r.roomNumber?.toString().includes(queryStr)
          ) {
            matches.push({
              id: doc.id,
              type: "Room",
              title: `Room ${r.roomNumber}`,
              subtitle: `Beds: ${r.beds} • Floor: ${r.floor}`,
              path: "/rooms",
            });
          }
        });

        rentSnap.forEach((doc) => {
          const r = doc.data();
          const matchesBuilding = r.building === selectedBuilding.name;
          if (
            matchesBuilding &&
            (r.student?.toLowerCase().includes(queryStr) ||
              r.status?.toLowerCase().includes(queryStr))
          ) {
            matches.push({
              id: doc.id,
              type: "Rent",
              title: `Rent: ${r.student}`,
              subtitle: `Amount: ₹${r.amount} • Status: ${r.status}`,
              path: "/rent",
            });
          }
        });

        setSearchResults(matches.slice(0, 10));
      } catch (err) {
        console.error("Global search error:", err);
      } finally {
        setSearchLoading(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, selectedBuilding]);

  useEffect(() => {
    const handleThemeChange = () => {
      setDarkMode(document.documentElement.classList.contains("dark"));
    };
    window.addEventListener("theme-change", handleThemeChange);
    return () => window.removeEventListener("theme-change", handleThemeChange);
  }, []);

  const toggleDarkMode = () => {
    const isDark = document.documentElement.classList.toggle("dark");
    setDarkMode(isDark);
    localStorage.setItem("theme", isDark ? "dark" : "light");
    window.dispatchEvent(new Event("theme-change"));
  };
  
  const dropdownRef = useRef(null);
  const notifRef = useRef(null);
  const profileRef = useRef(null);
  const navigate = useNavigate();

  // Close dropdowns on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotificationsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch live notifications/alerts from Firebase for selected building
  useEffect(() => {
    if (!selectedBuilding) return;

    const fetchAlerts = async () => {
      try {
        const alertsList = [];

        // 1. Check complaints (PG Room)
        const compSnap = await getDocs(collection(db, "complaints"));
        let openComplaints = 0;
        compSnap.forEach(doc => {
          const c = doc.data();
          if (c.building === selectedBuilding.name && c.status !== "Resolved") {
            openComplaints++;
          }
        });
        if (openComplaints > 0) {
          alertsList.push({
            id: "alert-comp",
            title: "Pending Complaints",
            text: `You have ${openComplaints} active complaints unresolved.`,
            color: "#EF4444",
            path: "/complaints"
          });
        }

        // 2. Check pending rent
        const rentSnap = await getDocs(collection(db, "rent"));
        let pendingRent = 0;
        rentSnap.forEach(doc => {
          const r = doc.data();
          if (r.building === selectedBuilding.name && r.status === "Pending") {
            pendingRent++;
          }
        });
        if (pendingRent > 0) {
          alertsList.push({
            id: "alert-rent",
            title: "Pending Rent Collection",
            text: `${pendingRent} students have pending rent dues.`,
            color: "#F59E0B",
            path: "/rent"
          });
        }

        // 3. Check low inventory
        const invSnap = await getDocs(collection(db, "inventory"));
        let lowInv = 0;
        invSnap.forEach(doc => {
          const item = doc.data();
          if (item.building === selectedBuilding.name && Number(item.quantity || 0) < 5) {
            lowInv++;
          }
        });
        if (lowInv > 0) {
          alertsList.push({
            id: "alert-inv",
            title: "Low Inventory Alert",
            text: `${lowInv} items are running low in stock.`,
            color: "#EF4444",
            path: "/inventory"
          });
        }

        // 4. Check upcoming maintenance
        const maintSnap = await getDocs(collection(db, "maintenance"));
        let pendingMaint = 0;
        maintSnap.forEach(doc => {
          const m = doc.data();
          if (m.building === selectedBuilding.name && m.status === "Pending") {
            pendingMaint++;
          }
        });
        if (pendingMaint > 0) {
          alertsList.push({
            id: "alert-maint",
            title: "Maintenance Scheduled",
            text: `${pendingMaint} pending repairs/maintenance tasks.`,
            color: "#2563EB",
            path: "/maintenance"
          });
        }

        // 5. Check food reviews average rating
        try {
          const reviewSnap = await getDocs(collection(db, "food_reviews"));
          const buildingReviews = [];
          reviewSnap.forEach(doc => {
            const r = doc.data();
            if (r.building === selectedBuilding.name) {
              buildingReviews.push(r);
            }
          });
          if (buildingReviews.length > 0) {
            const sum = buildingReviews.reduce((s, r) => s + Number(r.rating || 0), 0);
            const avg = sum / buildingReviews.length;
            if (avg < 3.5) {
              alertsList.push({
                id: "alert-food-avg",
                title: "Food Rating Critical",
                text: `Average food rating is ${avg.toFixed(1)}/5 (below 3.5 threshold).`,
                color: "#EF4444",
                path: "/food"
              });
            }
          }
        } catch (err) {
          console.error("Reviews alerts error:", err);
        }

        // 6. Check mess complaints alerts
        try {
          const messCompSnap = await getDocs(collection(db, "mess_complaints"));
          let submittedCount = 0;
          let overdueCount = 0;
          let todayCount = 0;
          const todayStr = new Date().toISOString().split("T")[0];
          
          const threeDaysAgo = new Date();
          threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

          messCompSnap.forEach(doc => {
            const c = doc.data();
            if (c.building === selectedBuilding.name) {
              if (c.status === "Submitted") {
                submittedCount++;
              }
              if (c.date === todayStr) {
                todayCount++;
              }
              if ((c.status === "Submitted" || c.status === "In Progress" || c.status === "Under Review") && c.timestamp && new Date(c.timestamp) < threeDaysAgo) {
                overdueCount++;
              }
            }
          });

          if (submittedCount > 0) {
            alertsList.push({
              id: "alert-mess-new",
              title: "New Mess Complaints",
              text: `${submittedCount} new mess complaints logged.`,
              color: "#2563EB",
              path: "/complaints"
            });
          }

          if (overdueCount > 0) {
            alertsList.push({
              id: "alert-mess-overdue",
              title: "Overdue Complaints Alert",
              text: `${overdueCount} mess complaints unresolved for >3 days.`,
              color: "#EF4444",
              path: "/complaints"
            });
          }

          if (todayCount > 10) {
            alertsList.push({
              id: "alert-mess-volume",
              title: "High Complaints Volume",
              text: `High volume alert: ${todayCount} complaints filed today!`,
              color: "#EF4444",
              path: "/complaints"
            });
          }
        } catch (err) {
          console.error("Mess complaints alerts error:", err);
        }

        if (alertsList.length === 0) {
          alertsList.push({
            id: "alert-empty",
            title: "All Caught Up!",
            text: "No warnings or pending issues for this building.",
            color: "#10B981",
            path: "/dashboard"
          });
        }

        setNotifications(alertsList);
      } catch (err) {
        console.error("Failed to load notifications in Navbar:", err);
      }
    };

    fetchAlerts();
  }, [selectedBuilding]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      localStorage.removeItem("selectedBuilding");
      navigate("/login");
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <header className="navbar">
      <div className="navbar-left-section">
        <button 
          className="mobile-menu-toggle-btn"
          onClick={onMenuClick}
          aria-label="Toggle menu"
        >
          <Menu size={22} />
        </button>
        <div className="relative search-box-container">
          <div className="search-box">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search students, rooms, rent..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 200)}
            />
          </div>

          {searchFocused && searchQuery.trim().length > 1 && (
            <div className="absolute left-0 right-0 top-full mt-2 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 max-h-80 overflow-y-auto z-50 p-2 text-left">
              {searchLoading ? (
                <div className="p-4 text-center text-sm text-slate-400">Searching...</div>
              ) : searchResults.length === 0 ? (
                <div className="p-4 text-center text-sm text-slate-400">No results found for "{searchQuery}"</div>
              ) : (
                searchResults.map((res) => (
                  <div
                    key={`${res.type}-${res.id}`}
                    className="p-3 hover:bg-slate-50 dark:hover:bg-slate-700/50 rounded-lg cursor-pointer flex items-center justify-between transition"
                    onMouseDown={() => {
                      navigate(res.path);
                      setSearchQuery("");
                    }}
                  >
                    <div>
                      <h5 className="text-sm font-bold text-slate-800 dark:text-slate-200">{res.title}</h5>
                      <p className="text-xs text-slate-400 mt-0.5">{res.subtitle}</p>
                    </div>
                    <span className="text-[10px] uppercase tracking-wider font-extrabold px-2 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 rounded">
                      {res.type}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      <div className="navbar-right">
        {/* Building selector dropdown */}
        <div className="relative" ref={dropdownRef}>
          <div 
            className="building-selector"
            onClick={() => setDropdownOpen(!dropdownOpen)}
          >
            <span>{selectedBuilding?.name || "Select Building"}</span>
            <ChevronDown size={16} />
          </div>

          {dropdownOpen && (
            <div className="dropdown-menu">
              <div className="dropdown-header">Switch Building</div>
              {buildings.map((b) => (
                <div
                  key={b.id}
                  className={`dropdown-item ${selectedBuilding?.id === b.id ? "active" : ""}`}
                  onClick={() => {
                    setSelectedBuilding(b);
                    setDropdownOpen(false);
                    navigate("/dashboard");
                  }}
                >
                  {b.name}
                </div>
              ))}
              <div className="dropdown-divider" />
              <div
                className="dropdown-item highlight"
                onClick={() => {
                  setDropdownOpen(false);
                  navigate("/building");
                }}
              >
                🏢 All Buildings Screen
              </div>
            </div>
          )}
        </div>

        {/* Notifications Icon with dynamic drawer */}
        <div className="relative" ref={notifRef}>
          <button 
            className="icon-button"
            onClick={() => setNotificationsOpen(!notificationsOpen)}
          >
            <Bell size={20} />
            {notifications.length > 0 && notifications[0].id !== "alert-empty" && (
              <span className="notif-badge" />
            )}
          </button>

          {notificationsOpen && (
            <div className="dropdown-menu notifications-dropdown">
              <div className="dropdown-header">System Notifications</div>
              <div className="notif-list">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className="notif-item"
                    onClick={() => {
                      setNotificationsOpen(false);
                      navigate(n.path);
                    }}
                  >
                    <span 
                      className="notif-dot" 
                      style={{ background: n.color }}
                    />
                    <div>
                      <h5>{n.title}</h5>
                      <p>{n.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Dark Mode toggle */}
        <button 
          className="icon-button dark-toggle-btn"
          onClick={toggleDarkMode}
          aria-label="Toggle theme"
        >
          {darkMode ? <Sun size={20} className="text-amber-500" /> : <Moon size={20} />}
        </button>

        {/* Profile profile selector */}
        <div className="relative" ref={profileRef}>
          <div 
            className="profile"
            onClick={() => setProfileOpen(!profileOpen)}
          >
            <div className="profile-avatar">
              {selectedBuilding?.name ? selectedBuilding.name.charAt(0).toUpperCase() : "A"}
            </div>
            <div className="profile-info">
              <h4>Akshay</h4>
              <span>Administrator</span>
            </div>
          </div>

          {profileOpen && (
            <div className="dropdown-menu profile-dropdown">
              <div
                className="dropdown-item"
                onClick={() => {
                  setProfileOpen(false);
                  navigate("/settings");
                }}
              >
                <SettingsIcon size={16} />
                <span>Account Settings</span>
              </div>
              <div className="dropdown-divider" />
              <div
                className="dropdown-item danger"
                onClick={() => {
                  setProfileOpen(false);
                  handleLogout();
                }}
              >
                <LogOut size={16} />
                <span>Sign Out</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;