import "./WelcomeBanner.css";
import { Plus } from "lucide-react";

function WelcomeBanner() {
  return (
    <div className="welcome-banner">

      <div>
        <h1>👋 Good Morning, Akshay</h1>

        <p>
          Welcome back! Here's what's happening across your PGs today.
        </p>
      </div>

      <button className="add-student-btn">
        <Plus size={18} />
        Add Student
      </button>

    </div>
  );
}

export default WelcomeBanner;