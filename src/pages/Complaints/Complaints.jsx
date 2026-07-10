import React, { useEffect, useState } from "react";
import { useBuilding } from "../../context/BuildingContext";
import { getComplaints, updateComplaint, deleteComplaint } from "../../services/complaintService";
import { getMessComplaintsByBuilding, updateMessComplaint } from "../../services/messComplaintService";
import { generateComplaintAIInsights } from "../../services/geminiService";
import { sendWhatsAppMessage } from "../../utils/communication";
import { 
  Plus, Search, Edit2, Trash2, AlertCircle, ArrowUpDown, MessageSquare, 
  QrCode, Copy, Download, ExternalLink, X, CheckCircle, ListFilter, 
  User, CheckCircle2, RefreshCw, Sparkles, ClipboardList, Clock, Info, ShieldAlert 
} from "lucide-react";
import { toast } from "sonner";
import { getStudents } from "../../services/studentService";
import "./Complaints.css";
import { motion, AnimatePresence } from "framer-motion";

function Complaints() {
  const { selectedBuilding } = useBuilding();

  // Tabs: "grievances" (PG room) | "mess" (QR complaints) | "ai" (insights)
  const [activeTab, setActiveTab] = useState("grievances");
  
  // General Data States
  const [roomComplaints, setRoomComplaints] = useState([]);
  const [messComplaints, setMessComplaints] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters & Search (Shared and tab-specific)
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState(""); // mess only
  const [sortBy, setSortBy] = useState("date"); // date, title, studentName
  const [sortOrder, setSortOrder] = useState("desc"); // asc, desc
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  
  // Modals & Action overlays
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [activeQRType, setActiveQRType] = useState("review"); // review or complaint
  const [editingMessComplaint, setEditingMessComplaint] = useState(null);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [statusForm, setStatusForm] = useState({
    status: "",
    note: "",
    assignedTo: "",
    internalNotes: ""
  });
  
  // AI Insights State
  const [aiInsights, setAiInsights] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [insightsDate, setInsightsDate] = useState(new Date().toISOString().split("T")[0]);

  const loadData = async () => {
    if (!selectedBuilding) return;
    setLoading(true);
    try {
      const [roomData, messData, studentsData] = await Promise.all([
        getComplaints(),
        getMessComplaintsByBuilding(selectedBuilding.name),
        getStudents()
      ]);
      setStudents(studentsData);
      
      // Filter PG room complaints by building
      const filteredRoom = roomData.filter(c => c.building === selectedBuilding.name);
      setRoomComplaints(filteredRoom);
      setMessComplaints(messData);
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

  // Load AI Insights
  const loadAIInsights = async () => {
    if (messComplaints.length === 0) {
      setAiInsights(null);
      return;
    }
    setAiLoading(true);
    try {
      const todayComplaints = messComplaints.filter(c => c.date === insightsDate);
      const res = await generateComplaintAIInsights(todayComplaints);
      setAiInsights(res);
      toast.success("Daily AI Insights generated!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to analyze daily complaints");
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "ai" && messComplaints.length > 0) {
      loadAIInsights();
    }
  }, [activeTab, insightsDate, messComplaints.length]);

  // Resolving direct room complaint
  const handleResolveRoom = async (complaint) => {
    try {
      const updated = {
        ...complaint,
        status: "Resolved"
      };
      await updateComplaint(complaint.id, updated);
      toast.success("Room Complaint resolved!");
      
      const stud = students.find(s => s.name === complaint.studentName);
      const phone = stud ? stud.phone : "";
      if (phone) {
        // WhatsApp notification redirect
        const msg = `Hello ${complaint.studentName},\n\nYour complaint has been resolved successfully.\n\nComplaint:\n${complaint.title}\n\nThank you.\n\nYVR PG`;
        sendWhatsAppMessage(phone, msg);
      }
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to resolve complaint");
    }
  };

  // Editing Mess Complaint
  const openStatusUpdateModal = (complaint) => {
    setEditingMessComplaint(complaint);
    setStatusForm({
      status: complaint.status || "Submitted",
      note: "",
      assignedTo: complaint.assignedTo || "Unassigned",
      internalNotes: complaint.internalNotes || ""
    });
    setShowStatusModal(true);
  };

  const handleSaveMessStatus = async (e) => {
    e.preventDefault();
    if (!editingMessComplaint) return;

    try {
      const updates = {
        status: statusForm.status,
        assignedTo: statusForm.assignedTo,
        internalNotes: statusForm.internalNotes,
        statusChangeNote: statusForm.note.trim() || `Status updated to ${statusForm.status}.`
      };

      await updateMessComplaint(editingMessComplaint.id, updates);
      setShowStatusModal(false);
      setEditingMessComplaint(null);
      toast.success("Complaint updated successfully!");

      // If status is changed to Resolved, send WhatsApp notification
      if (statusForm.status === "Resolved" && editingMessComplaint.phone) {
        const id = editingMessComplaint.complaintId;
        const msg = `Hello,\n\nYour complaint (#${id}) has been resolved.\n\nThank you for helping us improve our mess services.`;
        sendWhatsAppMessage(editingMessComplaint.phone, msg);
      }

      await loadData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to update status");
    }
  };

  // Sorting and Filtering
  const getFilteredData = () => {
    const list = activeTab === "grievances" ? roomComplaints : messComplaints;
    
    return list
      .filter(c => {
        const matchesSearch = 
          c.title?.toLowerCase().includes(search.toLowerCase()) ||
          c.description?.toLowerCase().includes(search.toLowerCase()) ||
          (c.studentName && c.studentName.toLowerCase().includes(search.toLowerCase())) ||
          (c.complaintId && c.complaintId.toLowerCase().includes(search.toLowerCase())) ||
          (c.roomNumber && c.roomNumber.toLowerCase().includes(search.toLowerCase())) ||
          (c.phone && c.phone.includes(search));
        
        const matchesStatus = statusFilter ? c.status === statusFilter : true;
        const matchesSeverity = severityFilter ? (c.severity || "Medium") === severityFilter : true;
        const matchesCategory = categoryFilter && activeTab === "mess" ? c.category === categoryFilter : true;
        
        return matchesSearch && matchesStatus && matchesSeverity && matchesCategory;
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
  };

  const filteredItems = getFilteredData();
  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);
  const paginatedItems = filteredItems.slice(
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

  // KPI Calculations
  const getMessKPIs = () => {
    const total = messComplaints.length;
    const pending = messComplaints.filter(c => c.status === "Submitted" || c.status === "Under Review" || c.status === "In Progress").length;
    const progress = messComplaints.filter(c => c.status === "In Progress").length;
    const resolved = messComplaints.filter(c => c.status === "Resolved" || c.status === "Closed").length;
    const highPriority = messComplaints.filter(c => c.severity === "High" || c.category === "Water" || c.category === "Food" && c.status !== "Resolved").length;

    return { total, pending, progress, resolved, highPriority };
  };

  const messStats = getMessKPIs();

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
      case "Closed": return "badge-info";
      case "In Progress": return "badge-warning";
      case "Under Review": return "badge-warning";
      case "Submitted": return "badge-danger";
      case "Open": return "badge-danger";
      default: return "badge-info";
    }
  };

  // QR URL generators
  const getQRUrl = () => {
    const path = activeQRType === "review" ? "/public-review" : "/public-complaint";
    return `${window.location.origin}${path}?building=${encodeURIComponent(selectedBuilding.name)}`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="crud-page"
    >
      {/* Header */}
      <div className="page-header flex justify-between items-center mb-6">
        <div>
          <h2>Grievances & Complaints</h2>
          <p className="text-slate-500">Oversee and resolve building facility reports and QR mess complaints.</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => {
              setActiveQRType("review");
              setShowScannerModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded-xl font-semibold border-none cursor-pointer hover:bg-slate-700 transition"
            style={{
              background: "linear-gradient(135deg, #0f172a, #1e293b)",
              color: "#ffffff",
              padding: "11px 22px",
              borderRadius: "12px",
              fontWeight: "600",
              fontSize: "14px",
              boxShadow: "0 4px 14px rgba(15, 23, 42, 0.25)",
              border: "none",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <QrCode size={18} />
            <span>Share Portals (QR)</span>
          </button>
        </div>
      </div>

      {/* Main Tabs */}
      <div className="flex border-b border-slate-200 mb-6 gap-2">
        <button
          onClick={() => { setActiveTab("grievances"); setStatusFilter(""); setSearch(""); setCurrentPage(1); }}
          className={`px-5 py-3 text-sm font-semibold border-none bg-transparent cursor-pointer relative transition-all ${
            activeTab === "grievances" ? "text-blue-600 font-bold" : "text-slate-500 hover:text-slate-700"
          }`}
        >
          PG Room Grievances
          {activeTab === "grievances" && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />}
        </button>
        
        <button
          onClick={() => { setActiveTab("mess"); setStatusFilter(""); setSearch(""); setCurrentPage(1); }}
          className={`px-5 py-3 text-sm font-semibold border-none bg-transparent cursor-pointer relative transition-all ${
            activeTab === "mess" ? "text-blue-600 font-bold" : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Mess & QR Complaints
          {activeTab === "mess" && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />}
        </button>

        <button
          onClick={() => { setActiveTab("ai"); setSearch(""); }}
          className={`px-5 py-3 text-sm font-semibold border-none bg-transparent cursor-pointer relative transition-all ${
            activeTab === "ai" ? "text-blue-600 font-bold" : "text-slate-500 hover:text-slate-700"
          }`}
        >
          AI Grievance Insights
          {activeTab === "ai" && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />}
        </button>
      </div>

      {/* RENDER TAB CONTENTS */}
      <AnimatePresence mode="wait">
        {activeTab !== "ai" ? (
          <motion.div
            key="complaints-list"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col gap-6"
          >
            {/* KPI Cards (Mess statistics display if Mess tab, otherwise fallback) */}
            {activeTab === "mess" && (
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs text-center flex flex-col justify-center">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">Total Mess Complaints</span>
                  <span className="text-2xl font-extrabold text-slate-800">{messStats.total}</span>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs text-center flex flex-col justify-center">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">Pending Status</span>
                  <span className="text-2xl font-extrabold text-red-500">{messStats.pending}</span>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs text-center flex flex-col justify-center">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">In Progress</span>
                  <span className="text-2xl font-extrabold text-amber-500">{messStats.progress}</span>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs text-center flex flex-col justify-center">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">Resolved / Closed</span>
                  <span className="text-2xl font-extrabold text-emerald-600">{messStats.resolved}</span>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs text-center flex flex-col justify-center">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">Critical Issues</span>
                  <span className="text-2xl font-extrabold text-rose-600">{messStats.highPriority}</span>
                </div>
              </div>
            )}

            {/* Filters bar */}
            <div className="filter-bar flex flex-wrap gap-4 items-center p-4 bg-white rounded-xl shadow-xs border border-slate-100">
              <div className="search-input relative flex-1 min-w-[240px]">
                <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder={
                    activeTab === "grievances" 
                      ? "Search room complaints by title, resident, room..." 
                      : "Search mess complaints by ID, title, description, phone..."
                  }
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg outline-none focus:border-blue-500"
                />
              </div>

              {activeTab === "mess" && (
                <select
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="filter-select px-3 py-2.5 border border-slate-200 rounded-lg outline-none text-sm bg-white"
                >
                  <option value="">All Categories</option>
                  <option value="Food">Food</option>
                  <option value="Hygiene">Hygiene</option>
                  <option value="Water">Water</option>
                  <option value="Staff">Staff</option>
                  <option value="Electricity">Electricity</option>
                  <option value="Others">Others</option>
                </select>
              )}

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="filter-select px-3 py-2.5 border border-slate-200 rounded-lg outline-none text-sm bg-white"
              >
                <option value="">All Statuses</option>
                {activeTab === "grievances" ? (
                  <>
                    <option value="Open">Open</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                  </>
                ) : (
                  <>
                    <option value="Submitted">Submitted</option>
                    <option value="Under Review">Under Review</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Closed">Closed</option>
                  </>
                )}
              </select>

              <select
                value={severityFilter}
                onChange={(e) => {
                  setSeverityFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="filter-select px-3 py-2.5 border border-slate-200 rounded-lg outline-none text-sm bg-white"
              >
                <option value="">All Urgencies</option>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>

            {/* Main Table view */}
            {loading ? (
              <div className="py-20 text-center">
                <div className="inline-block border-2 border-t-blue-500 border-slate-200 animate-spin rounded-full w-8 h-8 mb-2" />
                <p className="text-slate-500">Loading complaints logs...</p>
              </div>
            ) : paginatedItems.length === 0 ? (
              <div className="empty-state-card text-center py-16 bg-white rounded-2xl shadow-xs border border-slate-100">
                <AlertCircle size={48} className="mx-auto mb-4 text-slate-400" />
                <h3 className="text-lg font-bold text-slate-700">No Complaints Found</h3>
                <p className="text-slate-500 mt-2">No active complaints match your filter criteria.</p>
              </div>
            ) : (
              <div className="table-responsive bg-white rounded-xl shadow-xs border border-slate-100 overflow-hidden">
                <table className="w-full text-left border-collapse font-Outfit">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 text-xs font-semibold uppercase border-b border-slate-100">
                      {activeTab === "grievances" ? (
                        // PG ROOM HEADERS
                        <>
                          <th className="p-4 cursor-pointer hover:bg-slate-100" onClick={() => toggleSort("title")}>
                            <div className="flex items-center gap-1.5">Grievance Title <ArrowUpDown size={14} /></div>
                          </th>
                          <th className="p-4 cursor-pointer hover:bg-slate-100" onClick={() => toggleSort("studentName")}>
                            <div className="flex items-center gap-1.5">Resident <ArrowUpDown size={14} /></div>
                          </th>
                          <th className="p-4">Room</th>
                          <th className="p-4">Urgency</th>
                          <th className="p-4">Status</th>
                          <th className="p-4 cursor-pointer hover:bg-slate-100" onClick={() => toggleSort("date")}>
                            <div className="flex items-center gap-1.5">Date <ArrowUpDown size={14} /></div>
                          </th>
                        </>
                      ) : (
                        // MESS HEADERS
                        <>
                          <th className="p-4">Ticket ID</th>
                          <th className="p-4">Category</th>
                          <th className="p-4">Title</th>
                          <th className="p-4">Contact Phone</th>
                          <th className="p-4">Assignee</th>
                          <th className="p-4">Status</th>
                          <th className="p-4 cursor-pointer hover:bg-slate-100" onClick={() => toggleSort("date")}>
                            <div className="flex items-center gap-1.5 font-bold">Date <ArrowUpDown size={14} /></div>
                          </th>
                        </>
                      )}
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedItems.map((c) => (
                      <tr key={c.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition text-sm">
                        {activeTab === "grievances" ? (
                          // PG ROOM ROW
                          <>
                            <td className="p-4 font-bold text-slate-900">{c.title}</td>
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
                                {c.status !== "Resolved" && (
                                  <button
                                    onClick={() => handleResolveRoom(c)}
                                    className="p-2 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition border-none bg-transparent cursor-pointer"
                                    title="Resolve and Send WhatsApp"
                                  >
                                    <CheckCircle size={16} />
                                  </button>
                                )}
                              </div>
                            </td>
                          </>
                        ) : (
                          // MESS ROW
                          <>
                            <td className="p-4 font-mono font-bold text-blue-600 bg-blue-50/20 px-2 py-0.5 rounded text-xs">{c.complaintId}</td>
                            <td className="p-4">
                              <span className="text-xs font-semibold px-2 py-1 bg-slate-100 text-slate-700 rounded-md">
                                {c.category}
                              </span>
                            </td>
                            <td className="p-4 font-bold text-slate-900 max-w-xs truncate" title={c.description}>{c.title}</td>
                            <td className="p-4 text-slate-600 font-semibold">{c.phone}</td>
                            <td className="p-4 text-slate-700">
                              <span className="flex items-center gap-1.5 text-xs text-slate-500">
                                <User size={13} /> {c.assignedTo || "Unassigned"}
                              </span>
                            </td>
                            <td className="p-4">
                              <span className={`badge ${getStatusClass(c.status)}`}>
                                {c.status}
                              </span>
                            </td>
                            <td className="p-4 text-slate-500">{c.date}</td>
                            <td className="p-4 text-right">
                              <div className="flex justify-end gap-1.5">
                                <button
                                  onClick={() => openStatusUpdateModal(c)}
                                  className="p-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition border-none bg-transparent cursor-pointer"
                                  title="Update Status / Notes / Staff"
                                >
                                  <Edit2 size={16} />
                                </button>
                                {c.imageUrl && (
                                  <a
                                    href={c.imageUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
                                    title="View Uploaded Attachment"
                                  >
                                    <ExternalLink size={16} />
                                  </a>
                                )}
                              </div>
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Pagination footer */}
                {totalPages > 1 && (
                  <div className="pagination flex items-center justify-between border-t border-slate-100 px-6 py-4 bg-slate-50/55">
                    <span className="text-xs text-slate-500">
                      Showing {(currentPage - 1) * itemsPerPage + 1} -{" "}
                      {Math.min(currentPage * itemsPerPage, filteredItems.length)} of{" "}
                      {filteredItems.length} entries
                    </span>
                    <div className="flex gap-2">
                      <button
                        disabled={currentPage === 1}
                        onClick={() => setCurrentPage(currentPage - 1)}
                        className="px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 text-xs font-semibold"
                      >
                        Previous
                      </button>
                      <button
                        disabled={currentPage === totalPages}
                        onClick={() => setCurrentPage(currentPage + 1)}
                        className="px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 text-xs font-semibold"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        ) : (
          // AI COMPLAINTS INSIGHTS TAB
          <motion.div
            key="ai-insights"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex flex-col gap-6"
          >
            {/* Header controls for date selection & run summary */}
            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex flex-wrap gap-4 items-center justify-between">
              <div className="flex items-center gap-3">
                <Calendar size={18} className="text-slate-400" />
                <span className="text-sm font-bold text-slate-700">Select Insights Date:</span>
                <input
                  type="date"
                  value={insightsDate}
                  onChange={(e) => setInsightsDate(e.target.value)}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg outline-none text-sm font-semibold bg-white text-slate-700"
                />
              </div>
              <button
                disabled={aiLoading}
                onClick={loadAIInsights}
                className="add-btn flex items-center gap-2"
                style={{ background: "linear-gradient(135deg, #db2777, #db2777)" }}
              >
                {aiLoading ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    <span>Analyzing Tickets...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    <span>Run AI Analysis</span>
                  </>
                )}
              </button>
            </div>

            {aiLoading ? (
              <div className="py-20 text-center bg-white rounded-2xl border border-slate-100 shadow-xs">
                <div className="inline-block border-2 border-t-pink-500 border-slate-200 animate-spin rounded-full w-8 h-8 mb-2" />
                <p className="text-slate-500">Generating AI Operational Analysis. Please wait...</p>
              </div>
            ) : aiInsights ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 font-Outfit">
                
                {/* Insights Panel Left */}
                <div className="flex flex-col gap-6">
                  {/* Top Issues Card */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs">
                    <h3 className="text-base font-extrabold text-slate-700 mb-3 flex items-center gap-2">
                      <ShieldAlert className="text-rose-500" size={18} />
                      Today's Top Issues
                    </h3>
                    <div className="p-4 bg-rose-50/50 border border-rose-100 rounded-xl font-bold text-rose-800 text-sm">
                      {aiInsights.topIssues}
                    </div>
                  </div>

                  {/* Root Cause Summary Card */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs">
                    <h3 className="text-base font-extrabold text-slate-700 mb-3 flex items-center gap-2">
                      <ClipboardList className="text-blue-500" size={18} />
                      Root Cause Summary
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed bg-slate-50/50 p-4 border border-slate-100 rounded-xl">
                      {aiInsights.rootCause}
                    </p>
                  </div>
                </div>

                {/* Insights Panel Right */}
                <div className="flex flex-col gap-6">
                  {/* Action Plan Card */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs">
                    <h3 className="text-base font-extrabold text-slate-700 mb-3 flex items-center gap-2">
                      <CheckCircle2 className="text-emerald-500" size={18} />
                      Suggested Actions
                    </h3>
                    <ul className="pl-4 list-decimal text-slate-600 text-sm leading-relaxed flex flex-col gap-2.5">
                      {aiInsights.suggestedActions.map((action, idx) => (
                        <li key={idx} className="font-semibold text-slate-700">{action}</li>
                      ))}
                    </ul>
                  </div>

                  {/* High Priority Ranking Card */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs">
                    <h3 className="text-base font-extrabold text-slate-700 mb-3 flex items-center gap-2">
                      <Clock className="text-amber-500" size={18} />
                      Priority Action List
                    </h3>
                    <pre className="text-xs font-mono bg-slate-900 text-amber-400 p-4 rounded-xl overflow-x-auto whitespace-pre-wrap leading-relaxed">
                      {aiInsights.priorityRanking}
                    </pre>
                  </div>
                </div>

              </div>
            ) : (
              <div className="text-center py-20 bg-white rounded-2xl border border-slate-100 shadow-xs">
                <Info size={40} className="mx-auto text-slate-300 mb-2" />
                <h3 className="text-base font-bold text-slate-600">No Insights Generated</h3>
                <p className="text-sm text-slate-400 mt-1">Select a date and click "Run AI Analysis" to summarize daily complaints.</p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* UPDATE STATUS MODAL (FOR MESS COMPLAINTS) */}
      {showStatusModal && editingMessComplaint && (
        <div className="confirm-overlay z-50">
          <div className="confirm-modal max-w-md w-full p-6 bg-white rounded-2xl shadow-xl border border-slate-100 font-Outfit">
            <div className="flex justify-between items-center pb-4 border-b border-slate-100 mb-4">
              <h3 className="text-lg font-bold text-slate-800">
                Update Ticket #{editingMessComplaint.complaintId}
              </h3>
              <button 
                onClick={() => { setShowStatusModal(false); setEditingMessComplaint(null); }}
                className="p-1 hover:bg-slate-100 rounded-md border-none bg-transparent cursor-pointer"
              >
                <X size={18} className="text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleSaveMessStatus} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1 text-left">
                <label className="text-xs font-extrabold uppercase text-slate-400 tracking-wider">Change Status</label>
                <select
                  value={statusForm.status}
                  onChange={(e) => setStatusForm(prev => ({ ...prev, status: e.target.value }))}
                  className="portal-select mt-1"
                >
                  <option value="Submitted">Submitted</option>
                  <option value="Under Review">Under Review</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>

              <div className="flex flex-col gap-1 text-left">
                <label className="text-xs font-extrabold uppercase text-slate-400 tracking-wider">Assign Staff Member</label>
                <select
                  value={statusForm.assignedTo}
                  onChange={(e) => setStatusForm(prev => ({ ...prev, assignedTo: e.target.value }))}
                  className="portal-select mt-1"
                >
                  <option value="Unassigned">Unassigned</option>
                  <option value="Ramesh Kumar (Mess Manager)">Ramesh Kumar (Mess Manager)</option>
                  <option value="Suresh Patil (Plumber/Hydraulics)">Suresh Patil (Plumber/Hydraulics)</option>
                  <option value="Vikram Rathore (Electrician)">Vikram Rathore (Electrician)</option>
                  <option value="Anita Rao (Housekeeper Head)">Anita Rao (Housekeeper Head)</option>
                </select>
              </div>

              <div className="flex flex-col gap-1 text-left">
                <label className="text-xs font-extrabold uppercase text-slate-400 tracking-wider">Status Change Public Note</label>
                <input
                  type="text"
                  placeholder="e.g. Inspecting water cooler, cleaning tables"
                  value={statusForm.note}
                  onChange={(e) => setStatusForm(prev => ({ ...prev, note: e.target.value }))}
                  className="portal-input mt-1"
                />
                <span className="text-[10px] text-slate-400 italic">This note will show on the student's status tracking page.</span>
              </div>

              <div className="flex flex-col gap-1 text-left">
                <label className="text-xs font-extrabold uppercase text-slate-400 tracking-wider">Internal Admin Notes</label>
                <textarea
                  placeholder="Only visible in admin dashboard..."
                  value={statusForm.internalNotes}
                  onChange={(e) => setStatusForm(prev => ({ ...prev, internalNotes: e.target.value }))}
                  className="portal-textarea mt-1"
                  rows={2}
                />
              </div>

              <div className="flex gap-4 mt-2">
                <button
                  type="button"
                  className="flex-1 px-4 py-2.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl font-semibold border-none cursor-pointer"
                  onClick={() => { setShowStatusModal(false); setEditingMessComplaint(null); }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold border-none cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SHARE SCANNER MODAL (FOR QR CODES) */}
      {showScannerModal && (
        <div className="confirm-overlay z-50">
          <div className="confirm-modal max-w-md w-full p-6 bg-white rounded-2xl shadow-xl border border-slate-100 text-center relative font-Outfit">
            <button 
              onClick={() => setShowScannerModal(false)}
              className="absolute right-4 top-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-lg transition border-none bg-transparent cursor-pointer"
            >
              <X size={18} />
            </button>
            
            <div className="flex flex-col items-center mt-2">
              <div className="p-3 bg-blue-50 text-blue-600 rounded-xl mb-4">
                <QrCode size={28} />
              </div>
              <h3 className="text-lg font-bold text-slate-800">Share Feedback & Complaint Portals</h3>
              <p className="text-slate-500 text-xs mt-1 mb-6">
                Generate QR codes for <strong>{selectedBuilding.name}</strong> mess hall and facility.
              </p>

              {/* QR Toggle buttons */}
              <div className="form-type-toggles mb-6 w-full max-w-[280px]">
                <button
                  className={`type-toggle-btn ${activeQRType === "review" ? "active" : ""}`}
                  onClick={() => setActiveQRType("review")}
                >
                  Food Review QR
                </button>
                <button
                  className={`type-toggle-btn ${activeQRType === "complaint" ? "active" : ""}`}
                  onClick={() => setActiveQRType("complaint")}
                >
                  Complaint QR
                </button>
              </div>
              
              {/* QR Code Graphic */}
              <div className="p-4 bg-white border border-slate-100 rounded-2xl shadow-xs mb-6 inline-flex items-center justify-center">
                <img 
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(getQRUrl())}`}
                  alt="Mess Portal QR Code"
                  className="w-48 h-48 block"
                />
              </div>
              
              {/* Link Input group */}
              <div className="w-full flex gap-2 mb-6">
                <input
                  type="text"
                  readOnly
                  value={getQRUrl()}
                  className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none bg-slate-50 text-slate-500"
                />
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(getQRUrl());
                    toast.success("Link copied to clipboard!");
                  }}
                  className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition border-none cursor-pointer flex items-center justify-center"
                  title="Copy Link"
                >
                  <Copy size={16} />
                </button>
              </div>
              
              {/* Action Buttons */}
              <div className="flex gap-4 w-full">
                <button
                  onClick={async () => {
                    try {
                      const response = await fetch(`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(getQRUrl())}`);
                      const blob = await response.blob();
                      const url = window.URL.createObjectURL(blob);
                      const link = document.createElement("a");
                      link.href = url;
                      link.download = `${activeQRType}_qr_${selectedBuilding.name.replace(/\s+/g, "_")}.png`;
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                      toast.success("QR Code downloaded successfully!");
                    } catch (err) {
                      console.error(err);
                      toast.error("Download failed. Open page link instead.");
                    }
                  }}
                  className="flex-1 px-4 py-2.5 bg-blue-600 text-white hover:bg-blue-700 rounded-xl font-semibold border-none cursor-pointer flex items-center justify-center gap-2"
                >
                  <Download size={16} />
                  <span>Download QR</span>
                </button>
                <button
                  onClick={() => {
                    window.open(getQRUrl(), "_blank");
                  }}
                  className="flex-1 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold border-none cursor-pointer flex items-center justify-center gap-2"
                >
                  <ExternalLink size={16} />
                  <span>Open Link</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}

export default Complaints;
