import { motion } from "framer-motion";
import {
  MapPin,
  BedDouble,
  Users,
  IndianRupee,
  ArrowRight,
} from "lucide-react";

import "./BuildingCard.css";

function BuildingCard({ building, onOpen }) {
  return (
    <motion.div
      className="building-card"
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{
        scale: 1.03,
        y: -8,
      }}
      transition={{
        duration: 0.4,
      }}
    >
      <div className="building-top">
        <div className="building-icon">🏢</div>

        <div>
          <h2>{building.name}</h2>

<div className="status">
🟢 Active
</div>
          <div className="address">
            <MapPin size={16} />
            {building.address}
          </div>
        </div>
      </div>

      <div className="building-stats">

        <div className="stat">
          <BedDouble size={18} />
          <span>{building.rooms} Rooms</span>
        </div>

        <div className="stat">
          <Users size={18} />
          <span>{building.students} Students</span>
        </div>

        <div className="stat">
          🛏
          <span>{building.vacantBeds} Vacant Beds</span>
        </div>

        <div className="stat">
          <IndianRupee size={18} />
          <span>₹{building.revenue?.toLocaleString()}</span>
        </div>

      </div>

      <button
className="open-btn"
onClick={() => onOpen(building)}
>

Open {building.name}

<ArrowRight size={18}/>

</button>
    </motion.div>
  );
}

export default BuildingCard;