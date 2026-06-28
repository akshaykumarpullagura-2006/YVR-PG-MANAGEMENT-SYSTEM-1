import { useEffect, useState } from "react";
import { getBuildingNames } from "../services/buildingService";
import { useBuilding } from "../context/BuildingContext";
import "./RoomForm.css";

function RoomForm({ onSave, onClose, initialData }) {
  const { selectedBuilding } = useBuilding();

  const [room, setRoom] = useState(
    initialData || {
      building: selectedBuilding ? selectedBuilding.name : "",
      roomNumber: "",
      floor: "",
      beds: "",
      rent: "",
      type: "Non AC",
    }
  );

  const [buildings, setBuildings] = useState([]);

  useEffect(() => {
    const loadBuildingsList = async () => {
      try {
        const list = await getBuildingNames();
        setBuildings(list);
      } catch (err) {
        console.error("Failed to load buildings in RoomForm:", err);
      }
    };
    loadBuildingsList();
  }, []);

  const handleChange = (e) => {
    setRoom({
      ...room,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(room);
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h2>{initialData ? "Edit Room" : "Add Room"}</h2>

        <form onSubmit={handleSubmit}>
          <div className="form-group mb-4">
            <label className="block text-xs font-semibold text-slate-500 mb-1">Building</label>
            <select
              name="building"
              value={room.building}
              onChange={handleChange}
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

          <div className="form-group mb-4">
            <input
              name="roomNumber"
              placeholder="Room Number (e.g. 101, A-202)"
              value={room.roomNumber}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="form-group mb-4">
            <input
              type="number"
              name="floor"
              placeholder="Floor"
              value={room.floor}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="form-group mb-4">
            <input
              type="number"
              name="beds"
              placeholder="Beds (Capacity)"
              value={room.beds}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="form-group mb-4">
            <input
              type="number"
              name="rent"
              placeholder="Rent Per Bed (₹)"
              value={room.rent}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="form-group mb-4">
            <label className="block text-xs font-semibold text-slate-500 mb-1">Room Type</label>
            <select
              name="type"
              value={room.type}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
            >
              <option value="Non AC">Non AC</option>
              <option value="AC">AC</option>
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

export default RoomForm;