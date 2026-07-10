import React, { useEffect, useState } from "react";
import { useBuilding } from "../../context/BuildingContext";
import { getStudents } from "../../services/studentService";
import { getRents } from "../../services/rentservice";
import { getExpenses } from "../../services/expenseService";
import { getRooms } from "../../services/roomService";
import { getComplaints } from "../../services/complaintService";
import { getFoodReviewsByBuilding } from "../../services/reviewService";
import { getMessComplaintsByBuilding } from "../../services/messComplaintService";
import { Search, Download, Printer, Calendar, FileText, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import "./Reports.css";
import "../Complaints/Complaints.css"; // Reuse badge styles
import { motion } from "framer-motion";

const REPORT_TYPES = [
  { id: "students", name: "Student Report", icon: FileText },
  { id: "rent", name: "Rent Payments Report", icon: FileText },
  { id: "expenses", name: "Expense Report", icon: FileText },
  { id: "occupancy", name: "Occupancy Report", icon: FileText },
  { id: "complaints", name: "Complaints Report", icon: FileText },
  { id: "food_reviews", name: "Food Reviews Report", icon: FileText },
  { id: "mess_complaints", name: "Mess Complaints Report", icon: FileText },
];

function Reports() {
  const { selectedBuilding } = useBuilding();

  const [reportType, setReportType] = useState("students");
  const [dateFilter, setDateFilter] = useState("this-month"); // today, this-week, this-month, custom
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reportData, setReportData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchReportData();
  }, [selectedBuilding, reportType, dateFilter, startDate, endDate]);

  const fetchReportData = async () => {
    if (!selectedBuilding) return;
    setLoading(true);
    try {
      let data = [];
      const today = new Date();

      // Resolve date range limits
      let startLimit = null;
      let endLimit = null;

      if (dateFilter === "today") {
        startLimit = new Date(today.setHours(0, 0, 0, 0));
        endLimit = new Date(today.setHours(23, 59, 59, 999));
      } else if (dateFilter === "this-week") {
        const first = today.getDate() - today.getDay();
        startLimit = new Date(today.setDate(first));
        startLimit.setHours(0, 0, 0, 0);
        endLimit = new Date();
      } else if (dateFilter === "this-month") {
        startLimit = new Date(today.getFullYear(), today.getMonth(), 1);
        endLimit = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59, 999);
      } else if (dateFilter === "custom" && startDate && endDate) {
        startLimit = new Date(startDate);
        startLimit.setHours(0, 0, 0, 0);
        endLimit = new Date(endDate);
        endLimit.setHours(23, 59, 59, 999);
      }

      const isWithinDateRange = (dateStr) => {
        if (!startLimit || !endLimit) return true;
        if (!dateStr) return false;
        const d = new Date(dateStr);
        return d >= startLimit && d <= endLimit;
      };

      if (reportType === "students") {
        const list = await getStudents();
        const filtered = list.filter(
          (s) => s.building === selectedBuilding.name && isWithinDateRange(s.joiningDate)
        );
        data = filtered.map((s) => ({
          Name: s.name,
          Phone: s.phone,
          Email: s.email,
          Room: s.room || "N/A",
          Status: s.status,
          "Joining Date": s.joiningDate || "N/A",
        }));
      } else if (reportType === "rent") {
        const [rentsList, studentsList] = await Promise.all([
          getRents(),
          getStudents(),
        ]);
        const filtered = rentsList.filter((r) => {
          return r.building === selectedBuilding.name ||
            studentsList.some((s) => s.name === r.student && s.building === selectedBuilding.name);
        });
        // Filter by month/date if possible (legacy month field is June 2026, we do lookup or filter)
        data = filtered.map((r) => ({
          Resident: r.student,
          Room: r.room || "N/A",
          Month: r.month,
          Amount: `₹${Number(r.amount).toLocaleString()}`,
          Mode: r.mode,
          Status: r.status,
        }));
      } else if (reportType === "expenses") {
        const list = await getExpenses();
        const filtered = list.filter(
          (e) => (!e.building || e.building === selectedBuilding.name) && isWithinDateRange(e.date)
        );
        data = filtered.map((e) => ({
          Title: e.title,
          Category: e.category,
          Amount: `₹${Number(e.amount).toLocaleString()}`,
          Date: e.date,
          "Paid By": e.paidBy,
        }));
      } else if (reportType === "occupancy") {
        const [roomsList, studentsList] = await Promise.all([
          getRooms(),
          getStudents(),
        ]);
        const buildingRooms = roomsList.filter((r) => r.building === selectedBuilding.name);
        const activeStudents = studentsList.filter(
          (s) => s.building === selectedBuilding.name && s.status === "Active"
        );

        data = buildingRooms.map((room) => {
          const roomStudents = activeStudents.filter((s) => s.room === room.roomNumber);
          const occupiedCount = roomStudents.length;
          const vacantCount = Math.max(0, Number(room.beds || 0) - occupiedCount);
          return {
            "Room Number": room.roomNumber,
            Floor: `${room.floor} floor`,
            Capacity: `${room.beds} beds`,
            Occupied: `${occupiedCount} active`,
            Vacant: `${vacantCount} beds`,
            Type: room.type,
          };
        });
      } else if (reportType === "complaints") {
        const list = await getComplaints();
        const filtered = list.filter(
          (c) => c.building === selectedBuilding.name && isWithinDateRange(c.date)
        );
        data = filtered.map((c) => ({
          Title: c.title,
          Resident: c.studentName,
          Room: c.roomNumber,
          Severity: c.severity,
          Status: c.status,
          Date: c.date,
          Description: c.description || "N/A",
        }));
      } else if (reportType === "food_reviews") {
        const list = await getFoodReviewsByBuilding(selectedBuilding.name);
        const filtered = list.filter((r) => isWithinDateRange(r.timestamp));
        data = filtered.map((r) => ({
          Meal: r.mealType,
          Rating: `${r.rating} Stars`,
          Comment: r.comment || "N/A",
          Suggestions: r.suggestion || "N/A",
          Date: r.timestamp ? r.timestamp.split("T")[0] : "N/A",
        }));
      } else if (reportType === "mess_complaints") {
        const list = await getMessComplaintsByBuilding(selectedBuilding.name);
        const filtered = list.filter((c) => isWithinDateRange(c.timestamp));
        data = filtered.map((c) => ({
          "Ticket ID": c.complaintId,
          Category: c.category,
          Title: c.title,
          Status: c.status,
          Phone: c.phone,
          Date: c.date,
          Assignee: c.assignedTo || "Unassigned",
          "Internal Notes": c.internalNotes || "None",
        }));
      }

      setReportData(data);
    } catch (err) {
      console.error(err);
      toast.error("Failed to generate report data");
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    if (reportData.length === 0) {
      toast.warning("No data available to export");
      return;
    }

    const headers = Object.keys(reportData[0]);
    const csvRows = [headers.join(",")];

    reportData.forEach((row) => {
      const values = headers.map((header) => {
        const escaped = ("" + (row[header] || "")).replace(/"/g, '\\"');
        return `"${escaped}"`;
      });
      csvRows.push(values.join(","));
    });

    const csvContent = "data:text/csv;charset=utf-8," + csvRows.join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `${reportType}_report_${selectedBuilding?.name.replace(/\s+/g, "_")}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("CSV export downloaded!");
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="crud-page reports-page"
    >
      <div className="page-header flex justify-between items-center mb-6 no-print">
        <div>
          <h2>System Reports</h2>
          <p className="text-slate-500">Aggregate and export PG building operational reports.</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold border-none cursor-pointer transition"
          >
            <Printer size={18} />
            <span>Print / PDF</span>
          </button>
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold border-none cursor-pointer transition shadow-lg shadow-blue-600/10"
          >
            <Download size={18} />
            <span>Export Excel (CSV)</span>
          </button>
        </div>
      </div>

      {/* Printable Report Header */}
      <div className="print-header hidden mb-6 text-slate-800">
        <h1 className="text-2xl font-bold uppercase">YVR PG Management</h1>
        <h2 className="text-lg font-semibold mt-1">
          {selectedBuilding?.name} • {REPORT_TYPES.find((r) => r.id === reportType)?.name}
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Generated on {new Date().toLocaleDateString()}
        </p>
        <div className="border-b border-slate-200 my-4" />
      </div>

      {/* Reports Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 relative z-10">
        {/* Left Column: Report Types selector */}
        <div className="lg:col-span-1 bg-white p-4 rounded-xl shadow-xs border border-slate-100 flex flex-col gap-2 no-print">
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider px-3 mb-2">Report Categories</h4>
          {REPORT_TYPES.map((t) => (
            <button
              key={t.id}
              onClick={() => setReportType(t.id)}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold border-none text-left cursor-pointer transition ${
                reportType === t.id
                  ? "bg-blue-50 text-blue-600"
                  : "bg-transparent text-slate-600 hover:bg-slate-50"
              }`}
            >
              <FileText size={18} />
              <span>{t.name}</span>
            </button>
          ))}
        </div>

        {/* Right Column: Date Filters + Table preview */}
        <div className="lg:col-span-3 flex flex-col gap-6">
          {/* Date range filters */}
          <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-100 flex flex-wrap gap-4 items-center no-print">
            <div className="flex gap-2.5 items-center mr-4">
              <Calendar size={18} className="text-slate-400" />
              <span className="text-sm font-bold text-slate-700">Date Filter:</span>
            </div>

            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="filter-select px-3 py-2 border border-slate-200 rounded-lg outline-none"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="this-week">This Week</option>
              <option value="this-month">This Month</option>
              <option value="custom">Custom Range</option>
            </select>

            {dateFilter === "custom" && (
              <div className="flex gap-2 items-center flex-wrap">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg outline-none text-sm"
                />
                <span className="text-slate-400 text-sm">to</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg outline-none text-sm"
                />
              </div>
            )}
          </div>

          {/* Table Preview */}
          <div className="bg-white rounded-xl shadow-xs border border-slate-100 overflow-hidden">
            <div className="px-6 py-4 bg-slate-50/50 border-b border-slate-100 flex justify-between items-center no-print">
              <h3 className="text-base font-bold text-slate-700">
                {REPORT_TYPES.find((r) => r.id === reportType)?.name} Preview
              </h3>
              <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-1 rounded-md">
                {reportData.length} records found
              </span>
            </div>

            {loading ? (
              <div className="py-20 text-center">
                <div className="inline-block border-2 border-t-blue-500 border-slate-200 animate-spin rounded-full w-8 h-8 mb-2" />
                <p className="text-slate-500 text-sm">Generating report...</p>
              </div>
            ) : reportData.length === 0 ? (
              <div className="text-center py-20">
                <AlertCircle size={48} className="mx-auto mb-3 text-slate-300" />
                <h3 className="text-lg font-bold text-slate-600">No Records Match Filters</h3>
                <p className="text-slate-400 text-sm mt-1">Adjust your date range or filter settings to load details.</p>
              </div>
            ) : (
              <div className="table-responsive max-h-[500px] overflow-y-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 text-xs font-bold uppercase border-b border-slate-100 sticky top-0 z-10">
                      {Object.keys(reportData[0]).map((key) => (
                        <th key={key} className="p-4 bg-slate-50">
                          {key}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.map((row, index) => (
                      <tr key={index} className="border-b border-slate-100 hover:bg-slate-50/20 transition">
                        {Object.keys(row).map((key) => (
                          <td key={key} className="p-4 text-slate-700 text-sm">
                            {/* Format status columns with dynamic badges */}
                            {key === "Status" ? (
                              <span
                                className={`badge ${
                                  row[key] === "Paid" || row[key] === "Active" || row[key] === "Resolved"
                                    ? "badge-success"
                                    : "badge-danger"
                                }`}
                              >
                                {row[key]}
                              </span>
                            ) : key === "Severity" ? (
                              <span
                                className={`badge ${
                                  row[key] === "High"
                                    ? "badge-danger"
                                    : row[key] === "Medium"
                                    ? "badge-warning"
                                    : "badge-success"
                                }`}
                              >
                                {row[key]}
                              </span>
                            ) : (
                              row[key]
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default Reports;
