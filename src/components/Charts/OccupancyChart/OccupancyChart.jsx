import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

import "./OccupancyChart.css";

function OccupancyChart({ occupied = 0, vacant = 0 }) {
  const isDark = document.documentElement.classList.contains("dark");
  const vacantColor = isDark ? "#1e293b" : "#e2e8f0";
  const colors = ["#2563eb", vacantColor];

  const data = [
    { name: "Occupied", value: occupied },
    { name: "Vacant", value: vacant },
  ];

  const total = occupied + vacant;
  const occupiedPct = total > 0 ? Math.round((occupied / total) * 100) : 0;

  return (
    <div className="occupancy-card">
      <h2>Room Occupancy</h2>

      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            innerRadius={70}
            outerRadius={100}
            paddingAngle={4}
          >
            {data.map((entry, index) => (
              <Cell
                key={index}
                fill={colors[index]}
              />
            ))}
          </Pie>

          <Tooltip 
            contentStyle={{
              background: isDark ? "#121b2e" : "#fff",
              border: isDark ? "1px solid rgba(255,255,255,0.08)" : "1px solid #e2e8f0",
              borderRadius: "12px",
              color: isDark ? "#fff" : "#334155"
            }}
            labelStyle={{ color: isDark ? "#cbd5e1" : "#0f172a", fontWeight: "600" }}
            formatter={(value) => [value, "Beds"]} 
          />
        </PieChart>
      </ResponsiveContainer>

      <div className="legend">
        <div>
          <span className="dot occupied"></span>
          Occupied ({occupied} - {occupiedPct}%)
        </div>

        <div>
          <span className="dot vacant"></span>
          Vacant ({vacant} - {total > 0 ? 100 - occupiedPct : 0}%)
        </div>
      </div>
    </div>
  );
}

export default OccupancyChart;