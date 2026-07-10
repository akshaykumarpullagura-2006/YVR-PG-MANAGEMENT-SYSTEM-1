import { NavLink } from "react-router-dom";
import { Building2, X, Settings } from "lucide-react";
import "./Sidebar.css";

import sidebarMenu from "../../constants/sidebarMenu";

function Sidebar({ isOpen, onClose }) {
  const mainItems = sidebarMenu.filter((item) => item.title !== "Settings");

  return (
    <aside className={`sidebar ${isOpen ? "open" : ""}`}>
      {/* Sidebar header logo */}
      <div className="sidebar-logo">
        <div className="logo-icon-container">
          <Building2 size={22} />
        </div>
        <div>
          <h2>YVR</h2>
          <span>PG Manager</span>
        </div>
        <button
          className="mobile-close-btn"
          onClick={onClose}
          aria-label="Close menu"
        >
          <X size={20} />
        </button>
      </div>

      {/* Sidebar Menu items */}
      <nav className="sidebar-menu">
        {mainItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.title}
              to={item.path}
              onClick={onClose}
              className={({ isActive }) =>
                isActive ? "menu-item active" : "menu-item"
              }
            >
              <Icon size={20} />
              <span>{item.title}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Settings Action at the bottom */}
      <div className="sidebar-settings">
        <NavLink
          to="/settings"
          onClick={onClose}
          className={({ isActive }) =>
            isActive ? "menu-item active" : "menu-item"
          }
        >
          <Settings size={20} />
          <span>Settings</span>
        </NavLink>
      </div>
    </aside>
  );
}

export default Sidebar;