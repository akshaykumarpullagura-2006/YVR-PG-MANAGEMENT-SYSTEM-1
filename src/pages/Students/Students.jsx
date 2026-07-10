import React, { useEffect, useState } from "react";
import { useBuilding } from "../../context/BuildingContext";
import { getStudents, addStudent, updateStudent, deleteStudent, checkoutStudent } from "../../services/studentService";
import StudentForm from "../../components/StudentForm";
import { motion } from "framer-motion";
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  AlertCircle, 
  ArrowUpDown, 
  Eye, 
  MessageSquare, 
  Phone, 
  Mail, 
  Download, 
  Clock, 
  LogOut,
  History 
} from "lucide-react";
import { toast } from "sonner";
import { sendWhatsAppMessage, generateWelcomeMessage, generateRenewalReminder, generateCheckoutMessage } from "../../utils/communication";
import "../Complaints/Complaints.css";

function Students() {
  const { selectedBuilding } = useBuilding();

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roomFilter, setRoomFilter] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [sortOrder, setSortOrder] = useState("asc");

  // Tab State: "active" | "ex"
  const [activeSubTab, setActiveSubTab] = useState("active");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Form Modals
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [itemToCheckout, setItemToCheckout] = useState(null);
  const [selectedStudentProfile, setSelectedStudentProfile] = useState(null);

  const loadData = async () => {
    if (!selectedBuilding) return;
    setLoading(true);
    try {
      const data = await getStudents();
      const filtered = data.filter((item) => item.building === selectedBuilding.name);
      setStudents(filtered);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load residents");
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
        await updateStudent(editingItem.id, {
          ...formData,
          rent: Number(formData.rent),
        }, editingItem);
        toast.success("Resident details updated!");
      } else {
        await addStudent({
          ...formData,
          rent: Number(formData.rent),
        });
        toast.success("Resident registered successfully!", {
          action: {
            label: "Send Welcome Message",
            onClick: () => {
              const msg = generateWelcomeMessage(
                formData.name,
                selectedBuilding.name,
                formData.room
              );
              sendWhatsAppMessage(formData.phone, msg);
            }
          }
        });
      }
      setShowForm(false);
      setEditingItem(null);
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to save resident record");
    }
  };

  const handleCheckoutConfirm = async () => {
    if (!itemToCheckout) return;
    try {
      await checkoutStudent(itemToCheckout.id, itemToCheckout);
      toast.success(`${itemToCheckout.name} checked out successfully! Bed released.`, {
        action: {
          label: "Send WhatsApp Checkout",
          onClick: () => {
            const msg = generateCheckoutMessage(itemToCheckout.name, itemToCheckout.building || selectedBuilding?.name || "");
            sendWhatsAppMessage(itemToCheckout.phone, msg);
          }
        }
      });
      setItemToCheckout(null);
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error("Checkout failed");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!itemToDelete) return;
    try {
      await deleteStudent(itemToDelete.id);
      toast.success("Resident record deleted!");
      setItemToDelete(null);
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete resident record");
    }
  };

  // Filter based on selected subtab status
  const studentsFilteredByTab = students.filter((s) => {
    const isLeft = s.status === "Left";
    return activeSubTab === "ex" ? isLeft : !isLeft;
  });

  // Filter and Sort Logic
  const filtered = studentsFilteredByTab
    .filter((student) => {
      const matchesSearch =
        student.name?.toLowerCase().includes(search.toLowerCase()) ||
        student.phone?.toLowerCase().includes(search.toLowerCase()) ||
        student.email?.toLowerCase().includes(search.toLowerCase());
      const matchesRoom = roomFilter ? student.room === roomFilter : true;
      return matchesSearch && matchesRoom;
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
      setSortOrder("asc");
    }
  };

  const getStatusClass = (st) => {
    const cleanSt = st?.trim().toLowerCase() || "";
    if (cleanSt.includes("active") && !cleanSt.includes("not")) {
      return "badge-success";
    }
    return "badge-danger";
  };

  // Unique rooms list for filter
  const roomsList = [...new Set(studentsFilteredByTab.map((s) => s.room).filter(Boolean))].sort();

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="crud-page"
    >
      <div className="page-header flex justify-between items-center mb-6">
        <div>
          <h2>Residents Directory</h2>
          <p className="text-slate-500">Admit and manage Paying Guests in this building.</p>
        </div>
        <button
          className="add-btn flex items-center gap-2"
          onClick={() => {
            setEditingItem(null);
            setShowForm(true);
          }}
        >
          <Plus size={18} />
          <span>Add Resident</span>
        </button>
      </div>

      {/* Sub tabs configuration */}
      <div className="flex border-b border-slate-100 dark:border-slate-700 mb-6 gap-6">
        <button
          onClick={() => { setActiveSubTab("active"); setCurrentPage(1); }}
          className={`pb-3 font-bold text-sm bg-transparent border-none cursor-pointer transition ${
            activeSubTab === "active" 
              ? "text-blue-600 border-b-2 border-blue-600" 
              : "text-slate-400 hover:text-slate-600"
          }`}
        >
          Active Residents ({students.filter(s => s.status === "Active").length})
        </button>
        <button
          onClick={() => { setActiveSubTab("ex"); setCurrentPage(1); }}
          className={`pb-3 font-bold text-sm bg-transparent border-none cursor-pointer transition ${
            activeSubTab === "ex" 
              ? "text-blue-600 border-b-2 border-blue-600" 
              : "text-slate-400 hover:text-slate-600"
          }`}
        >
          Ex-Student History ({students.filter(s => s.status === "Left").length})
        </button>
      </div>

      {/* Filters and Search bar */}
      <div className="filter-bar flex flex-wrap gap-4 items-center mb-6 p-4 bg-white rounded-xl shadow-xs">
        <div className="search-input relative flex-1 min-w-[240px]">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, phone, email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg outline-none focus:border-blue-500"
          />
        </div>

        <select
          value={roomFilter}
          onChange={(e) => {
            setRoomFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="filter-select px-3 py-2 border border-slate-200 rounded-lg outline-none"
        >
          <option value="">All Rooms</option>
          {roomsList.map((r) => (
            <option key={r} value={r}>
              Room {r}
            </option>
          ))}
        </select>
      </div>

      {/* List content */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="inline-block border-2 border-t-blue-500 border-slate-200 animate-spin rounded-full w-8 h-8 mb-2" />
          <p className="text-slate-500">Loading resident profiles...</p>
        </div>
      ) : paginatedItems.length === 0 ? (
        <div className="empty-state-card text-center py-16 bg-white rounded-2xl shadow-xs border border-slate-100">
          <AlertCircle size={48} className="mx-auto mb-4 text-slate-400" />
          <h3 className="text-lg font-bold text-slate-700">No Residents Found</h3>
          <p className="text-slate-500 mt-2">No student records match your filters.</p>
        </div>
      ) : (
        <div className="table-responsive bg-white rounded-xl shadow-xs border border-slate-100 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs font-semibold uppercase border-b border-slate-100">
                <th className="p-4 cursor-pointer hover:bg-slate-100" onClick={() => toggleSort("name")}>
                  <div className="flex items-center gap-1.5">
                    Name <ArrowUpDown size={14} />
                  </div>
                </th>
                <th className="p-4">Contact Info</th>
                <th className="p-4">Room & Bed</th>
                <th className="p-4 cursor-pointer hover:bg-slate-100" onClick={() => toggleSort("rent")}>
                  <div className="flex items-center gap-1.5">
                    Rent Bill <ArrowUpDown size={14} />
                  </div>
                </th>
                <th className="p-4">{activeSubTab === "ex" ? "Stay Timeline" : "Joining Date"}</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedItems.map((student) => (
                <tr key={student.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition">
                  <td className="p-4 font-medium text-slate-900">{student.name}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-700 font-medium text-sm">{student.phone}</span>
                      {student.phone && (
                        <button
                          onClick={() => {
                            const msg = student.status === "Left"
                              ? generateCheckoutMessage(student.name, student.building || selectedBuilding?.name || "")
                              : generateWelcomeMessage(student.name, student.building || selectedBuilding?.name || "", student.room);
                            sendWhatsAppMessage(student.phone, msg);
                          }}
                          className="p-1 text-emerald-600 hover:bg-emerald-50 rounded transition border-none bg-transparent cursor-pointer"
                          title={student.status === "Left" ? "Send Checkout WhatsApp" : "Send Welcome (Check-in) WhatsApp"}
                        >
                          <MessageSquare size={14} />
                        </button>
                      )}
                    </div>
                    <div className="text-slate-400 text-xs mt-0.5">{student.email}</div>
                  </td>
                  <td className="p-4 text-slate-700">
                    {activeSubTab === "ex" ? (
                      <span className="text-slate-400 text-xs font-semibold">Ex-Resident</span>
                    ) : (
                      <div className="font-semibold">Room {student.room} • Bed {student.bedNumber || "N/A"}</div>
                    )}
                  </td>
                  <td className="p-4 text-slate-900 font-semibold">₹{Number(student.rent || 0).toLocaleString()}</td>
                  <td className="p-4 text-slate-500 text-xs font-semibold">
                    {activeSubTab === "ex" ? (
                      <div>
                        <div>In: {student.joiningDate}</div>
                        <div className="text-rose-600 mt-1">Out: {student.checkoutDate || "N/A"}</div>
                      </div>
                    ) : (
                      student.joiningDate
                    )}
                  </td>
                  <td className="p-4">
                    <span className={`badge ${getStatusClass(student.status)}`}>
                      {student.status?.trim()}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setSelectedStudentProfile(student)}
                        className="p-2 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition border-none bg-transparent cursor-pointer"
                        aria-label="View profile"
                        title="View Profile & Communication"
                      >
                        <Eye size={16} />
                      </button>
                      
                      {activeSubTab === "active" && (
                        <>
                          <button
                            onClick={() => {
                              setEditingItem(student);
                              setShowForm(true);
                            }}
                            className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition border-none bg-transparent cursor-pointer"
                            aria-label="Edit student"
                          >
                            <Edit2 size={16} />
                          </button>

                          <button
                            onClick={() => setItemToCheckout(student)}
                            title="Check Out Student"
                            className="p-2 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition border-none bg-transparent cursor-pointer"
                          >
                            <LogOut size={16} />
                          </button>
                        </>
                      )}

                      <button
                        onClick={() => setItemToDelete(student)}
                        className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition border-none bg-transparent cursor-pointer"
                        aria-label="Delete student"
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
        <StudentForm
          onSave={handleSave}
          onClose={() => {
            setShowForm(false);
            setEditingItem(null);
          }}
          initialData={editingItem}
        />
      )}

      {/* Checkout Alert Dialog */}
      {itemToCheckout && (
        <div className="confirm-overlay z-50">
          <div className="confirm-modal max-w-sm w-full p-6 bg-white rounded-2xl shadow-xl border border-slate-100 text-center">
            <h3 className="text-lg font-bold text-slate-800">Confirm Checkout</h3>
            <p className="text-slate-500 mt-2 mb-6">
              Are you sure you want to checkout **{itemToCheckout.name}**? This will release Bed {itemToCheckout.bedNumber} and move them to Ex-Student History.
            </p>
            <div className="flex gap-4">
              <button
                className="flex-1 px-4 py-2.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl font-semibold border-none cursor-pointer"
                onClick={() => setItemToCheckout(null)}
              >
                Cancel
              </button>
              <button
                className="flex-1 px-4 py-2.5 bg-amber-600 text-white hover:bg-amber-700 rounded-xl font-semibold border-none cursor-pointer"
                onClick={handleCheckoutConfirm}
              >
                Checkout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom delete alert dialog */}
      {itemToDelete && (
        <div className="confirm-overlay z-50">
          <div className="confirm-modal max-w-sm w-full p-6 bg-white rounded-2xl shadow-xl border border-slate-100 text-center">
            <h3 className="text-lg font-bold text-slate-800">Confirm Deletion</h3>
            <p className="text-slate-500 mt-2 mb-6">
              Are you sure you want to delete this student's profile? This will remove all their active logs from the system.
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

      {/* Student Profile Modal */}
      {selectedStudentProfile && (
        <div className="confirm-overlay z-50">
          <div className="confirm-modal max-w-md w-full p-6 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 text-left">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200">Resident Profile</h3>
              <button 
                onClick={() => setSelectedStudentProfile(null)}
                className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg text-slate-400 border-none bg-transparent cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Profile Card details */}
            <div className="flex items-center gap-4 mb-6 pb-6 border-b border-slate-100 dark:border-slate-700">
              <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center font-bold text-2xl uppercase">
                {selectedStudentProfile.name?.slice(0, 2)}
              </div>
              <div>
                <h4 className="text-lg font-bold text-slate-800 dark:text-slate-100">{selectedStudentProfile.name}</h4>
                <span className={`badge ${getStatusClass(selectedStudentProfile.status)} mt-1`}>
                  {selectedStudentProfile.status}
                </span>
              </div>
            </div>

            {/* Info Grid */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <span className="text-xs text-slate-400 block font-semibold">Room & Bed</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {selectedStudentProfile.status === "Left" ? "Ex-Resident" : `Room ${selectedStudentProfile.room} • Bed ${selectedStudentProfile.bedNumber || "N/A"}`}
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-400 block font-semibold">Rent Bill</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">₹{Number(selectedStudentProfile.rent || 0).toLocaleString()}</span>
              </div>
              <div>
                <span className="text-xs text-slate-400 block font-semibold">Email Address</span>
                <span className="font-bold text-slate-800 dark:text-slate-200 text-sm truncate block">{selectedStudentProfile.email || "N/A"}</span>
              </div>
              <div>
                <span className="text-xs text-slate-400 block font-semibold">Joining Date</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{selectedStudentProfile.joiningDate || "N/A"}</span>
              </div>
              {selectedStudentProfile.docName && (
                <div className="col-span-2 mt-2 p-3 bg-slate-50 dark:bg-slate-700/50 rounded-xl flex justify-between items-center">
                  <div>
                    <span className="text-xs text-slate-400 block font-semibold">KYC Document ({selectedStudentProfile.docType})</span>
                    <span className="text-xs text-slate-700 dark:text-slate-300 font-semibold">{selectedStudentProfile.docName}</span>
                  </div>
                  <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded font-extrabold">VERIFIED</span>
                </div>
              )}
            </div>

            {/* Communication Section */}
            <div className="border-t border-slate-100 dark:border-slate-700 pt-6">
              <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-4">Communication Center</h4>
              
              <div className="grid grid-cols-2 gap-3 mb-3">
                <a 
                  href={`tel:${selectedStudentProfile.phone}`}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-50 hover:bg-slate-100 dark:bg-slate-700/50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-semibold border border-slate-200/60 dark:border-slate-600/50 text-sm transition text-decoration-none cursor-pointer"
                >
                  <Phone size={16} className="text-blue-500" />
                  <span>Call Student</span>
                </a>

                <button 
                  onClick={() => {
                    const msg = `Hello ${selectedStudentProfile.name}, this is YVR PG Management reaching out.`;
                    sendWhatsAppMessage(selectedStudentProfile.phone, msg);
                  }}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/20 dark:hover:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 rounded-xl font-semibold border border-emerald-200/50 dark:border-emerald-900/40 text-sm transition cursor-pointer"
                >
                  <MessageSquare size={16} className="text-emerald-500" />
                  <span>WhatsApp</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <a 
                  href={`mailto:${selectedStudentProfile.email || ""}`}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-50 hover:bg-slate-100 dark:bg-slate-700/50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-semibold border border-slate-200/60 dark:border-slate-600/50 text-sm transition text-decoration-none cursor-pointer"
                >
                  <Mail size={16} className="text-slate-500" />
                  <span>Email</span>
                </a>

                <button 
                  onClick={() => {
                    const content = `========================================\n       YVR PG RENT RECEIPT\n========================================\n\nResident Name: ${selectedStudentProfile.name}\nBuilding:      ${selectedStudentProfile.building}\nRoom Number:   Room ${selectedStudentProfile.room}\nRent Paid:     ₹${Number(selectedStudentProfile.rent || 0).toLocaleString()}\nStatus:        PAID\n\nThank you for choosing YVR PG!\n========================================`;
                    const blob = new Blob([content], { type: "text/plain" });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = `Receipt_${selectedStudentProfile.name.replace(/\s+/g, "_")}.txt`;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    toast.success("Receipt downloaded successfully!");
                  }}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-50 hover:bg-slate-100 dark:bg-slate-700/50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-semibold border border-slate-200/60 dark:border-slate-600/50 text-sm transition cursor-pointer"
                >
                  <Download size={16} className="text-indigo-500" />
                  <span>Receipt</span>
                </button>
              </div>

              {selectedStudentProfile.status === "Left" ? (
                <button
                  onClick={() => {
                    const msg = generateCheckoutMessage(selectedStudentProfile.name, selectedStudentProfile.building || selectedBuilding?.name || "");
                    sendWhatsAppMessage(selectedStudentProfile.phone, msg);
                  }}
                  className="w-full mt-3 flex items-center justify-center gap-2 px-4 py-3 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-900/30 text-rose-700 dark:text-rose-400 rounded-xl font-semibold border border-rose-200/50 dark:border-rose-900/40 text-sm transition cursor-pointer"
                >
                  <LogOut size={16} className="text-rose-500" />
                  <span>Send Checkout WhatsApp</span>
                </button>
              ) : (
                <div className="flex flex-col gap-2 mt-3">
                  <button
                    onClick={() => {
                      const msg = generateWelcomeMessage(selectedStudentProfile.name, selectedStudentProfile.building || selectedBuilding?.name || "", selectedStudentProfile.room);
                      sendWhatsAppMessage(selectedStudentProfile.phone, msg);
                    }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/20 dark:hover:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 rounded-xl font-semibold border border-emerald-200/50 dark:border-emerald-900/40 text-sm transition cursor-pointer"
                  >
                    <MessageSquare size={16} className="text-emerald-500" />
                    <span>Send Welcome (Check-in) WhatsApp</span>
                  </button>
                  <button
                    onClick={() => {
                      const msg = generateRenewalReminder(selectedStudentProfile.name);
                      sendWhatsAppMessage(selectedStudentProfile.phone, msg);
                    }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/20 dark:hover:bg-amber-900/30 text-amber-700 dark:text-amber-400 rounded-xl font-semibold border border-amber-200/50 dark:border-amber-900/40 text-sm transition cursor-pointer"
                  >
                    <Clock size={16} className="text-amber-500" />
                    <span>Renewal Reminder (7 Days)</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}

export default Students;
