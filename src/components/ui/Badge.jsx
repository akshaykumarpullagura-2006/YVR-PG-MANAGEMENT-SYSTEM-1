import React from "react";
import "../../pages/Complaints/Complaints.css"; // Uses dynamic CSS badge classes

function Badge({ children, variant = "info" }) {
  const getBadgeClass = (v) => {
    switch (v) {
      case "danger":
      case "error":
      case "high":
      case "open":
      case "Pending":
      case "Out of Stock":
        return "badge-danger";
      case "warning":
      case "medium":
      case "In Progress":
      case "Low Stock":
        return "badge-warning";
      case "success":
      case "low":
      case "resolved":
      case "Paid":
      case "Active":
      case "In Stock":
        return "badge-success";
      case "info":
      case "Available":
      default:
        return "badge-info";
    }
  };

  return <span className={`badge ${getBadgeClass(variant)}`}>{children}</span>;
}

export default Badge;
