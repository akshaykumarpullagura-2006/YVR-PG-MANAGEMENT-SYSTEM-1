import React, { useEffect, useState } from "react";
import { useBuilding } from "../../context/BuildingContext";
import { getExpenses, addExpense, updateExpense, deleteExpense } from "../../services/expenseService";
import ExpenseForm from "../../components/ExpenseForm";
import { Plus, Search, Edit2, Trash2, AlertCircle, ArrowUpDown } from "lucide-react";
import { toast } from "sonner";
import "../Complaints/Complaints.css"; // Reuse premium badge styles
import { motion } from "framer-motion";

function Expenses() {
  const { selectedBuilding } = useBuilding();

  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [sortBy, setSortBy] = useState("date");
  const [sortOrder, setSortOrder] = useState("desc");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Form Modals
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemToDelete, setItemToDelete] = useState(null);

  const loadData = async () => {
    if (!selectedBuilding) return;
    setLoading(true);
    try {
      const data = await getExpenses();
      // Fallback: show legacy expenses without building field, or match current building name
      const filtered = data.filter(
        (e) => !e.building || e.building === selectedBuilding.name
      );
      setExpenses(filtered);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load expenses");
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
        await updateExpense(editingItem.id, {
          ...formData,
          building: selectedBuilding.name,
          amount: Number(formData.amount),
        });
        toast.success("Expense log updated!");
      } else {
        await addExpense({
          ...formData,
          building: selectedBuilding.name,
          amount: Number(formData.amount),
        });
        toast.success("Expense registered successfully!");
      }
      setShowForm(false);
      setEditingItem(null);
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to save expense log");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!itemToDelete) return;
    try {
      await deleteExpense(itemToDelete.id);
      toast.success("Expense log deleted!");
      setItemToDelete(null);
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete expense");
    }
  };

  // Filter and Sort Logic
  const filtered = expenses
    .filter((expense) => {
      const matchesSearch =
        expense.title?.toLowerCase().includes(search.toLowerCase()) ||
        expense.paidBy?.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = categoryFilter
        ? expense.category === categoryFilter
        : true;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      let valA = a[sortBy] || "";
      let valB = b[sortBy] || "";

      if (typeof valA === "string") valA = valA.toLowerCase();
      if (typeof valB === "string") valB = valB.toLowerCase();

      if (valA < valB) return sortOrder === "asc" ? -1 : 1;
      if (valA > valB) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });

  // Pagination bounds
  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const paginatedItems = filtered.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const toggleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
  };

  // Unique categories list for filter
  const categoriesList = [
    ...new Set(expenses.map((e) => e.category).filter(Boolean)),
  ].sort();

  // Aggregate total expenses
  const totalExpenseSum = filtered.reduce((sum, e) => sum + Number(e.amount || 0), 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="crud-page"
    >
      <div className="page-header flex justify-between items-center mb-6">
        <div>
          <h2>Expenses Management</h2>
          <p className="text-slate-500">Track and log utility, maintenance, and food bills.</p>
        </div>
        <button
          className="add-btn flex items-center gap-2"
          onClick={() => {
            setEditingItem(null);
            setShowForm(true);
          }}
        >
          <Plus size={18} />
          <span>Add Expense</span>
        </button>
      </div>

      {/* Summary cost block */}
      <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 mb-6 flex justify-between items-center">
        <div>
          <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider">Total Expense Amount</span>
          <h3 className="text-2xl font-bold text-slate-800 mt-1">₹{totalExpenseSum.toLocaleString()}</h3>
        </div>
        <div className="bg-blue-100 text-blue-600 px-3 py-1.5 rounded-lg font-bold text-sm">
          {filtered.length} Expense Logs
        </div>
      </div>

      {/* Search and Filters */}
      <div className="filter-bar flex flex-wrap gap-4 items-center mb-6 p-4 bg-white rounded-xl shadow-xs">
        <div className="search-input relative flex-1 min-w-[240px]">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by title or paid by..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg outline-none focus:border-blue-500"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="filter-select px-3 py-2 border border-slate-200 rounded-lg outline-none"
        >
          <option value="">All Categories</option>
          {categoriesList.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* List content */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="inline-block border-2 border-t-blue-500 border-slate-200 animate-spin rounded-full w-8 h-8 mb-2" />
          <p className="text-slate-500">Loading expense logs...</p>
        </div>
      ) : paginatedItems.length === 0 ? (
        <div className="empty-state-card text-center py-16 bg-white rounded-2xl shadow-xs border border-slate-100">
          <AlertCircle size={48} className="mx-auto mb-4 text-slate-400" />
          <h3 className="text-lg font-bold text-slate-700">No Expenses Found</h3>
          <p className="text-slate-500 mt-2">No expenses logged match your parameters.</p>
        </div>
      ) : (
        <div className="table-responsive bg-white rounded-xl shadow-xs border border-slate-100 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs font-semibold uppercase border-b border-slate-100">
                <th className="p-4 cursor-pointer hover:bg-slate-100" onClick={() => toggleSort("title")}>
                  <div className="flex items-center gap-1.5">
                    Title <ArrowUpDown size={14} />
                  </div>
                </th>
                <th className="p-4">Category</th>
                <th className="p-4 cursor-pointer hover:bg-slate-100" onClick={() => toggleSort("amount")}>
                  <div className="flex items-center gap-1.5">
                    Amount <ArrowUpDown size={14} />
                  </div>
                </th>
                <th className="p-4 cursor-pointer hover:bg-slate-100" onClick={() => toggleSort("date")}>
                  <div className="flex items-center gap-1.5">
                    Date <ArrowUpDown size={14} />
                  </div>
                </th>
                <th className="p-4">Paid By</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedItems.map((e) => (
                <tr key={e.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition">
                  <td className="p-4 font-medium text-slate-900">{e.title}</td>
                  <td className="p-4 text-slate-700">
                    <span className="badge badge-info">{e.category}</span>
                  </td>
                  <td className="p-4 text-slate-900 font-semibold">₹{Number(e.amount || 0).toLocaleString()}</td>
                  <td className="p-4 text-slate-500">{e.date}</td>
                  <td className="p-4 text-slate-700 font-medium">{e.paidBy}</td>
                  <td className="p-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => {
                          setEditingItem(e);
                          setShowForm(true);
                        }}
                        className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition border-none bg-transparent cursor-pointer"
                        aria-label="Edit expense"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => setItemToDelete(e)}
                        className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition border-none bg-transparent cursor-pointer"
                        aria-label="Delete expense"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="pagination flex items-center justify-between border-t border-slate-100 px-6 py-4 bg-slate-50/50">
              <span className="text-sm text-slate-500">
                Showing {(currentPage - 1) * itemsPerPage + 1} -{" "}
                {Math.min(currentPage * itemsPerPage, filtered.length)} of{" "}
                {filtered.length} entries
              </span>
              <div className="flex gap-2">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(currentPage - 1)}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 text-sm font-semibold"
                >
                  Previous
                </button>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(currentPage + 1)}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 text-sm font-semibold"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <ExpenseForm
          onSave={handleSave}
          onClose={() => {
            setShowForm(false);
            setEditingItem(null);
          }}
          initialData={editingItem}
        />
      )}

      {/* Custom Confirmation Modal */}
      {itemToDelete && (
        <div className="confirm-overlay z-50">
          <div className="confirm-modal max-w-sm w-full p-6 bg-white rounded-2xl shadow-xl border border-slate-100 text-center">
            <h3 className="text-lg font-bold text-slate-800">Confirm Deletion</h3>
            <p className="text-slate-500 mt-2 mb-6">
              Are you sure you want to delete this expense entry?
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

export default Expenses;