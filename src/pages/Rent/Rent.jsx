import React, { useEffect, useState } from "react";
import { useBuilding } from "../../context/BuildingContext";
import { getRents, addRent } from "../../services/rentservice";
import { getStudents } from "../../services/studentService";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Search, 
  Download, 
  Printer, 
  ArrowUpDown, 
  MessageSquare, 
  Phone, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  User, 
  ChevronDown 
} from "lucide-react";
import { toast } from "sonner";
import { sendWhatsAppMessage, generateRentReminder, generatePaymentMessage } from "../../utils/communication";
import "../Complaints/Complaints.css"; // Reuse premium badge styles
import "./Rent.css";

function Rent() {
  const { selectedBuilding } = useBuilding();

  const [students, setStudents] = useState([]);
  const [rents, setRents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [sortOrder, setSortOrder] = useState("asc");

  // Billing Month Switcher
  const [selectedMonth, setSelectedMonth] = useState("");
  const [monthsList, setMonthsList] = useState([]);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // History Modal State
  const [historyStudent, setHistoryStudent] = useState(null);
  const [historyRecords, setHistoryRecords] = useState([]);

  // Generate Months List dynamically (last 6 months + next 2 months)
  useEffect(() => {
    const list = [];
    const today = new Date();
    for (let i = -5; i <= 2; i++) {
      const d = new Date(today.getFullYear(), today.getMonth() + i, 1);
      const name = d.toLocaleString("en-US", { month: "long", year: "numeric" });
      list.push(name);
    }
    setMonthsList(list);

    const current = today.toLocaleString("en-US", { month: "long", year: "numeric" });
    setSelectedMonth(current);
  }, []);

  const loadData = async () => {
    if (!selectedBuilding) return;
    setLoading(true);
    try {
      const [rentsData, studentsData] = await Promise.all([
        getRents(),
        getStudents(),
      ]);

      // Keep only active students for this building
      const activeStudents = studentsData.filter(
        (s) => s.building === selectedBuilding.name && s.status === "Active"
      );

      // Keep rents matching this building
      const buildingRents = rentsData.filter((r) => {
        return r.building === selectedBuilding.name ||
          studentsData.some((s) => s.name === r.student && s.building === selectedBuilding.name);
      });

      setStudents(activeStudents);
      setRents(buildingRents);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load rent records");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedBuilding]);

  // Compute payment status dynamically for selectedMonth
  const computedResidents = students.map((student) => {
    const payment = rents.find(
      (r) => r.student === student.name && r.month === selectedMonth && r.status === "Paid"
    );

    return {
      ...student,
      paymentStatus: payment ? "Paid" : "Pending",
      paymentDate: payment ? payment.paidAt : "-",
      paymentId: payment ? payment.id : null,
    };
  });

  // KPI Calculations
  const totalResidents = computedResidents.length;
  const paidResidents = computedResidents.filter((r) => r.paymentStatus === "Paid").length;
  const pendingResidents = totalResidents - paidResidents;
  const totalRentCollected = rents
    .filter((r) => r.month === selectedMonth && r.status === "Paid")
    .reduce((sum, r) => sum + Number(r.amount || 0), 0);
  const totalPendingAmount = computedResidents
    .filter((r) => r.paymentStatus === "Pending")
    .reduce((sum, r) => sum + Number(r.rent || 0), 0);
  const collectionRate = totalResidents > 0 ? Math.round((paidResidents / totalResidents) * 100) : 0;

  // Mark student as Paid handler
  const handleMarkAsPaid = async (student) => {
    try {
      await addRent({
        student: student.name,
        studentId: student.id,
        amount: Number(student.rent || 0),
        month: selectedMonth,
        status: "Paid",
        paidAt: new Date().toISOString().split("T")[0],
        room: student.room,
        building: selectedBuilding.name,
        phone: student.phone || "",
        mode: "Cash",
      });

      toast.success(`Rent collected for ${student.name}!`, {
        action: {
          label: "Send Payment Confirmation",
          onClick: () => {
            const msg = generatePaymentMessage(student.name, student.rent);
            sendWhatsAppMessage(student.phone, msg);
          },
        },
      });

      await loadData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to update payment status");
    }
  };

  // WhatsApp Reminder handler
  const handleSendReminder = (student) => {
    const msg = generateRentReminder(
      student.name,
      selectedBuilding?.name || "HAIL MARY PG",
      student.room || "N/A",
      student.rent
    );
    sendWhatsAppMessage(student.phone, msg);
  };

  // Open History modal
  const handleOpenHistory = (student) => {
    const history = rents
      .filter((r) => r.student === student.name)
      .sort((a, b) => b.month.localeCompare(a.month));
    setHistoryRecords(history);
    setHistoryStudent(student);
  };

  // Filter & Sort logic
  const filtered = computedResidents
    .filter((r) => {
      const matchesSearch =
        r.name?.toLowerCase().includes(search.toLowerCase()) ||
        r.room?.toString().includes(search) ||
        r.phone?.includes(search);
      
      const matchesStatus = statusFilter ? r.paymentStatus === statusFilter : true;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      let valA = a[sortBy] || "";
      let valB = b[sortBy] || "";

      if (sortBy === "rent") {
        valA = Number(a.rent || 0);
        valB = Number(b.rent || 0);
        return sortOrder === "asc" ? valA - valB : valB - valA;
      }

      if (typeof valA === "string") valA = valA.toLowerCase();
      if (typeof valB === "string") valB = valB.toLowerCase();

      if (valA < valB) return sortOrder === "asc" ? -1 : 1;
      if (valA > valB) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });

  const toggleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
  };

  // Export to CSV Report
  const handleExportCSV = () => {
    if (filtered.length === 0) {
      toast.warning("No data available to export");
      return;
    }
    const headers = ["Student Name", "Mobile Number", "Room", "Monthly Rent", "Status", "Payment Date"];
    const csvRows = [headers.join(",")];

    filtered.forEach((row) => {
      const values = [
        `"${row.name}"`,
        `"${row.phone || ""}"`,
        `"Room ${row.room}"`,
        `"₹${row.rent}"`,
        `"${row.paymentStatus}"`,
        `"${row.paymentDate}"`,
      ];
      csvRows.push(values.join(","));
    });

    const csvContent = "data:text/csv;charset=utf-8," + csvRows.join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Rent_Report_${selectedMonth.replace(/\s+/g, "_")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("CSV export downloaded!");
  };

  const handlePrint = () => {
    window.print();
  };

  // Pagination logic
  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const paginatedItems = filtered.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="crud-page"
    >
      {/* Page Header */}
      <div className="page-header flex justify-between items-center mb-6 no-print">
        <div>
          <h2>Rent Ledger</h2>
          <p className="text-slate-500">Track and log student rents for active billing cycles.</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-semibold border-none cursor-pointer transition"
          >
            <Printer size={18} />
            <span>Print Report</span>
          </button>
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold border-none cursor-pointer transition shadow-lg shadow-blue-600/15"
          >
            <Download size={18} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Printable Report Header */}
      <div className="print-header hidden mb-6 text-slate-800">
        <h1 className="text-2xl font-bold uppercase">HAIL MARY PG Management</h1>
        <h2 className="text-lg font-semibold mt-1">
          {selectedBuilding?.name} • Rent Ledger ({selectedMonth})
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Generated on {new Date().toLocaleDateString()}
        </p>
        <div className="border-b border-slate-200 my-4" />
      </div>

      {/* KPI Stats Panel */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        <div className="kpi-rent-card">
          <span className="title">Active Residents</span>
          <span className="value">{totalResidents}</span>
        </div>
        <div className="kpi-rent-card">
          <span className="title">Paid Residents</span>
          <span className="value text-emerald-600 dark:text-emerald-400">{paidResidents}</span>
        </div>
        <div className="kpi-rent-card">
          <span className="title">Pending Residents</span>
          <span className="value text-amber-500">{pendingResidents}</span>
        </div>
        <div className="kpi-rent-card col-span-1">
          <span className="title">Rent Collected</span>
          <span className="value text-blue-600 dark:text-blue-400">₹{totalRentCollected.toLocaleString()}</span>
        </div>
        <div className="kpi-rent-card col-span-1">
          <span className="title">Pending Rent</span>
          <span className="value text-rose-500">₹{totalPendingAmount.toLocaleString()}</span>
        </div>
        <div className="kpi-rent-card">
          <span className="title">Collection Rate</span>
          <span className="value text-purple-500">{collectionRate}%</span>
        </div>
      </div>

      {/* Filter and Switcher Toolbar */}
      <div className="filter-bar flex flex-wrap gap-4 items-center mb-6 p-4 bg-white dark:bg-slate-800 rounded-xl shadow-xs border border-slate-100 dark:border-slate-700/50 no-print">
        {/* Month Billing selector */}
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-slate-400">Billing month:</span>
          <select
            value={selectedMonth}
            onChange={(e) => {
              setSelectedMonth(e.target.value);
              setCurrentPage(1);
            }}
            className="filter-select px-3 py-2 border border-slate-200 rounded-lg outline-none font-bold text-slate-700"
          >
            {monthsList.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        {/* Search bar */}
        <div className="search-input relative flex-1 min-w-[220px]">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, room, phone..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg outline-none focus:border-blue-500"
          />
        </div>

        {/* Status Filter */}
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="filter-select px-3 py-2 border border-slate-200 rounded-lg outline-none"
        >
          <option value="">All Statuses</option>
          <option value="Paid">Paid</option>
          <option value="Pending">Pending</option>
        </select>
      </div>

      {/* Resident Ledger Table */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="inline-block border-2 border-t-blue-500 border-slate-200 animate-spin rounded-full w-8 h-8 mb-2" />
          <p className="text-slate-500">Loading ledger records...</p>
        </div>
      ) : paginatedItems.length === 0 ? (
        <div className="empty-state-card text-center py-16 bg-white dark:bg-slate-800 rounded-2xl shadow-xs border border-slate-100 dark:border-slate-700">
          <AlertCircle size={48} className="mx-auto mb-4 text-slate-400" />
          <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300">No Residents Found</h3>
          <p className="text-slate-500 mt-2">No active resident billing profiles match your query.</p>
        </div>
      ) : (
        <div className="table-responsive bg-white dark:bg-slate-800 rounded-xl shadow-xs border border-slate-100 dark:border-slate-700/60 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/40 text-slate-500 text-xs font-semibold uppercase border-b border-slate-100 dark:border-slate-700">
                <th className="p-4 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => toggleSort("name")}>
                  <div className="flex items-center gap-1.5">
                    Resident Name <ArrowUpDown size={14} />
                  </div>
                </th>
                <th className="p-4">Contact</th>
                <th className="p-4">Room No</th>
                <th className="p-4 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => toggleSort("rent")}>
                  <div className="flex items-center gap-1.5">
                    Monthly Rent <ArrowUpDown size={14} />
                  </div>
                </th>
                <th className="p-4">Payment Date</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right no-print">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedItems.map((resident) => (
                <tr key={resident.id} className="border-b border-slate-100 dark:border-slate-700/60 hover:bg-slate-50/50 dark:hover:bg-slate-700/20 transition">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl flex items-center justify-center font-bold text-sm uppercase">
                        {resident.name?.slice(0, 2)}
                      </div>
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-slate-200 block">{resident.name}</span>
                        <span className="text-[11px] text-slate-400">{selectedBuilding?.name}</span>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="text-slate-700 dark:text-slate-300 font-medium text-sm">{resident.phone}</div>
                    <div className="text-slate-400 text-xs mt-0.5">{resident.email}</div>
                  </td>
                  <td className="p-4 text-slate-700 dark:text-slate-300 font-bold">Room {resident.room}</td>
                  <td className="p-4 text-slate-900 dark:text-slate-100 font-bold">₹{Number(resident.rent || 0).toLocaleString()}</td>
                  <td className="p-4 text-slate-500 text-sm font-medium">{resident.paymentDate}</td>
                  <td className="p-4">
                    <span className={`badge ${resident.paymentStatus === "Paid" ? "badge-success" : "badge-danger"}`}>
                      {resident.paymentStatus}
                    </span>
                  </td>
                  <td className="p-4 text-right no-print">
                    <div className="flex justify-end gap-2">
                      {resident.paymentStatus === "Pending" && (
                        <>
                          <button
                            onClick={() => handleMarkAsPaid(resident)}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg border-none font-semibold text-xs transition cursor-pointer shadow-sm"
                          >
                            <CheckCircle2 size={13} />
                            <span>Mark Paid</span>
                          </button>
                          {resident.phone && (
                            <button
                              onClick={() => handleSendReminder(resident)}
                              className="p-2 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition border-none bg-transparent cursor-pointer"
                              title="Send WhatsApp Reminder"
                            >
                              <MessageSquare size={16} />
                            </button>
                          )}
                        </>
                      )}
                      <button
                        onClick={() => handleOpenHistory(resident)}
                        className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition border-none bg-transparent cursor-pointer"
                        title="Payment History"
                      >
                        <Clock size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="pagination flex items-center justify-between border-t border-slate-100 dark:border-slate-700 px-6 py-4 bg-slate-50/50 dark:bg-slate-900/20">
              <span className="text-sm text-slate-500">
                Showing {(currentPage - 1) * itemsPerPage + 1} -{" "}
                {Math.min(currentPage * itemsPerPage, filtered.length)} of{" "}
                {filtered.length} entries
              </span>
              <div className="flex gap-2">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(currentPage - 1)}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 text-sm font-semibold cursor-pointer"
                >
                  Previous
                </button>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(currentPage + 1)}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 text-sm font-semibold cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Payment History Modal */}
      <AnimatePresence>
        {historyStudent && (
          <div className="confirm-overlay z-50">
            <div className="confirm-modal max-w-lg w-full p-6 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 text-left">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">
                  Payment History: {historyStudent.name}
                </h3>
                <button
                  onClick={() => setHistoryStudent(null)}
                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg text-slate-400 border-none bg-transparent cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {historyRecords.length === 0 ? (
                <div className="p-8 text-center text-slate-400">
                  No past payment history records found for this student.
                </div>
              ) : (
                <div className="max-h-60 overflow-y-auto border border-slate-100 dark:border-slate-700 rounded-xl">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-900/40 text-slate-500 text-xs font-semibold uppercase border-b border-slate-100 dark:border-slate-700">
                        <th className="p-3">Billing Cycle</th>
                        <th className="p-3">Amount</th>
                        <th className="p-3">Paid At</th>
                        <th className="p-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {historyRecords.map((r) => (
                        <tr key={r.id} className="border-b border-slate-100 dark:border-slate-700/60 hover:bg-slate-50/50 dark:hover:bg-slate-700/20">
                          <td className="p-3 text-sm font-semibold text-slate-800 dark:text-slate-200">{r.month}</td>
                          <td className="p-3 text-sm font-bold text-slate-900 dark:text-slate-100">₹{Number(r.amount).toLocaleString()}</td>
                          <td className="p-3 text-sm text-slate-500">{r.paidAt}</td>
                          <td className="p-3">
                            <span className="badge badge-success text-[10px] px-2 py-0.5">Paid</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="flex justify-end mt-6">
                <button
                  onClick={() => setHistoryStudent(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold border-none cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default Rent;