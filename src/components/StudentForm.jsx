import "./StudentForm.css";
import { useEffect, useState } from "react";
import { getBuildingNames } from "../services/buildingService";
import { getRoomsByBuilding } from "../services/roomService";
import { useBuilding } from "../context/BuildingContext";

function StudentForm({ onSave, onClose, initialData }) {
  const { selectedBuilding } = useBuilding();

  const [student, setStudent] = useState(
    initialData || {
      name: "",
      phone: "",
      email: "",
      aadhaar: "",
      building: selectedBuilding ? selectedBuilding.name : "",
      room: "",
      rent: "",
      joiningDate: "",
      status: "Active",
    }
  );

  const [buildings, setBuildings] = useState([]);
  const [rooms, setRooms] = useState([]);

  useEffect(() => {
    const loadBuildingsList = async () => {
      try {
        const data = await getBuildingNames();
        setBuildings(data);
      } catch (err) {
        console.error(err);
      }
    };
    loadBuildingsList();
  }, []);

  // Pre-load rooms on edit mode
  useEffect(() => {
    if (student.building) {
      loadRoomsForBuilding(student.building);
    }
  }, [student.building]);

  const loadRoomsForBuilding = async (buildingName) => {
    try {
      const roomData = await getRoomsByBuilding(buildingName);
      setRooms(roomData);
    } catch (err) {
      console.error(err);
    }
  };

  const handleBuildingChange = async (e) => {
    const buildingName = e.target.value;
    setStudent((prev) => ({
      ...prev,
      building: buildingName,
      room: "",
      rent: "",
    }));
  };

  const handleRoomChange = (e) => {
    const roomNumber = e.target.value;
    const selectedRoom = rooms.find((r) => r.roomNumber === roomNumber);

    setStudent((prev) => ({
      ...prev,
      room: roomNumber,
      rent: selectedRoom ? selectedRoom.rent : "",
    }));
  };

  const handleChange = (e) => {
    setStudent((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(student);
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h2>{initialData ? "Edit Resident Details" : "Add Student"}</h2>

        <form onSubmit={handleSubmit}>
          <div className="form-group mb-4">
            <input
              name="name"
              placeholder="Student Name"
              value={student.name}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="form-group mb-4">
            <input
              name="phone"
              placeholder="Phone Number"
              value={student.phone}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="form-group mb-4">
            <input
              type="email"
              name="email"
              placeholder="Email Address"
              value={student.email}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="form-group mb-4">
            <input
              name="aadhaar"
              placeholder="Aadhaar Card Number"
              value={student.aadhaar}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="form-group mb-4 flex gap-4">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Building</label>
              <select
                value={student.building}
                onChange={handleBuildingChange}
                required
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              >
                <option value="">Select Building</option>
                {buildings.map((b) => (
                  <option key={b.id} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Room Number</label>
              <select
                value={student.room}
                onChange={handleRoomChange}
                required
                disabled={!student.building}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              >
                <option value="">Select Room</option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.roomNumber}>
                    Room {r.roomNumber}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group mb-4">
            <label className="block text-xs font-semibold text-slate-500 mb-1">Monthly Rent Per Bed</label>
            <input
              type="number"
              value={student.rent}
              readOnly
              placeholder="Select a room to load rent"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none bg-slate-50 text-slate-500"
            />
          </div>

          <div className="form-group mb-4">
            <label className="block text-xs font-semibold text-slate-500 mb-1">Joining Date</label>
            <input
              type="date"
              name="joiningDate"
              value={student.joiningDate}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="form-group mb-4">
            <label className="block text-xs font-semibold text-slate-500 mb-1">Resident Status</label>
            <select
              name="status"
              value={student.status}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            >
              <option value="Active">Active</option>
              <option value="Left">Left</option>
            </select>
          </div>

          <div className="buttons">
            <button type="button" onClick={onClose}>
              Cancel
            </button>
            <button type="submit">
              {initialData ? "Update" : "Save Student"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default StudentForm;