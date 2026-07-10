import React, { useEffect, useState } from "react";
import { getVisitors, addVisitor, checkoutVisitor, deleteVisitor } from "../../services/visitorService";
import { getStudents } from "../../services/studentService";
import { useBuilding } from "../../context/BuildingContext";
import { Plus, Search, CheckCircle, Trash2, AlertCircle, ArrowUpDown, User, Calendar, Clock, Phone, BookOpen } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import "../Complaints/Complaints.css"; // Reuse modal and badge CSS

function Visitors() {
  const { selectedBuilding } = useBuilding();

  const [visitors, setVisitors] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("checkInTime");
  const [sortOrder, setSortOrder] = useState("desc");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Form & Delete Modals
  const [showForm, setShowForm] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);

  // Form State
  const [form, setForm] = useState({
    name: "",
    phone: "",
    studentVisited: "",
    purpose: "Delivery",
    checkInTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    checkOutTime: "",
    status: "Checked In",
    building: selectedBuilding ? selectedBuilding.name : "",
    date: new Date().toISOString().split("T")[0]
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [visitorData, studentData] = await Promise.all([
        getVisitors(),
        getStudents()
      ]);

      const filteredVisitors = selectedBuilding 
        ? visitorData.filter((item) => item.building === selectedBuilding.name)
        : visitorData;
      setVisitors(filteredVisitors);

      const filteredStudents = selectedBuilding
        ? studentData.filter((item) => item.building === selectedBuilding.name && item.status === "Active")
        : studentData;
      setStudents(filteredStudents);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load visitor log");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedBuilding]);

  useEffect(() => {
    if (selectedBuilding) {
      setForm((prev) => ({ ...prev, building: selectedBuilding.name }));
    }
  }, [selectedBuilding, showForm]);

  const handleCheckoutClick = async (visitor) => {
    try {
      await checkoutVisitor(visitor.id, visitor.name);
      toast.success(`${visitor.name} checked out!`);
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to check out visitor");
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const data = {
        ...form,
        checkInTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      await addVisitor(data);
      toast.success("Visitor logged and checked in!");
      setShowForm(false);
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to log visitor details");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!itemToDelete) return;
    try {
      await deleteVisitor(itemToDelete.id, itemToDelete.name);
      toast.success("Visitor log deleted");
      setItemToDelete(null);
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete log");
    }
  };

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const filtered = visitors
    .filter((v) => {
      const matchesSearch =
        v.name?.toLowerCase().includes(search.toLowerCase()) ||
        v.studentVisited?.toLowerCase().includes(search.toLowerCase()) ||
        v.phone?.includes(search);
      const matchesStatus = statusFilter ? v.status === statusFilter : true;
      return matchesSearch && matchesStatus;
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

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const paginatedItems = filtered.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="crud-page"
    >
      <div className="page-header flex justify-between items-center mb-6">
        <div>
          <h2>Visitor Log Book</h2>
          <p className="text-slate-500">Log guest check-ins, delivery agents, and maintenance visitors.</p>
        </div>
        <button className="add-btn flex items-center gap-2" onClick={() => setShowForm(true)}>
          <Plus size={18} />
          <span>New Check-In</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="filter-bar flex flex-wrap gap-4 items-center mb-6 p-4 bg-white rounded-xl shadow-xs">
        <div className="search-input relative flex-1 min-w-[240px]">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search visitor or resident visited..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg outline-none focus:border-blue-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="filter-select px-3 py-2 border border-slate-200 rounded-lg outline-none"
        >
          <option value="">All Statuses</option>
          <option value="Checked In">Still Inside</option>
          <option value="Checked Out">Checked Out</option>
        </select>
      </div>

      {/* Log Book table */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="inline-block border-2 border-t-blue-500 border-slate-200 animate-spin rounded-full w-8 h-8 mb-2" />
          <p className="text-slate-500">Loading visitor logs...</p>
        </div>
      ) : paginatedItems.length === 0 ? (
        <div className="empty-state-card text-center py-16 bg-white rounded-2xl shadow-xs border border-slate-100">
          <AlertCircle size={48} className="mx-auto mb-4 text-slate-400" />
          <h3 className="text-lg font-bold text-slate-700">Empty Log Book</h3>
          <p className="text-slate-500 mt-2">No visitor registrations found for today.</p>
        </div>
      ) : (
        <div className="table-responsive bg-white rounded-xl shadow-xs border border-slate-100 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs font-semibold uppercase border-b border-slate-100">
                <th className="p-4">Visitor</th>
                <th className="p-4">Student Visited</th>
                <th className="p-4">Purpose</th>
                <th className="p-4">Timestamps</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedItems.map((v) => (
                <tr key={v.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-slate-50 dark:bg-slate-700 text-slate-600 dark:text-slate-200 rounded-xl flex items-center justify-center font-bold">
                        {v.name?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm">{v.name}</h4>
                        <span className="text-xs text-slate-400 font-semibold">{v.phone}</span>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <span className="text-slate-800 font-bold text-sm">Resident: {v.studentVisited}</span>
                  </td>
                  <td className="p-4">
                    <span className="text-xs font-extrabold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-500">
                      {v.purpose}
                    </span>
                  </td>
                  <td className="p-4 text-xs font-semibold text-slate-500">
                    <div className="flex items-center gap-1.5"><Calendar size={12} /> {v.date}</div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <Clock size={12} /> In: {v.checkInTime} {v.checkOutTime ? `• Out: ${v.checkOutTime}` : ""}
                    </div>
                  </td>
                  <td className="p-4">
                    <span className={`badge ${v.status === "Checked Out" ? "badge-success" : "badge-warning"}`}>
                      {v.status === "Checked Out" ? "Left Premises" : "Still Inside"}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex justify-end gap-2">
                      {v.status !== "Checked Out" && (
                        <button
                          onClick={() => handleCheckoutClick(v)}
                          title="Check Out Visitor"
                          className="flex items-center gap-1 px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg border-none text-xs font-bold cursor-pointer transition"
                        >
                          <CheckCircle size={14} />
                          <span>Check Out</span>
                        </button>
                      )}
                      <button
                        onClick={() => setItemToDelete(v)}
                        className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition border-none bg-transparent cursor-pointer"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {totalPages > 1 && (
            <div className="pagination flex items-center justify-between border-t border-slate-100 px-6 py-4 bg-slate-50/50">
              <span className="text-sm text-slate-500">
                Showing {(currentPage - 1) * itemsPerPage + 1} -{" "}
                {Math.min(currentPage * itemsPerPage, filtered.length)} of {filtered.length} entries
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

      {/* Check In Modal */}
      {showForm && (
        <div className="modal-overlay">
          <div className="modal">
            <h2>Log Visitor Access</h2>
            <form onSubmit={handleSave}>
              <div className="form-group mb-4">
                <input
                  name="name"
                  placeholder="Visitor Full Name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-slate-300 px-4 py-3.5 outline-none focus:border-blue-500"
                />
              </div>

              <div className="form-group mb-4">
                <input
                  name="phone"
                  placeholder="Visitor Phone"
                  value={form.phone}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-slate-300 px-4 py-3.5 outline-none focus:border-blue-500"
                />
              </div>

              <div className="form-group mb-4 flex gap-4">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Student Visited</label>
                  <select
                    name="studentVisited"
                    value={form.studentVisited}
                    onChange={handleChange}
                    required
                    className="w-full rounded-xl border border-slate-300 px-4 py-3.5 bg-white outline-none focus:border-blue-500"
                  >
                    <option value="">Select Resident</option>
                    {students.map((stud) => (
                      <option key={stud.id} value={stud.name}>
                        {stud.name} (Room {stud.room})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex-1">
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Purpose of Visit</label>
                  <select
                    name="purpose"
                    value={form.purpose}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3.5 bg-white outline-none focus:border-blue-500"
                  >
                    <option value="Delivery">Delivery / Courier</option>
                    <option value="Guest">Parent / Family Friend</option>
                    <option value="Maintenance">Maintenance Worker</option>
                    <option value="Inspection">Building Auditor</option>
                  </select>
                </div>
              </div>

              <div className="form-group mb-4">
                <label className="block text-xs font-semibold text-slate-500 mb-1">Active PG Building</label>
                <input
                  name="building"
                  value={form.building}
                  readOnly
                  className="w-full rounded-xl border border-slate-300 px-4 py-3.5 bg-slate-50 text-slate-500 outline-none"
                />
              </div>

              <div className="buttons">
                <button type="button" onClick={() => setShowForm(false)} className="cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="cursor-pointer">
                  Check-In Visitor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Deletion Modal */}
      {itemToDelete && (
        <div className="confirm-overlay z-50">
          <div className="confirm-modal max-w-sm w-full p-6 bg-white rounded-2xl shadow-xl border border-slate-100 text-center">
            <h3 className="text-lg font-bold text-slate-800">Confirm Deletion</h3>
            <p className="text-slate-500 mt-2 mb-6">
              Are you sure you want to delete visitor log entry for {itemToDelete.name}?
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

export default Visitors;
