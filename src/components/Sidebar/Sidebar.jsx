import { NavLink } from "react-router-dom";
import { Building2, X } from "lucide-react";
import "./Sidebar.css";

import sidebarMenu from "../../constants/sidebarMenu";

function Sidebar({ isOpen, onClose }) {
  return (
    <aside className={`sidebar ${isOpen ? "open" : ""}`}>
      {/* Sidebar header logo */}
      <div className="sidebar-logo">
        <div className="logo-icon-container">
          <Building2 size={22} />
        </div>
        <div>
          <h2>HAIL MARY</h2>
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
        {sidebarMenu.map((item) => {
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
    </aside>
  );
}

export default Sidebar;