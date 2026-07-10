import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getDashboardStats } from "../../services/dashboardService";
import { useBuilding } from "../../context/BuildingContext";
import {
  Building2,
  BedDouble,
  Users,
  IndianRupee,
  Activity,
  ArrowUpRight,
  Plus,
} from "lucide-react";

import KPICard from "../../components/KPICard";
import RevenueChart from "../../components/Charts/RevenueChart";
import OccupancyChart from "../../components/Charts/OccupancyChart";

import RecentActivity from "../../components/dashboard/RecentActivity";
import PendingRent from "../../components/dashboard/PendingRent";
import QuickActions from "../../components/dashboard/QuickActions";

// Services and forms for quick actions
import { addStudent } from "../../services/studentService";
import { addRent, updateRent } from "../../services/rentservice";
import { addExpense } from "../../services/expenseService";
import { addBuilding } from "../../services/buildingService";
import StudentForm from "../../components/StudentForm";
import RentForm from "../../components/RentForm";
import ExpenseForm from "../../components/ExpenseForm";
import BuildingForm from "../../components/BuildingForm";

import { db } from "../../firebase/firebaseConfig";
import { collection, getDocs } from "firebase/firestore";
import { toast } from "sonner";
import { sendWhatsAppMessage, generatePaymentMessage } from "../../utils/communication";

import "./Dashboard.css";

