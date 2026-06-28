import React, { useState } from "react";
import "./RoomForm.css";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const MEALS = ["Breakfast", "Lunch", "Dinner"];

function FoodForm({ onSave, onClose, initialData }) {
  const [foodItem, setFoodItem] = useState(
    initialData || {
      day: "Monday",
      mealType: "Breakfast",
      menuItem: "",
    }
  );

  const handleChange = (e) => {
    setFoodItem({
      ...foodItem,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(foodItem);
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h2>{initialData ? "Edit Food Menu" : "Add Food Menu Item"}</h2>

        <form onSubmit={handleSubmit}>
          <div className="form-group mb-4">
            <select
              name="day"
              value={foodItem.day}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            >
              {DAYS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group mb-4">
            <select
              name="mealType"
              value={foodItem.mealType}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            >
              {MEALS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group mb-4">
            <input
              name="menuItem"
              placeholder="Menu Details (e.g. Rice, Dal, Chapati)"
              value={foodItem.menuItem}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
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

export default FoodForm;
