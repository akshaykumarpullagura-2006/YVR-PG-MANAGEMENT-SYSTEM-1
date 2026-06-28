import "./KPICard.css";
import { motion } from "framer-motion";
import { TrendingUp } from "lucide-react";

function KPICard({
  title,
  value,
  icon,
  color,
  percentage,
}) {
  return (
    <motion.div
      className="kpi-card"
      whileHover={{ y: -6, scale: 1.02 }}
      transition={{ duration: 0.25 }}
    >
      <div className="kpi-top">

        <div
          className="kpi-icon"
          style={{ background: color }}
        >
          {icon}
        </div>

        <div className="kpi-trend">

          <TrendingUp size={16} />

          {percentage}

        </div>

      </div>

      <h3>{title}</h3>

      <h1>{value}</h1>

    </motion.div>
  );
}

export default KPICard;