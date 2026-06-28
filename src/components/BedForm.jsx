import { useEffect, useState } from "react";
import { getBuildingNames } from "../services/buildingService";
import { getRoomsByBuilding } from "../services/roomService";
import { useBuilding } from "../context/BuildingContext";
import "./BedsForm.css";

function BedForm({ onSave, onClose, initialData }) {
  const { selectedBuilding } = useBuilding();

  const [bed, setBed] = useState(
    initialData || {
      building: selectedBuilding ? selectedBuilding.name : "",
      roomNumber: "",
      bedNumber: "",
      status: "Available",
    }
  );

  const [buildings, setBuildings] = useState([]);
  const [rooms, setRooms] = useState([]);

  useEffect(() => {
    const loadBuildingsList = async () => {
      try {
        const list = await getBuildingNames();
        setBuildings(list);
      } catch (err) {
        console.error(err);
      }
    };
    loadBuildingsList();
  }, []);

  useEffect(() => {
    const loadRoomsList = async () => {
      if (!bed.building) {
        setRooms([]);
        return;
      }
      try {
        const list = await getRoomsByBuilding(bed.building);
        setRooms(list);
      } catch (err) {
        console.error(err);
      }
    };
    loadRoomsList();
  }, [bed.building]);

  const handleChange = (e) => {
    setBed({
      ...bed,
      [e.target.name]: e.target.value,
    });
  };

  const handleBuildingChange = (e) => {
    setBed({
      ...bed,
      building: e.target.value,
      roomNumber: "", // reset room number when building changes
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(bed);
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h2>{initialData ? "Edit Bed" : "Add Bed"}</h2>

        <form onSubmit={handleSubmit}>
          <div className="form-group mb-4">
            <label className="block text-xs font-semibold text-slate-500 mb-1">Building</label>
            <select
              name="building"
              value={bed.building}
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

          <div className="form-group mb-4">
            <label className="block text-xs font-semibold text-slate-500 mb-1">Room Number</label>
            <select
              name="roomNumber"
              value={bed.roomNumber}
              onChange={handleChange}
              required
              disabled={!bed.building}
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

          <div className="form-group mb-4">
            <input
              name="bedNumber"
              placeholder="Bed Number (e.g. Bed-1, Bed-2)"
              value={bed.bedNumber}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="form-group mb-4">
            <label className="block text-xs font-semibold text-slate-500 mb-1">Status</label>
            <select
              name="status"
              value={bed.status}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            >
              <option value="Available">Available</option>
              <option value="Occupied">Occupied</option>
              <option value="Maintenance">Maintenance</option>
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

export default BedForm;