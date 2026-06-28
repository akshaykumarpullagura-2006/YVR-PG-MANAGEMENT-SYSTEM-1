import React, { useEffect, useState } from "react";
import { useBuilding } from "../../context/BuildingContext";
import { getFoodMenu, addFoodMenuItem, updateFoodMenuItem, deleteFoodMenuItem } from "../../services/foodService";
import FoodForm from "../../components/FoodForm";
import { Plus, Edit2, Trash2, Calendar, Coffee } from "lucide-react";
import { toast } from "sonner";
import "../Complaints/Complaints.css"; // Reuse premium badge styles
import { motion } from "framer-motion";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

function Food() {
  const { selectedBuilding } = useBuilding();

  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDayTab, setSelectedDayTab] = useState("Monday");
  const [mealFilter, setMealFilter] = useState("");

  // Modals and Forms
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemToDelete, setItemToDelete] = useState(null);

  const loadData = async () => {
    if (!selectedBuilding) return;
    setLoading(true);
    try {
      const data = await getFoodMenu();
      const filtered = data.filter((item) => item.building === selectedBuilding.name);
      setMenu(filtered);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load food menu");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedBuilding]);

  const handleSave = async (formData) => {
    try {
      if (editingItem) {
        await updateFoodMenuItem(editingItem.id, {
          ...formData,
          building: selectedBuilding.name,
        });
        toast.success("Food menu item updated!");
      } else {
        await addFoodMenuItem({
          ...formData,
          building: selectedBuilding.name,
        });
        toast.success("Food menu item added!");
      }
      setShowForm(false);
      setEditingItem(null);
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to save food menu item");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!itemToDelete) return;
    try {
      await deleteFoodMenuItem(itemToDelete.id);
      toast.success("Food menu item deleted!");
      setItemToDelete(null);
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete food item");
    }
  };

  // Filter menu items by selected day and meal type
  const filteredMeals = menu.filter((item) => {
    const matchesDay = item.day === selectedDayTab;
    const matchesMeal = mealFilter ? item.mealType === mealFilter : true;
    return matchesDay && matchesMeal;
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="crud-page"
    >
      <div className="page-header flex justify-between items-center mb-6">
        <div>
          <h2>Food Menu</h2>
          <p className="text-slate-500">Manage the weekly meal calendar for your residents.</p>
        </div>
        <button
          className="add-btn flex items-center gap-2"
          onClick={() => {
            setEditingItem(null);
            setShowForm(true);
          }}
        >
          <Plus size={18} />
          <span>Add Menu Item</span>
        </button>
      </div>

      {/* Weekdays Tab Selector & Meal Filter Row */}
      <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4 mb-8 pb-4 border-b border-slate-200">
        <div className="flex overflow-x-auto gap-2 pb-2 md:pb-0 scrollbar-none">
          {DAYS.map((day) => (
            <button
              key={day}
              onClick={() => setSelectedDayTab(day)}
              className={`px-4 py-2.5 text-sm font-semibold rounded-xl transition-all border-none cursor-pointer whitespace-nowrap ${
                selectedDayTab === day
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20"
                  : "bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              {day}
            </button>
          ))}
        </div>

        <select
          value={mealFilter}
          onChange={(e) => setMealFilter(e.target.value)}
          className="px-4 py-2.5 border border-slate-200 rounded-xl outline-none text-sm font-semibold bg-white text-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        >
          <option value="">All Meal Types</option>
          <option value="Breakfast">Breakfast</option>
          <option value="Lunch">Lunch</option>
          <option value="Dinner">Dinner</option>
        </select>
      </div>

      {/* Menu Cards List */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="inline-block border-2 border-t-blue-500 border-slate-200 animate-spin rounded-full w-8 h-8 mb-2" />
          <p className="text-slate-500">Loading meals menu...</p>
        </div>
      ) : filteredMeals.length === 0 ? (
        <div className="empty-state-card text-center py-20 bg-white rounded-2xl shadow-xs border border-slate-100">
          <Coffee size={48} className="mx-auto mb-4 text-slate-400 animate-bounce" />
          <h3 className="text-lg font-bold text-slate-700">No Meals Logged</h3>
          <p className="text-slate-500 mt-2">No menu entries registered for {selectedDayTab} yet.</p>
          <button
            className="add-btn mt-6 flex items-center gap-2 mx-auto"
            onClick={() => {
              setEditingItem({ day: selectedDayTab, mealType: "Breakfast", menuItem: "" });
              setShowForm(true);
            }}
          >
            <Plus size={18} />
            <span>Add Meal Item</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMeals.map((item) => (
            <div key={item.id} className="bg-white rounded-xl shadow-xs border border-slate-100 p-5 flex flex-col justify-between hover:shadow-md transition">
              <div>
                <div className="flex justify-between items-center mb-3">
                  <span className="text-xs uppercase font-extrabold tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md">
                    {item.mealType}
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => {
                        setEditingItem(item);
                        setShowForm(true);
                      }}
                      className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition border-none bg-transparent cursor-pointer"
                      aria-label="Edit meal"
                    >
                      <Edit2 size={15} />
                    </button>
                    <button
                      onClick={() => setItemToDelete(item)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition border-none bg-transparent cursor-pointer"
                      aria-label="Delete meal"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
                <h3 className="text-lg font-bold text-slate-800 mb-1">{item.menuItem}</h3>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-4 pt-3 border-t border-slate-50">
                <Calendar size={13} />
                <span>Repeats every {item.day}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <FoodForm
          onSave={handleSave}
          onClose={() => {
            setShowForm(false);
            setEditingItem(null);
          }}
          initialData={editingItem || { day: selectedDayTab, mealType: "Breakfast", menuItem: "" }}
        />
      )}

      {/* Custom Confirmation Deletion Overlay */}
      {itemToDelete && (
        <div className="confirm-overlay z-50">
          <div className="confirm-modal max-w-sm w-full p-6 bg-white rounded-2xl shadow-xl border border-slate-100 text-center">
            <h3 className="text-lg font-bold text-slate-800">Confirm Deletion</h3>
            <p className="text-slate-500 mt-2 mb-6">
              Are you sure you want to delete this food item from the menu?
            </p>
            <div className="flex gap-4">
              <button
                className="flex-1 px-4 py-2.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl font-semibold border-none cursor-pointer"
                onClick={() => setItemToDelete(null)}
              >
                Cancel
              </button>
              <button
                className="flex-1 px-4 py-2.5 bg-red-600 text-white hover:bg-red-700 rounded-xl font-semibold border-none cursor-pointer"
                onClick={handleDeleteConfirm}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}

export default Food;
