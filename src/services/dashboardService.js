import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";

export async function getDashboardStats(buildingName) {
  try {
    const [
      buildingsSnap,
      roomsSnap,
      bedsSnap,
      studentsSnap,
      rentSnap,
      expensesSnap,
      complaintsSnap,
      inventorySnap,
      staffSnap,
      visitorSnap,
      foodSnap,
      facilitiesSnap,
      activitySnap,
    ] = await Promise.all([
      getDocs(collection(db, "buildings")),
      getDocs(collection(db, "rooms")),
      getDocs(collection(db, "beds")),
      getDocs(collection(db, "students")),
      getDocs(collection(db, "rent")),
      getDocs(collection(db, "expenses")),
      getDocs(collection(db, "complaints")),
      getDocs(collection(db, "inventory")),
      getDocs(collection(db, "staff")),
      getDocs(collection(db, "visitors")),
      getDocs(collection(db, "food")),
      getDocs(collection(db, "floor_facilities")),
      getDocs(collection(db, "activity_logs")),
    ]);

    const buildings = buildingsSnap.docs.map(doc => doc.data());
    const rooms = roomsSnap.docs.map(doc => doc.data());
    const beds = bedsSnap.docs.map(doc => doc.data());
    const students = studentsSnap.docs.map(doc => doc.data());
    const rents = rentSnap.docs.map(doc => doc.data());
    const expensesList = expensesSnap.docs.map(doc => doc.data());
    const complaints = complaintsSnap.docs.map(doc => doc.data());
    const inventory = inventorySnap.docs.map(doc => doc.data());
    const staff = staffSnap.docs.map(doc => doc.data());
    const visitors = visitorSnap.docs.map(doc => doc.data());
    const food = foodSnap.docs.map(doc => doc.data());
    const facilities = facilitiesSnap.docs.map(doc => doc.data());

    // Current Date strings
    const todayStr = new Date().toISOString().split("T")[0];
    const currentMonth = new Date().toLocaleString("en-US", { month: "long", year: "numeric" });
    const currentMonthNum = new Date().toISOString().slice(0, 7); // YYYY-MM
    const todayDayName = new Date().toLocaleString("en-US", { weekday: "long" });

    // Filter by buildingName if provided
    let filteredRooms = rooms;
    let filteredBeds = beds;
    let filteredStudents = students;
    let filteredRents = rents;
    let filteredExpenses = expensesList;
    let filteredComplaints = complaints;
    let filteredStaff = staff;
    let filteredVisitors = visitors;
    let filteredFood = food;
    let filteredFacilities = facilities;

    if (buildingName) {
      filteredRooms = rooms.filter(r => r.building === buildingName);
      filteredBeds = beds.filter(b => b.building === buildingName);
      filteredStudents = students.filter(s => s.building === buildingName);
      filteredRents = rents.filter(r => r.building === buildingName);
      filteredExpenses = expensesList.filter(e => e.building === buildingName);
      filteredComplaints = complaints.filter(c => c.building === buildingName);
      filteredStaff = staff.filter(s => s.building === buildingName);
      filteredVisitors = visitors.filter(v => v.building === buildingName);
      filteredFood = food.filter(f => f.building === buildingName);
      filteredFacilities = facilities.filter(f => f.building === buildingName);
    }

    // Calculations
    const activeStudentsCount = filteredStudents.filter(s => s.status === "Active").length;
    const totalBeds = filteredBeds.length || filteredRooms.reduce((sum, r) => sum + Number(r.beds || 0), 0);
    const vacantBeds = Math.max(0, totalBeds - activeStudentsCount);
    const occupancyRate = totalBeds > 0 ? Math.round((activeStudentsCount / totalBeds) * 100) : 0;

    let revenue = 0;
    let pendingRent = 0;
    let todayCollection = 0;
    let monthlyExpenses = 0;

    filteredRents.forEach((rent) => {
      const isThisMonth = rent.month === currentMonth || (rent.paidAt && rent.paidAt.startsWith(currentMonthNum));
      if (rent.status === "Paid" && isThisMonth) {
        revenue += Number(rent.amount || 0);
      } else if (rent.status === "Pending" && isThisMonth) {
        pendingRent += Number(rent.amount || 0);
      }

      if (rent.status === "Paid" && rent.paidAt === todayStr) {
        todayCollection += Number(rent.amount || 0);
      }
    });

    filteredExpenses.forEach((exp) => {
      if (exp.date && exp.date.startsWith(currentMonthNum)) {
        monthlyExpenses += Number(exp.amount || 0);
      }
    });

    // Counts
    const totalBuildings = buildingsSnap.size;
    const totalFloors = buildingName 
      ? (buildings.find(b => b.name === buildingName)?.floors || 0)
      : buildings.reduce((sum, b) => sum + Number(b.floors || 0), 0);

    const visitorsToday = filteredVisitors.filter(v => v.date === todayStr).length;
    const pendingComplaints = filteredComplaints.filter(c => c.status !== "Resolved").length;
    const inventoryAlerts = inventory.filter(i => (!buildingName || i.building === buildingName) && Number(i.quantity || 0) < 5).length;
    const todayFoodItems = filteredFood.filter(f => f.day === todayDayName).length;

    // Floor facilities count
    let facilitiesCount = 0;
    filteredFacilities.forEach(f => {
      if (f.facilities) {
        Object.values(f.facilities).forEach(val => {
          if (val === true) facilitiesCount++;
        });
      }
    });

    // Recent Activities list
    const recentActivitiesList = activitySnap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 10);

    return {
      buildings: totalBuildings,
      floors: totalFloors,
      rooms: filteredRooms.length,
      beds: totalBeds,
      students: activeStudentsCount,
      occupiedBeds: activeStudentsCount,
      vacantBeds,
      occupancyRate,
      revenue,
      pendingRent,
      todayCollection,
      expenses: monthlyExpenses,
      profit: revenue - monthlyExpenses,
      visitors: visitorsToday,
      staff: filteredStaff.length,
      complaints: pendingComplaints,
      inventoryAlerts,
      todayFoodMenu: todayFoodItems,
      facilitiesCount,
      activities: recentActivitiesList,
    };
  } catch (error) {
    console.error("Error generating dashboard stats:", error);
    return {
      buildings: 0,
      floors: 0,
      rooms: 0,
      beds: 0,
      students: 0,
      occupiedBeds: 0,
      vacantBeds: 0,
      occupancyRate: 0,
      revenue: 0,
      pendingRent: 0,
      todayCollection: 0,
      expenses: 0,
      profit: 0,
      visitors: 0,
      staff: 0,
      complaints: 0,
      inventoryAlerts: 0,
      todayFoodMenu: 0,
      facilitiesCount: 0,
      activities: [],
    };
  }
}