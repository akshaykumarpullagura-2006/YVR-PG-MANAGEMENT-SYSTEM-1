import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

import "./RevenueChart.css";

function RevenueChart({ data = [] }) {
  const hasData = data && data.length > 0;
  const isDark = document.documentElement.classList.contains("dark");
  
  return (
    <div className="chart-card">
      <h2>Monthly Revenue</h2>

      {!hasData ? (
        <div className="empty-chart-state">
          No rent collections recorded for this building.
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={320}>
          <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "rgba(255,255,255,0.06)" : "#f1f5f9"} />
            <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} tickLine={false} />
            <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} />
            <Tooltip 
              contentStyle={{
                background: isDark ? "#121b2e" : "#fff",
                border: isDark ? "1px solid rgba(255,255,255,0.08)" : "1px solid #e2e8f0",
                borderRadius: "12px",
                color: isDark ? "#fff" : "#334155"
              }}
              labelStyle={{ color: isDark ? "#cbd5e1" : "#0f172a", fontWeight: "600" }}
              formatter={(value) => [`₹${value.toLocaleString()}`, "Collected"]}
            />
            <Line
              type="monotone"
              dataKey="revenue"
              stroke="#2563EB"
              strokeWidth={3}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

export default RevenueChart;