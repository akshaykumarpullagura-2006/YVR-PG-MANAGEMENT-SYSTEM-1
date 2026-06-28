import { useState } from "react";
import "./ExpenseForm.css";

function ExpenseForm({ onSave, onClose, initialData }) {
  const [expense, setExpense] = useState(
    initialData || {
      title: "",
      category: "",
      amount: "",
      date: new Date().toISOString().split("T")[0],
      paidBy: "",
    }
  );

  const handleChange = (e) => {
    setExpense({
      ...expense,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(expense);
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h2>{initialData ? "Edit Expense" : "Add Expense"}</h2>

        <form onSubmit={handleSubmit}>
          <div className="form-group mb-4">
            <input
              name="title"
              placeholder="Expense Title"
              value={expense.title}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="form-group mb-4">
            <input
              name="category"
              placeholder="Category (e.g. Food, Electricity, Internet)"
              value={expense.category}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="form-group mb-4">
            <input
              type="number"
              name="amount"
              placeholder="Amount (₹)"
              value={expense.amount}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="form-group mb-4">
            <label className="block text-xs font-semibold text-slate-500 mb-1">Expense Date</label>
            <input
              type="date"
              name="date"
              value={expense.date}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="form-group mb-4">
            <input
              name="paidBy"
              placeholder="Paid By (e.g. Owner, Manager)"
              value={expense.paidBy}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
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

export default ExpenseForm;