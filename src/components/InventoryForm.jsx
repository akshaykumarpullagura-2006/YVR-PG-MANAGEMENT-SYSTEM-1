import React, { useState } from "react";
import "./RoomForm.css"; // Reuse existing modal overlays and layouts

function InventoryForm({ onSave, onClose, initialData }) {
  const [item, setItem] = useState(
    initialData || {
      itemName: "",
      quantity: "",
      status: "In Stock",
    }
  );

  const handleChange = (e) => {
    setItem({
      ...item,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...item,
      quantity: Number(item.quantity),
    });
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h2>{initialData ? "Edit Inventory" : "Add Inventory Item"}</h2>

        <form onSubmit={handleSubmit}>
          <div className="form-group mb-4">
            <input
              name="itemName"
              placeholder="Item Name (e.g. Bed Sheet, Milk Packet)"
              value={item.itemName}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="form-group mb-4">
            <input
              type="number"
              name="quantity"
              placeholder="Quantity"
              value={item.quantity}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="form-group mb-4">
            <select
              name="status"
              value={item.status}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            >
              <option value="In Stock">In Stock</option>
              <option value="Low Stock">Low Stock</option>
              <option value="Out of Stock">Out of Stock</option>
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

export default InventoryForm;
