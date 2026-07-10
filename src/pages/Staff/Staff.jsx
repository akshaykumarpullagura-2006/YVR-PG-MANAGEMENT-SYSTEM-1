import React, { useEffect, useState } from "react";
import { getStaff, addStaff, updateStaff, deleteStaff } from "../../services/staffService";
import { useBuilding } from "../../context/BuildingContext";
import { Plus, Search, Edit2, Trash2, AlertCircle, ArrowUpDown, Shield, Phone, Mail, User } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import "../Complaints/Complaints.css"; // Reuse modal overlays and badges

function Staff() {
  const { selectedBuilding } = useBuilding();

  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [sortOrder, setSortOrder] = useState("asc");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Form Modal States
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemToDelete, setItemToDelete] = useState(null);

  // Form State
  const [form, setForm] = useState({
    name: "",
    role: "Warden",
    phone: "",
    email: "",
    status: "Active",
    shift: "Day",
    building: selectedBuilding ? selectedBuilding.name : "",
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await getStaff();
      // Filter by building if applicable
      const filtered = selectedBuilding 
        ? data.filter((item) => item.building === selectedBuilding.name)
        : data;
      setStaff(filtered);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load staff list");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedBuilding]);

  // Sync form building field
  useEffect(() => {
    if (selectedBuilding) {
      setForm((prev) => ({ ...prev, building: selectedBuilding.name }));
    }
  }, [selectedBuilding, showForm]);

  const handleEditClick = (item) => {
    setEditingItem(item);
    setForm(item);
    setShowForm(true);
  };

  const handleAddClick = () => {
    setEditingItem(null);
    setForm({
      name: "",
      role: "Warden",
      phone: "",
      email: "",
      status: "Active",
      shift: "Day",
      building: selectedBuilding ? selectedBuilding.name : "",
    });
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingItem) {
        await updateStaff(editingItem.id, form);
        toast.success("Staff profile updated!");
      } else {
        await addStaff(form);
        toast.success("New staff member registered!");
      }
      setShowForm(false);
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to save staff record");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!itemToDelete) return;
    try {
      await deleteStaff(itemToDelete.id, itemToDelete.name);
      toast.success("Staff record deleted successfully!");
      setItemToDelete(null);
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete staff record");
    }
  };

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const filtered = staff
    .filter((s) => {
      const matchesSearch =
        s.name?.toLowerCase().includes(search.toLowerCase()) ||
        s.phone?.includes(search) ||
        s.role?.toLowerCase().includes(search.toLowerCase());
      const matchesRole = roleFilter ? s.role === roleFilter : true;
      return matchesSearch && matchesRole;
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

  const getStatusClass = (st) => {
    return st === "Active" ? "badge-success" : "badge-danger";
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="crud-page"
    >
      <div className="page-header flex justify-between items-center mb-6">
        <div>
          <h2>Staff Management</h2>
          <p className="text-slate-500">Manage wardens, cooks, security and utility staff.</p>
        </div>
        <button className="add-btn flex items-center gap-2" onClick={handleAddClick}>
          <Plus size={18} />
          <span>Add Staff</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="filter-bar flex flex-wrap gap-4 items-center mb-6 p-4 bg-white rounded-xl shadow-xs">
        <div className="search-input relative flex-1 min-w-[240px]">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, phone or role..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg outline-none focus:border-blue-500"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="filter-select px-3 py-2 border border-slate-200 rounded-lg outline-none"
        >
          <option value="">All Roles</option>
          <option value="Warden">Warden</option>
          <option value="Cook">Cook</option>
          <option value="Security">Security</option>
          <option value="Cleaning">Cleaning Staff</option>
        </select>
      </div>

      {/* Grid content */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="inline-block border-2 border-t-blue-500 border-slate-200 animate-spin rounded-full w-8 h-8 mb-2" />
          <p className="text-slate-500">Loading staff records...</p>
        </div>
      ) : paginatedItems.length === 0 ? (
        <div className="empty-state-card text-center py-16 bg-white rounded-2xl shadow-xs border border-slate-100">
          <AlertCircle size={48} className="mx-auto mb-4 text-slate-400" />
          <h3 className="text-lg font-bold text-slate-700">No Staff Logged</h3>
          <p className="text-slate-500 mt-2">No registered staff records match your selection.</p>
        </div>
      ) : (
        <div className="table-responsive bg-white rounded-xl shadow-xs border border-slate-100 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs font-semibold uppercase border-b border-slate-100">
                <th className="p-4">Staff Member</th>
                <th className="p-4">Role</th>
                <th className="p-4">Contact</th>
                <th className="p-4">Shift</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedItems.map((s) => (
                <tr key={s.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center font-bold">
                        {s.name?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm">{s.name}</h4>
                        <span className="text-xs text-slate-400">{s.building}</span>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <span className="text-slate-700 font-semibold text-sm">{s.role}</span>
                  </td>
                  <td className="p-4">
                    <div className="text-slate-700 font-medium text-sm flex items-center gap-1">
                      <Phone size={12} className="text-slate-400" /> {s.phone}
                    </div>
                    <div className="text-slate-400 text-xs mt-0.5 flex items-center gap-1">
                      <Mail size={12} className="text-slate-400" /> {s.email}
                    </div>
                  </td>
                  <td className="p-4">
                    <span className="text-slate-600 font-medium text-sm">{s.shift} shift</span>
                  </td>
                  <td className="p-4">
                    <span className={`badge ${getStatusClass(s.status)}`}>{s.status}</span>
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => handleEditClick(s)}
                        className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition border-none bg-transparent cursor-pointer"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => setItemToDelete(s)}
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

      {/* Form Modal */}
      {showForm && (
        <div className="modal-overlay">
          <div className="modal">
            <h2>{editingItem ? "Edit Staff Record" : "Register Staff Member"}</h2>
            <form onSubmit={handleSave}>
              <div className="form-group mb-4">
                <input
                  name="name"
                  placeholder="Staff Member Name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-slate-300 px-4 py-3.5 outline-none focus:border-blue-500"
                />
              </div>

              <div className="form-group mb-4 flex gap-4">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Operational Role</label>
                  <select
                    name="role"
                    value={form.role}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3.5 outline-none focus:border-blue-500"
                  >
                    <option value="Warden">Warden</option>
                    <option value="Cook">Cook</option>
                    <option value="Security">Security Guard</option>
                    <option value="Cleaning">Cleaning Crew</option>
                  </select>
                </div>

                <div className="flex-1">
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Duty Shift</label>
                  <select
                    name="shift"
                    value={form.shift}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3.5 outline-none focus:border-blue-500"
                  >
                    <option value="Day">Day Shift</option>
                    <option value="Night">Night Shift</option>
                    <option value="FullTime">Full Time</option>
                  </select>
                </div>
              </div>

              <div className="form-group mb-4">
                <input
                  name="phone"
                  placeholder="Phone Contact"
                  value={form.phone}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-slate-300 px-4 py-3.5 outline-none focus:border-blue-500"
                />
              </div>

              <div className="form-group mb-4">
                <input
                  type="email"
                  name="email"
                  placeholder="Email Address"
                  value={form.email}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-slate-300 px-4 py-3.5 outline-none focus:border-blue-500"
                />
              </div>

              <div className="form-group mb-4 flex gap-4">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Building</label>
                  <input
                    name="building"
                    value={form.building}
                    readOnly
                    className="w-full rounded-xl border border-slate-300 px-4 py-3.5 bg-slate-50 text-slate-500 outline-none"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Status</label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3.5 outline-none focus:border-blue-500"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="buttons">
                <button type="button" onClick={() => setShowForm(false)} className="cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="cursor-pointer">
                  {editingItem ? "Update Profile" : "Register Staff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {itemToDelete && (
        <div className="confirm-overlay z-50">
          <div className="confirm-modal max-w-sm w-full p-6 bg-white rounded-2xl shadow-xl border border-slate-100 text-center">
            <h3 className="text-lg font-bold text-slate-800">Confirm Deletion</h3>
            <p className="text-slate-500 mt-2 mb-6">
              Are you sure you want to delete staff profile for {itemToDelete.name}?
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

export default Staff;
