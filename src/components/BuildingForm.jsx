import { useState } from "react";
import "./BuildingForm.css";

function BuildingForm({ onSave, onClose, initialData }) {
  const [building, setBuilding] = useState(
    initialData || {
      name: "",
      address: "",
      floors: "",
      rooms: "",
    }
  );

  const handleChange = (e) => {
    setBuilding({
      ...building,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(building);
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h2>{initialData ? "Edit Building" : "Add Building"}</h2>

        <form onSubmit={handleSubmit}>
          <input
            name="name"
            placeholder="Building Name"
            value={building.name}
            onChange={handleChange}
            required
          />

          <input
            name="address"
            placeholder="Address"
            value={building.address}
            onChange={handleChange}
            required
          />

          <input
            type="number"
            name="floors"
            placeholder="Floors"
            value={building.floors}
            onChange={handleChange}
            required
          />

          <input
            type="number"
            name="rooms"
            placeholder="Rooms"
            value={building.rooms}
            onChange={handleChange}
            required
          />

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

export default BuildingForm;