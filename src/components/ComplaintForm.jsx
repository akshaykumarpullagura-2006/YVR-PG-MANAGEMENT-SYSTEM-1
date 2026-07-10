import React, { useState } from "react";
import "./RoomForm.css";

function ComplaintForm({ onSave, onClose, initialData, students = [], buildingName = "" }) {
  const [customStudentName, setCustomStudentName] = useState(() => {
    if (initialData && initialData.studentName) {
      return initialData.studentName;
    }
    return "";
  });

  const [complaint, setComplaint] = useState(() => {
    const base = initialData || {
      studentName: "",
      roomNumber: "",
      title: "",
      description: "",
      status: "Open",
      severity: "Medium",
      date: new Date().toISOString().split("T")[0],
    };
    
    // If editing and name doesn't match list of room students, set to "Other"
    if (initialData && students.length > 0) {
      const matches = students.filter(s => 
        s.building?.toLowerCase() === buildingName?.toLowerCase() &&
        String(s.room || "").trim().toLowerCase() === String(initialData.roomNumber || "").trim().toLowerCase() &&
        s.status === "Active"
      );
      const exists = matches.some(s => s.name === initialData.studentName);
      if (!exists && matches.length > 0) {
        return { ...base, studentName: "Other" };
      }
    }
    return base;
  });

  const filteredStudents = students.filter(s => 
    s.building?.toLowerCase() === buildingName?.toLowerCase() &&
    String(s.room || "").trim().toLowerCase() === String(complaint.roomNumber || "").trim().toLowerCase() &&
    s.status === "Active"
  );

  const handleChange = (e) => {
    const { name, value } = e.target;
    setComplaint((prev) => {
      const updated = { ...prev, [name]: value };
      if (name === "roomNumber") {
        updated.studentName = "";
        setCustomStudentName("");
      }
      return updated;
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const finalStudentName = 
      filteredStudents.length > 0 && complaint.studentName === "Other"
        ? customStudentName.trim()
        : complaint.studentName.trim();
        
    onSave({
      ...complaint,
      studentName: finalStudentName
    });
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h2>{initialData ? "Update Complaint" : "Log Resident Complaint"}</h2>

        <form onSubmit={handleSubmit}>
          {/* Room Number First */}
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

          {/* Resident Name Second */}
          <div className="form-group mb-4">
            {filteredStudents.length > 0 ? (
              <select
                name="studentName"
                value={complaint.studentName}
                onChange={handleChange}
                required
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200 bg-white dark:bg-slate-700"
              >
                <option value="">Select Resident</option>
                {filteredStudents.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
                <option value="Other">Other / Enter manually</option>
              </select>
            ) : (
              <input
                name="studentName"
                placeholder={complaint.roomNumber ? "Resident Name" : "Enter room number first"}
                value={complaint.studentName}
                onChange={handleChange}
                required
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              />
            )}
          </div>

          {filteredStudents.length > 0 && complaint.studentName === "Other" && (
            <div className="form-group mb-4">
              <input
                name="customStudentName"
                placeholder="Type resident name manually"
                value={customStudentName}
                onChange={(e) => setCustomStudentName(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              />
            </div>
          )}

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
