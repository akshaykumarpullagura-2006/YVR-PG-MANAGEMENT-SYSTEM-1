import {
  UserPlus,
  Building2,
  IndianRupee,
  Wallet,
} from "lucide-react";

import "./QuickActions.css";

const actions = [
  {
    title: "Add Student",
    icon: UserPlus,
    color: "#2563EB",
  },
  {
    title: "Add Building",
    icon: Building2,
    color: "#22C55E",
  },
  {
    title: "Collect Rent",
    icon: IndianRupee,
    color: "#F59E0B",
  },
  {
    title: "Add Expense",
    icon: Wallet,
    color: "#EF4444",
  },
];

function QuickActions({ onAction }) {
  return (
    <div className="quick-card">
      <h2>Quick Actions</h2>

      <div className="quick-grid">
        {actions.map((action) => {
          const Icon = action.icon;

          return (
            <button
              className="quick-btn"
              key={action.title}
              onClick={() => onAction && onAction(action.title)}
            >
              <div
                className="quick-icon"
                style={{ background: action.color }}
              >
                <Icon size={22} />
              </div>

              <span>{action.title}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default QuickActions;