import { useEffect, useState } from "react";
import { getStudents } from "../services/studentService";
import { useBuilding } from "../context/BuildingContext";
import "./RentForm.css";

function RentForm({ onSave, onClose, initialData }) {
  const { selectedBuilding } = useBuilding();

  const [rent, setRent] = useState(
    initialData || {
      student: "",
      room: "",
      month: "",
      amount: "",
      mode: "Cash",
      status: "Paid",
    }
  );

  const [studentsList, setStudentsList] = useState([]);

  useEffect(() => {
    const loadStudentsList = async () => {
      if (!selectedBuilding) return;
      try {
        const list = await getStudents();
        // Filter by current building and Active status
        const filtered = list.filter(
          (s) => s.building === selectedBuilding.name && s.status === "Active"
        );
        setStudentsList(filtered);
      } catch (err) {
        console.error("Failed to load students in RentForm:", err);
      }
    };
    loadStudentsList();
  }, [selectedBuilding]);

  const handleChange = (e) => {
    setRent({
      ...rent,
      [e.target.name]: e.target.value,
    });
  };

  const handleStudentChange = (e) => {
    const studentName = e.target.value;
    const student = studentsList.find((s) => s.name === studentName);

    setRent({
      ...rent,
      student: studentName,
      room: student ? student.room : "",
      amount: student ? student.rent : "",
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(rent);
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h2>{initialData ? "Edit Rent Receipt" : "Collect Rent"}</h2>

        <form onSubmit={handleSubmit}>
          <div className="form-group mb-4">
            <label className="block text-xs font-semibold text-slate-500 mb-1">Select Student</label>
            <select
              name="student"
              value={rent.student}
              onChange={handleStudentChange}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            >
              <option value="">Select Resident</option>
              {studentsList.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name} (Room {s.room})
                </option>
              ))}
              {/* Fallback if student is already in initialData but inactive */}
              {initialData && !studentsList.some((s) => s.name === rent.student) && (
                <option value={rent.student}>{rent.student}</option>
              )}
            </select>
          </div>

          <div className="form-group mb-4">
            <label className="block text-xs font-semibold text-slate-500 mb-1">Room Number</label>
            <input
              name="room"
              placeholder="Room Number"
              value={rent.room}
              readOnly
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none bg-slate-50 text-slate-500"
            />
          </div>

          <div className="form-group mb-4">
            <input
              name="month"
              placeholder="Billing Month (e.g. June 2026)"
              value={rent.month}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="form-group mb-4">
            <label className="block text-xs font-semibold text-slate-500 mb-1">Rent Amount (₹)</label>
            <input
              type="number"
              name="amount"
              placeholder="Rent Amount"
              value={rent.amount}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="form-group mb-4">
            <label className="block text-xs font-semibold text-slate-500 mb-1">Payment Mode</label>
            <select
              name="mode"
              value={rent.mode}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
            >
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Bank Transfer">Bank Transfer</option>
            </select>
          </div>

          <div className="form-group mb-4">
            <label className="block text-xs font-semibold text-slate-500 mb-1">Status</label>
            <select
              name="status"
              value={rent.status}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
            >
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
            </select>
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

export default RentForm;