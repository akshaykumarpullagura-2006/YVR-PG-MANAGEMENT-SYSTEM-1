import "./StudentForm.css";
import { useEffect, useState } from "react";
import { getBuildingNames } from "../services/buildingService";
import { getRoomsByBuilding } from "../services/roomService";
import { getBeds } from "../services/bedService";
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
      bedNumber: "",
      rent: "",
      joiningDate: "",
      status: "Active",
      docType: "Aadhaar",
      docName: "",
    }
  );

  const [buildings, setBuildings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [availableBeds, setAvailableBeds] = useState([]);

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

  // Load beds when room changes
  useEffect(() => {
    if (student.building && student.room) {
      loadBedsForRoom(student.building, student.room);
    } else {
      setAvailableBeds([]);
    }
  }, [student.building, student.room]);

  const loadRoomsForBuilding = async (buildingName) => {
    try {
      const roomData = await getRoomsByBuilding(buildingName);
      setRooms(roomData);
    } catch (err) {
      console.error(err);
    }
  };

  const loadBedsForRoom = async (buildingName, roomNumber) => {
    try {
      const allBeds = await getBeds();
      const filteredBeds = allBeds.filter(
        (b) =>
          b.building === buildingName &&
          b.roomNumber === roomNumber &&
          (b.status === "Available" || (initialData && b.bedNumber === initialData.bedNumber))
      );
      setAvailableBeds(filteredBeds);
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
      bedNumber: "",
      rent: "",
    }));
  };

  const handleRoomChange = (e) => {
    const roomNumber = e.target.value;
    const selectedRoom = rooms.find((r) => r.roomNumber === roomNumber);

    setStudent((prev) => ({
      ...prev,
      room: roomNumber,
      bedNumber: "",
      rent: selectedRoom ? selectedRoom.rent : "",
    }));
  };

  const handleChange = (e) => {
    setStudent((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setStudent((prev) => ({
        ...prev,
        docName: file.name,
      }));
    }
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
              placeholder="Aadhaar / ID Card Number"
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
                    Room {r.roomNumber} ({r.type})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group mb-4 flex gap-4">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Bed Assignment</label>
              <select
                name="bedNumber"
                value={student.bedNumber}
                onChange={handleChange}
                required
                disabled={!student.room}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              >
                <option value="">Select Bed</option>
                {availableBeds.map((b) => (
                  <option key={b.id} value={b.bedNumber}>
                    Bed {b.bedNumber}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Monthly Rent</label>
              <input
                type="number"
                value={student.rent}
                readOnly
                placeholder="Select room"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none bg-slate-50 text-slate-500 font-bold"
              />
            </div>
          </div>

          <div className="form-group mb-4 flex gap-4">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-500 mb-1">ID Document Type</label>
              <select
                name="docType"
                value={student.docType}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              >
                <option value="Aadhaar">Aadhaar Card</option>
                <option value="PAN">PAN Card</option>
                <option value="Passport">Passport</option>
                <option value="StudentID">Student ID</option>
              </select>
            </div>

            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-500 mb-1">ID Document Upload</label>
              <input
                type="file"
                onChange={handleFileChange}
                className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
              {student.docName && (
                <span className="text-xs text-emerald-600 block mt-1">✓ Attached: {student.docName}</span>
              )}
            </div>
          </div>

          <div className="form-group mb-4 flex gap-4">
            <div className="flex-1">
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

            {initialData && (
              <div className="flex-1">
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
            )}
          </div>

          <div className="buttons">
            <button type="button" onClick={onClose} className="cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="cursor-pointer">
              {initialData ? "Update" : "Save Student"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default StudentForm;