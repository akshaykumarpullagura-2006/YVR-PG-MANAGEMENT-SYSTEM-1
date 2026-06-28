import React, { useEffect, useState } from "react";
import { useBuilding } from "../../context/BuildingContext";
import { getComplaints, addComplaint, updateComplaint, deleteComplaint } from "../../services/complaintService";
import ComplaintForm from "../../components/ComplaintForm";
import { Plus, Search, Edit2, Trash2, AlertCircle, ArrowUpDown, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { getStudents } from "../../services/studentService";
import { sendWhatsAppMessage, generateComplaintMessage } from "../../utils/communication";
import "./Complaints.css";
import { motion } from "framer-motion";

function Complaints() {
  const { selectedBuilding } = useBuilding();
  
  const [complaints, setComplaints] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");
  const [sortBy, setSortBy] = useState("date"); // date, title, studentName
  const [sortOrder, setSortOrder] = useState("desc"); // asc, desc
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  
  // Modals and Forms
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemToDelete, setItemToDelete] = useState(null);

  const loadData = async () => {
    if (!selectedBuilding) return;
    setLoading(true);
    try {
      const [complaintsData, studentsData] = await Promise.all([
        getComplaints(),
        getStudents()
      ]);
      setStudents(studentsData);
      // Filter by building
      const filtered = complaintsData.filter(c => c.building === selectedBuilding.name);
      setComplaints(filtered);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load complaints");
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
        await updateComplaint(editingItem.id, {
          ...formData,
          building: selectedBuilding.name
        });
        
        if (formData.status === "Resolved") {
          const stud = students.find(s => s.name === formData.studentName);
          const phone = stud ? stud.phone : "";
          if (phone) {
            toast.success("Complaint updated successfully!", {
              action: {
                label: "Send WhatsApp Update",
                onClick: () => {
                  const msg = generateComplaintMessage(formData.studentName, formData.title);
                  sendWhatsAppMessage(phone, msg);
                }
              }
            });
          } else {
            toast.success("Complaint updated successfully!");
          }
        } else {
          toast.success("Complaint updated successfully!");
        }
      } else {
        await addComplaint({
          ...formData,
          building: selectedBuilding.name
        });
        toast.success("Complaint logged successfully!");
      }
      setShowForm(false);
      setEditingItem(null);
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to save complaint");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!itemToDelete) return;
    try {
      await deleteComplaint(itemToDelete.id);
      toast.success("Complaint deleted successfully!");
      setItemToDelete(null);
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete complaint");
    }
  };

  // Filter and Sort Logic
  const filtered = complaints
    .filter(c => {
      const matchesSearch = 
        c.title?.toLowerCase().includes(search.toLowerCase()) ||
        c.studentName?.toLowerCase().includes(search.toLowerCase()) ||
        c.roomNumber?.toLowerCase().includes(search.toLowerCase());
      
      const matchesStatus = statusFilter ? c.status === statusFilter : true;
      const matchesSeverity = severityFilter ? c.severity === severityFilter : true;
      
      return matchesSearch && matchesStatus && matchesSeverity;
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

  const getSeverityClass = (sev) => {
    switch (sev) {
      case "High": return "badge-danger";
      case "Medium": return "badge-warning";
      case "Low": return "badge-success";
      default: return "badge-info";
    }
  };

  const getStatusClass = (st) => {
    switch (st) {
      case "Resolved": return "badge-success";
      case "In Progress": return "badge-warning";
      case "Open": return "badge-danger";
      default: return "badge-info";
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="crud-page"
    >
      <div className="page-header flex justify-between items-center mb-6">
        <div>
          <h2>Complaints Management</h2>
          <p className="text-slate-500">Track and resolve PG student grievances.</p>
        </div>
        <button
          className="add-btn flex items-center gap-2"
          onClick={() => {
            setEditingItem(null);
            setShowForm(true);
          }}
        >
          <Plus size={18} />
          <span>Log Complaint</span>
        </button>
      </div>

      {/* Filters and Search Bar */}
      <div className="filter-bar flex flex-wrap gap-4 items-center mb-6 p-4 bg-white rounded-xl shadow-xs">
        <div className="search-input relative flex-1 min-w-[240px]">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by title, resident, room..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg outline-none focus:border-blue-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="filter-select px-3 py-2 border border-slate-200 rounded-lg outline-none"
        >
          <option value="">All Statuses</option>
          <option value="Open">Open</option>
          <option value="In Progress">In Progress</option>
          <option value="Resolved">Resolved</option>
        </select>

        <select
          value={severityFilter}
          onChange={(e) => {
            setSeverityFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="filter-select px-3 py-2 border border-slate-200 rounded-lg outline-none"
        >
          <option value="">All Severities</option>
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
        </select>
      </div>

      {/* Main Grid/Table content */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="inline-block border-2 border-t-blue-500 border-slate-200 animate-spin rounded-full w-8 h-8 mb-2" />
          <p className="text-slate-500">Loading complaints...</p>
        </div>
      ) : paginatedItems.length === 0 ? (
        <div className="empty-state-card text-center py-16 bg-white rounded-2xl shadow-xs border border-slate-100">
          <AlertCircle size={48} className="mx-auto mb-4 text-slate-400" />
          <h3 className="text-lg font-bold text-slate-700">No Complaints Found</h3>
          <p className="text-slate-500 mt-2">No active complaints match your filter criteria.</p>
        </div>
      ) : (
        <div className="table-responsive bg-white rounded-xl shadow-xs border border-slate-100 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs font-semibold uppercase border-b border-slate-100">
                <th className="p-4 cursor-pointer hover:bg-slate-100" onClick={() => toggleSort("title")}>
                  <div className="flex items-center gap-1.5">
                    Complaint Title <ArrowUpDown size={14} />
                  </div>
                </th>
                <th className="p-4 cursor-pointer hover:bg-slate-100" onClick={() => toggleSort("studentName")}>
                  <div className="flex items-center gap-1.5">
                    Resident Name <ArrowUpDown size={14} />
                  </div>
                </th>
                <th className="p-4">Room</th>
                <th className="p-4">Severity</th>
                <th className="p-4">Status</th>
                <th className="p-4 cursor-pointer hover:bg-slate-100" onClick={() => toggleSort("date")}>
                  <div className="flex items-center gap-1.5">
                    Date <ArrowUpDown size={14} />
                  </div>
                </th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedItems.map((c) => (
                <tr key={c.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition">
                  <td className="p-4 font-medium text-slate-900">{c.title}</td>
                  <td className="p-4 text-slate-700">{c.studentName}</td>
                  <td className="p-4 text-slate-700">{c.roomNumber}</td>
                  <td className="p-4">
                    <span className={`badge ${getSeverityClass(c.severity)}`}>
                      {c.severity}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className={`badge ${getStatusClass(c.status)}`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="p-4 text-slate-500">{c.date}</td>
                  <td className="p-4 text-right">
                    <div className="flex justify-end gap-2">
                      {c.status === "Resolved" && (() => {
                        const stud = students.find(s => s.name === c.studentName);
                        const phone = stud ? stud.phone : "";
                        return phone ? (
                          <button
                            onClick={() => {
                              const msg = generateComplaintMessage(c.studentName, c.title);
                              sendWhatsAppMessage(phone, msg);
                            }}
                            className="p-2 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition border-none bg-transparent cursor-pointer"
                            title="Resend WhatsApp Resolution"
                            aria-label="Send WhatsApp Update"
                          >
                            <MessageSquare size={16} />
                          </button>
                        ) : null;
                      })()}
                      <button
                        onClick={() => {
                          setEditingItem(c);
                          setShowForm(true);
                        }}
                        className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition border-none bg-transparent cursor-pointer"
                        aria-label="Edit complaint"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => setItemToDelete(c)}
                        className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition border-none bg-transparent cursor-pointer"
                        aria-label="Delete complaint"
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
        <ComplaintForm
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
              Are you sure you want to delete this complaint record? This action cannot be undone.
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

export default Complaints;
