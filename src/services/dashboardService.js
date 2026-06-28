import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";

export async function getDashboardStats(buildingName) {
  try {
    const [
      buildingsSnap,
      roomsSnap,
      studentsSnap,
      rentSnap,
      expensesSnap,
      complaintsSnap,
      inventorySnap,
    ] = await Promise.all([
      getDocs(collection(db, "buildings")),
      getDocs(collection(db, "rooms")),
      getDocs(collection(db, "students")),
      getDocs(collection(db, "rent")),
      getDocs(collection(db, "expenses")),
      getDocs(collection(db, "complaints")),
      getDocs(collection(db, "inventory")),
    ]);

    const rooms = roomsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    const students = studentsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    const rents = rentSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    const expensesList = expensesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    const complaints = complaintsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // Filter by buildingName if provided
    let filteredRooms = rooms;
    let filteredStudents = students;
    let filteredRents = rents;
    let filteredExpenses = expensesList;
    let filteredComplaints = complaints;

    if (buildingName) {
      filteredRooms = rooms.filter(r => r.building === buildingName);
      
      // Match active students in this building
      filteredStudents = students.filter(s => s.building === buildingName && s.status === "Active");
      
      // Filter rents for this building (matches building field or student's building)
      filteredRents = rents.filter(r => {
        return r.building === buildingName || 
          students.some(s => s.name === r.student && s.building === buildingName);
      });
      
      // Filter expenses for this building
      filteredExpenses = expensesList.filter(e => e.building === buildingName);

      // Filter complaints
      filteredComplaints = complaints.filter(c => c.building === buildingName);
    }

    // Calculations
    let revenue = 0;
    let pendingRent = 0;
    let expenses = 0;

    filteredRents.forEach((rent) => {
      if (rent.status === "Paid") {
        revenue += Number(rent.amount || 0);
      } else if (rent.status === "Pending") {
        pendingRent += Number(rent.amount || 0);
      }
    });

    filteredExpenses.forEach((expense) => {
      expenses += Number(expense.amount || 0);
    });

    // Capacity stats
    const totalBeds = filteredRooms.reduce((sum, r) => sum + Number(r.beds || 0), 0);
    const activeStudents = filteredStudents.length;
    const vacantBeds = Math.max(0, totalBeds - activeStudents);
    const occupancyRate = totalBeds > 0 ? Math.round((activeStudents / totalBeds) * 100) : 0;

    return {
      buildings: buildingsSnap.size,
      rooms: filteredRooms.length,
      students: activeStudents,
      complaints: filteredComplaints.length,
      inventory: inventorySnap.size,
      revenue,
      expenses,
      pendingRent,
      profit: revenue - expenses,
      totalBeds,
      vacantBeds,
      occupancyRate
    };
  } catch (error) {
    console.error("Error generating dashboard stats:", error);
    return {
      buildings: 0,
      rooms: 0,
      students: 0,
      complaints: 0,
      inventory: 0,
      revenue: 0,
      expenses: 0,
      pendingRent: 0,
      profit: 0,
      totalBeds: 0,
      vacantBeds: 0,
      occupancyRate: 0
    };
  }
}