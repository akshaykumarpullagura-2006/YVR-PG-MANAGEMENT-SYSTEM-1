import React, { useState } from "react";
import "./RoomForm.css";

function ComplaintForm({ onSave, onClose, initialData }) {
  const [complaint, setComplaint] = useState(
    initialData || {
      studentName: "",
      roomNumber: "",
      title: "",
      description: "",
      status: "Open",
      severity: "Medium",
      date: new Date().toISOString().split("T")[0],
    }
  );

  const handleChange = (e) => {
    setComplaint({
      ...complaint,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(complaint);
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h2>{initialData ? "Update Complaint" : "Log Resident Complaint"}</h2>

        <form onSubmit={handleSubmit}>
          <div className="form-group mb-4">
            <input
              name="studentName"
              placeholder="Resident Name"
              value={complaint.studentName}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="form-group mb-4">
            <input
              name="roomNumber"
              placeholder="Room Number"
              value={complaint.roomNumber}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="form-group mb-4">
            <input
              name="title"
              placeholder="Complaint Title (e.g. WiFi issue, Tap leakage)"
              value={complaint.title}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="form-group mb-4">
            <textarea
              name="description"
              placeholder="Provide more details about the complaint..."
              value={complaint.description}
              onChange={handleChange}
              required
              rows={3}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200 resize-none"
            />
          </div>

          <div className="form-group mb-4">
            <input
              type="date"
              name="date"
              value={complaint.date}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="form-group mb-4 flex gap-4">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Severity</label>
              <select
                name="severity"
                value={complaint.severity}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>

            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Status</label>
              <select
                name="status"
                value={complaint.status}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              >
                <option value="Open">Open</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>
            </div>
          </div>

          <div className="buttons">
            <button type="button" onClick={onClose}>
              Cancel
            </button>
            <button type="submit">
              {initialData ? "Update" : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ComplaintForm;
