import "./RecentActivity.css";

function RecentActivity({ activities }) {
  return (
    <div className="activity-card">
      <h2>Recent Activity</h2>

      {!activities || activities.length === 0 ? (
        <div className="activity-empty-state">
          No recent activity for this building.
        </div>
      ) : (
        activities.map((item, index) => (
          <div className="activity-item" key={index}>
            <div
              className="activity-dot"
              style={{ background: item.color }}
            ></div>

            <div className="activity-content">
              <h4>{item.title}</h4>
              <p>{item.user}</p>
            </div>

            <span>{item.time}</span>
          </div>
        ))
      )}
    </div>
  );
}

export default RecentActivity;