function Dashboard() {
  const navigate = useNavigate();
  const { selectedBuilding, refreshBuildings } = useBuilding();

  const [stats, setStats] = useState({
    buildings: 0,
    rooms: 0,
    students: 0,
    revenue: 0,
    expenses: 0,
    pendingRent: 0,
    profit: 0,
    totalBeds: 0,
    vacantBeds: 0,
    occupancyRate: 0,
  });

  const [loading, setLoading] = useState(true);
  const [pendingRents, setPendingRents] = useState([]);
  const [activities, setActivities] = useState([]);
  const [monthlyRevenue, setMonthlyRevenue] = useState([]);

  // Modal open states
  const [showStudentForm, setShowStudentForm] = useState(false);
  const [showRentForm, setShowRentForm] = useState(false);
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [showBuildingForm, setShowBuildingForm] = useState(false);

  const loadDashboardData = async () => {
    if (!selectedBuilding) return;

    setLoading(true);
    try {
      // 1. Fetch KPI stats (base data structure)
      const statsData = await getDashboardStats(selectedBuilding.name);

      // 2. Fetch raw docs for sub-sections
      const [studentsSnap, rentSnap, complaintsSnap] = await Promise.all([
        getDocs(collection(db, "students")),
        getDocs(collection(db, "rent")),
        getDocs(collection(db, "complaints")),
      ]);

      const students = studentsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const rents = rentSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const complaints = complaintsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      const currentMonth = new Date().toLocaleString("en-US", { month: "long", year: "numeric" });
      
      // Calculate resident-based rents
      const activeStudentsList = students.filter(s => s.building === selectedBuilding.name && s.status === "Active");
      const activeStudentsCount = activeStudentsList.length;

      // Find Paid rent records in "rent" collection for this building and currentMonth
      const paidRentsForMonth = rents.filter(r => {
        const isThisBuilding = r.building === selectedBuilding.name || 
          students.some(s => s.name === r.student && s.building === selectedBuilding.name);
        return isThisBuilding && r.month === currentMonth && r.status === "Paid";
      });

      const totalRentCollected = paidRentsForMonth.reduce((sum, r) => sum + Number(r.amount || 0), 0);

      // Pending residents are active students who have no paid rent record for currentMonth
      const pendingStudentsList = activeStudentsList.filter(s => {
        return !paidRentsForMonth.some(r => r.student === s.name);
      });

      const pendingCount = pendingStudentsList.length;
      const paidCount = activeStudentsCount - pendingCount;
      const totalPendingAmount = pendingStudentsList.reduce((sum, s) => sum + Number(s.rent || 0), 0);
      const totalCollectable = totalRentCollected + totalPendingAmount;
      const collectionPct = totalCollectable > 0 ? Math.round((totalRentCollected / totalCollectable) * 100) : 0;

      // Overwrite stats properties with resident-based calculations
      setStats({
        ...statsData,
        students: activeStudentsCount,
        occupancyRate: statsData.beds > 0 ? Math.round((activeStudentsCount / statsData.beds) * 100) : 0,
        vacantBeds: Math.max(0, statsData.beds - activeStudentsCount),
        revenue: totalRentCollected,
        pendingRent: totalPendingAmount,
        profit: totalRentCollected - statsData.expenses,
        paidCount,
        pendingCount,
        collectionPct
      });

      // Populate pending rents lists
      const pendingRentsList = pendingStudentsList.map(s => {
        return {
          id: s.id,
          student: s.name,
          room: s.room,
          amount: Number(s.rent || 0),
          month: currentMonth,
          phone: s.phone || "",
          dueDate: s.dueDate || "N/A",
          buildingName: selectedBuilding.name
        };
      });
      setPendingRents(pendingRentsList.slice(0, 5));

      // Calculate monthly revenue chart data
      const monthlyData = {};
      rents.forEach(r => {
        const isThisBuilding = r.building === selectedBuilding.name ||
          students.some(s => s.name === r.student && s.building === selectedBuilding.name);
        
        if (isThisBuilding && r.status === "Paid") {
          const month = r.month || "Unknown";
          monthlyData[month] = (monthlyData[month] || 0) + Number(r.amount || 0);
        }
      });
      const chartData = Object.entries(monthlyData).map(([month, revenue]) => ({
        month,
        revenue
      }));
      // Sort chronologically if keys are in format like "Jan 2026" or similar
      setMonthlyRevenue(chartData);

      // Aggregate recent activities
      const activitiesList = [];

      // Add recent students
      const buildingStudents = students.filter(s => s.building === selectedBuilding.name);
      buildingStudents.forEach(s => {
        activitiesList.push({
          title: "Student Admitted",
          user: `${s.name} (Room ${s.room || "N/A"})`,
          dateStr: s.joiningDate || "Recent",
          time: s.joiningDate || "Recent",
          color: "#2563EB"
        });
      });

      // Add recent rents paid
      const buildingRents = rents.filter(r => {
        return r.building === selectedBuilding.name || 
          students.some(s => s.name === r.student && s.building === selectedBuilding.name);
      });
      buildingRents.forEach(r => {
        if (r.status === "Paid") {
          activitiesList.push({
            title: "Rent Received",
            user: `${r.student} (Room ${r.room || "N/A"}) - ${r.month}`,
            dateStr: "Recent",
            time: r.month || "Recent",
            color: "#22C55E"
          });
        }
      });

      // Add recent complaints logged
      const buildingComplaints = complaints.filter(c => c.building === selectedBuilding.name);
      buildingComplaints.forEach(c => {
        activitiesList.push({
          title: c.status === "Resolved" ? "Complaint Resolved" : "Complaint Logged",
          user: `${c.studentName || "Student"} - ${c.title}`,
          dateStr: c.date || "Recent",
          time: c.date || "Recent",
          color: c.status === "Resolved" ? "#10B981" : "#F59E0B"
        });
      });

      // Sort activities (mock time sort - since we don't have true timestamp fields in legacy DB, sort by length of string or date if exists)
      setActivities(activitiesList.slice(0, 4));

    } catch (err) {
      console.error("Error loading dashboard data:", err);
      toast.error("Failed to fetch dashboard data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!selectedBuilding) {
      navigate("/building");
      return;
    }
    loadDashboardData();
  }, [selectedBuilding, navigate]);

  if (!selectedBuilding) {
    return null;
  }

  // Quick Action triggers
  const handleQuickAction = (actionTitle) => {
    switch (actionTitle) {
      case "Add Student":
        setShowStudentForm(true);
        break;
      case "Collect Rent":
        navigate("/rent");
        break;
      case "Add Expense":
        setShowExpenseForm(true);
        break;
      case "Add Building":
        setShowBuildingForm(true);
        break;
      default:
        break;
    }
  };

  // Form saving handlers
  const handleSaveStudent = async (student) => {
    try {
      await addStudent({
        ...student,
        building: selectedBuilding.name, // pre-fill building
        rent: Number(student.rent),
      });
      toast.success("Student added successfully!");
      setShowStudentForm(false);
      await loadDashboardData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to add student");
    }
  };

  const handleSaveRent = async (rent) => {
    try {
      await addRent({
        ...rent,
        building: selectedBuilding.name, // pre-fill building
        amount: Number(rent.amount),
      });
      toast.success("Rent receipt saved successfully!");
      setShowRentForm(false);
      await loadDashboardData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to save rent payment");
    }
  };

  const handleSaveExpense = async (expense) => {
    try {
      await addExpense({
        ...expense,
        building: selectedBuilding.name, // pre-fill building
        amount: Number(expense.amount),
      });
      toast.success("Expense saved successfully!");
      setShowExpenseForm(false);
      await loadDashboardData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to save expense");
    }
  };

  const handleSaveBuilding = async (building) => {
    try {
      await addBuilding({
        ...building,
        floors: Number(building.floors),
        rooms: Number(building.rooms),
        status: "Active",
      });
      toast.success("Building registered successfully!");
      setShowBuildingForm(false);
      await refreshBuildings();
      await loadDashboardData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to save building");
    }
  };

  const handleCollectRentItem = async (rentItem) => {
    try {
      const currentMonth = new Date().toLocaleString("en-US", { month: "long", year: "numeric" });
      await addRent({
        student: rentItem.student,
        studentId: rentItem.id,
        amount: Number(rentItem.amount || 0),
        month: currentMonth,
        status: "Paid",
        paidAt: new Date().toISOString().split("T")[0],
        room: rentItem.room,
        building: selectedBuilding.name,
        phone: rentItem.phone || "",
        mode: "Cash"
      });
      
      toast.success(`Rent collected for ${rentItem.student}!`, {
        action: {
          label: "Send WhatsApp Confirmation",
          onClick: () => {
            const msg = generatePaymentMessage(rentItem.student, rentItem.amount);
            sendWhatsAppMessage(rentItem.phone, msg);
          }
        }
      });
      await loadDashboardData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to collect rent");
    }
  };

  return (
    <div className="dashboard-container">
      {/* Dynamic Header */}
      <div className="dashboard-header flex justify-between items-center flex-wrap gap-4 mb-6">
        <div>
          <h1>👋 Welcome, Akshay</h1>
          <p className="text-slate-500">
            Currently managing <span className="font-semibold text-blue-600">{selectedBuilding.name}</span>
          </p>
        </div>
      </div>

      {loading ? (
        <div className="dashboard-skeleton">
          <div className="skeleton-grid">
            <div className="skeleton-card animate-pulse bg-white rounded-2xl h-32" />
            <div className="skeleton-card animate-pulse bg-white rounded-2xl h-32" />
            <div className="skeleton-card animate-pulse bg-white rounded-2xl h-32" />
            <div className="skeleton-card animate-pulse bg-white rounded-2xl h-32" />
          </div>
        </div>
      ) : (
        <>
          {/* Main Financial & Resident KPIs */}
          <div className="kpi-grid">
            <KPICard
              title="Rooms Registered"
              value={stats.rooms}
              percentage={`${stats.floors || 0} Floors configured`}
              color="#2563EB"
              icon={<Building2 size={24} />}
            />

            <KPICard
              title="Active Residents"
              value={stats.students}
              percentage={`Occupancy: ${stats.occupancyRate}%`}
              color="#10B981"
              icon={<Users size={24} />}
            />

            <KPICard
              title="Monthly Income"
              value={`₹${stats.revenue.toLocaleString()}`}
              percentage={`Pending: ₹${stats.pendingRent.toLocaleString()}`}
              color="#8B5CF6"
              icon={<IndianRupee size={24} />}
            />

            <KPICard
              title="Net Profit"
              value={`₹${stats.profit.toLocaleString()}`}
              percentage={`Expenses: ₹${stats.expenses.toLocaleString()}`}
              color={stats.profit >= 0 ? "#10B981" : "#EF4444"}
              icon={<Activity size={24} />}
            />
          </div>

          {/* Live ERP Operations Monitor (Additional Widgets) */}
          <div className="bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xs rounded-[22px] p-6 mb-6">
            <h3 className="text-base font-bold text-[var(--text-primary)] mb-5 flex items-center gap-2">
              <Activity className="text-blue-500" size={18} />
              <span>YVR Real-Time Operations Monitor</span>
            </h3>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              <div className="p-4 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-[16px] text-center">
                <span className="text-[10px] text-[var(--text-muted)] font-extrabold uppercase block mb-1">Total Buildings</span>
                <span className="text-lg font-bold text-[var(--text-primary)]">{stats.buildings}</span>
              </div>
              
              <div className="p-4 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-[16px] text-center">
                <span className="text-[10px] text-[var(--text-muted)] font-extrabold uppercase block mb-1">Total Floors</span>
                <span className="text-lg font-bold text-[var(--text-primary)]">{stats.floors}</span>
              </div>

              <div className="p-4 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-[16px] text-center">
                <span className="text-[10px] text-[var(--text-muted)] font-extrabold uppercase block mb-1">Total Beds</span>
                <span className="text-lg font-bold text-[var(--text-primary)]">{stats.beds}</span>
              </div>

              <div className="p-4 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-[16px] text-center">
                <span className="text-[10px] text-[var(--text-muted)] font-extrabold uppercase block mb-1">Occupied Beds</span>
                <span className="text-lg font-bold text-blue-600 dark:text-blue-400">{stats.occupiedBeds}</span>
              </div>

              <div className="p-4 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-[16px] text-center">
                <span className="text-[10px] text-[var(--text-muted)] font-extrabold uppercase block mb-1">Vacant Beds</span>
                <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{stats.vacantBeds}</span>
              </div>

              <div className="p-4 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-[16px] text-center">
                <span className="text-[10px] text-[var(--text-muted)] font-extrabold uppercase block mb-1">Today's Collection</span>
                <span className="text-sm font-bold text-[var(--text-primary)]">₹{stats.todayCollection.toLocaleString()}</span>
              </div>

              <div className="p-4 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-[16px] text-center">
                <span className="text-[10px] text-[var(--text-muted)] font-extrabold uppercase block mb-1">Active Staff</span>
                <span className="text-lg font-bold text-[var(--text-primary)]">{stats.staff} staff</span>
              </div>

              <div className="p-4 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-[16px] text-center">
                <span className="text-[10px] text-[var(--text-muted)] font-extrabold uppercase block mb-1">Visitors Today</span>
                <span className="text-lg font-bold text-[var(--text-primary)]">{stats.visitors}</span>
              </div>

              <div className="p-4 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-[16px] text-center">
                <span className="text-[10px] text-[var(--text-muted)] font-extrabold uppercase block mb-1">Pending Tickets</span>
                <span className="text-lg font-bold text-rose-600">{stats.complaints}</span>
              </div>

              <div className="p-4 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-[16px] text-center">
                <span className="text-[10px] text-[var(--text-muted)] font-extrabold uppercase block mb-1">Stock Alerts</span>
                <span className={`text-lg font-bold ${stats.inventoryAlerts > 0 ? "text-amber-600 dark:text-amber-500 animate-pulse" : "text-[var(--text-primary)]"}`}>
                  {stats.inventoryAlerts} low
                </span>
              </div>

              <div className="p-4 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-[16px] text-center">
                <span className="text-[10px] text-[var(--text-muted)] font-extrabold uppercase block mb-1">Today's Menu</span>
                <span className="text-lg font-bold text-[var(--text-primary)]">{stats.todayFoodMenu} items</span>
              </div>

              <div className="p-4 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-[16px] text-center">
                <span className="text-[10px] text-[var(--text-muted)] font-extrabold uppercase block mb-1">Active Facilities</span>
                <span className="text-lg font-bold text-[var(--text-primary)]">{stats.facilitiesCount}</span>
              </div>
            </div>
          </div>

          {/* Charts Layout */}
          <div className="chart-grid">
            <RevenueChart data={monthlyRevenue} />
            <OccupancyChart occupied={stats.students} vacant={stats.vacantBeds} />
          </div>

          {/* Bottom Grid Widgets */}
          <div className="bottom-grid">
            <RecentActivity activities={activities} />
            <PendingRent items={pendingRents} onCollect={handleCollectRentItem} />
            <QuickActions onAction={handleQuickAction} />
          </div>
        </>
      )}

      {/* Modals for Quick Actions */}
      {showStudentForm && (
        <StudentForm
          onSave={handleSaveStudent}
          onClose={() => setShowStudentForm(false)}
        />
      )}

      {showRentForm && (
        <RentForm
          onSave={handleSaveRent}
          onClose={() => setShowRentForm(false)}
        />
      )}

      {showExpenseForm && (
        <ExpenseForm
          onSave={handleSaveExpense}
          onClose={() => setShowExpenseForm(false)}
        />
      )}

      {showBuildingForm && (
        <BuildingForm
          onSave={handleSaveBuilding}
          onClose={() => setShowBuildingForm(false)}
        />
      )}
    </div>
  );
}

export default Dashboard;