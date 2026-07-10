import React, { useEffect, useState } from "react";
import { useBuilding } from "../../context/BuildingContext";
import { getFoodMenu, addFoodMenuItem, updateFoodMenuItem, deleteFoodMenuItem } from "../../services/foodService";
import { getFoodReviewsByBuilding, getDailyMealSummary, saveDailyMealSummary } from "../../services/reviewService";
import { generateMealAISummary } from "../../services/geminiService";
import FoodForm from "../../components/FoodForm";
import { 
  Plus, Edit2, Trash2, Calendar, Coffee, BarChart3, MessageSquare, 
  Sparkles, ListFilter, ClipboardList, RefreshCw, Star, Info, AlertCircle 
} from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import {
  PieChart, Pie, Cell, BarChart, Bar, LineChart, Line, XAxis, YAxis,
  Tooltip, Legend, ResponsiveContainer, CartesianGrid
} from "recharts";
import "../Complaints/Complaints.css"; // Reuse premium badge styles

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const COLORS = ["#10B981", "#3B82F6", "#8B5CF6", "#F59E0B", "#EF4444"];

function Food() {
  const { selectedBuilding } = useBuilding();

  // Navigation Tabs: "menu" | "analytics" | "ai" | "log"
  const [activeTab, setActiveTab] = useState("menu");

  // Menu State
  const [menu, setMenu] = useState([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [selectedDayTab, setSelectedDayTab] = useState("Monday");
  const [mealFilter, setMealFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemToDelete, setItemToDelete] = useState(null);

  // Reviews State
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewFilterMeal, setReviewFilterMeal] = useState("");
  const [reviewFilterRating, setReviewFilterRating] = useState("");
  const [reviewFilterDate, setReviewFilterDate] = useState("all");

  // AI Summary State
  const [summaryDate, setSummaryDate] = useState(new Date().toISOString().split("T")[0]);
  const [summaries, setSummaries] = useState({
    Breakfast: null,
    Lunch: null,
    Dinner: null
  });
  const [summariesLoading, setSummariesLoading] = useState(false);

  // Load Menu Data
  const loadMenuData = async () => {
    if (!selectedBuilding) return;
    setMenuLoading(true);
    try {
      const data = await getFoodMenu();
      const filtered = data.filter((item) => item.building === selectedBuilding.name);
      setMenu(filtered);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load food menu");
    } finally {
      setMenuLoading(false);
    }
  };

  // Load Reviews Data
  const loadReviewsData = async () => {
    if (!selectedBuilding) return;
    setReviewsLoading(true);
    try {
      const reviewsList = await getFoodReviewsByBuilding(selectedBuilding.name);
      setReviews(reviewsList);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load reviews");
    } finally {
      setReviewsLoading(false);
    }
  };

  // Load AI summaries for selected date
  const loadAISummaries = async (targetDate) => {
    if (!selectedBuilding) return;
    setSummariesLoading(true);
    try {
      const bName = selectedBuilding.name;
      const bRes = await getDailyMealSummary(targetDate, bName, "Breakfast");
      const lRes = await getDailyMealSummary(targetDate, bName, "Lunch");
      const dRes = await getDailyMealSummary(targetDate, bName, "Dinner");

      setSummaries({
        Breakfast: bRes,
        Lunch: lRes,
        Dinner: dRes
      });
    } catch (err) {
      console.error(err);
      toast.error("Failed to load daily summaries");
    } finally {
      setSummariesLoading(false);
    }
  };

  useEffect(() => {
    if (selectedBuilding) {
      loadMenuData();
      loadReviewsData();
      loadAISummaries(summaryDate);
    }
  }, [selectedBuilding]);

  // Handle Generate AI Summaries
  const handleGenerateAISummaries = async () => {
    if (!selectedBuilding) return;
    setSummariesLoading(true);
    try {
      const bName = selectedBuilding.name;
      // Filter reviews of selectedDate
      const dayReviews = reviews.filter(r => r.timestamp && r.timestamp.startsWith(summaryDate));
      
      const meals = ["Breakfast", "Lunch", "Dinner"];
      const newSummaries = { ...summaries };

      for (const meal of meals) {
        const mealReviews = dayReviews.filter(r => r.mealType === meal);
        // Generate summary
        const summary = await generateMealAISummary(mealReviews, meal);
        // Save to firestore
        await saveDailyMealSummary(summaryDate, bName, meal, summary);
        newSummaries[meal] = summary;
      }
      
      setSummaries(newSummaries);
      toast.success("AI Summaries generated successfully!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to generate AI food summaries");
    } finally {
      setSummariesLoading(false);
    }
  };

  const handleSaveMenuItem = async (formData) => {
    try {
      if (editingItem) {
        await updateFoodMenuItem(editingItem.id, {
          ...formData,
          building: selectedBuilding.name,
        });
        toast.success("Food menu item updated!");
      } else {
        await addFoodMenuItem({
          ...formData,
          building: selectedBuilding.name,
        });
        toast.success("Food menu item added!");
      }
      setShowForm(false);
      setEditingItem(null);
      await loadMenuData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to save food menu item");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!itemToDelete) return;
    try {
      await deleteFoodMenuItem(itemToDelete.id);
      toast.success("Food menu item deleted!");
      setItemToDelete(null);
      await loadMenuData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete food item");
    }
  };

  // Menu filter
  const filteredMeals = menu.filter((item) => {
    const matchesDay = item.day === selectedDayTab;
    const matchesMeal = mealFilter ? item.mealType === mealFilter : true;
    return matchesDay && matchesMeal;
  });

  // KPI Calculations for Reviews
  const getReviewStats = () => {
    const todayStr = new Date().toISOString().split("T")[0];
    
    // Reviews Today
    const todayReviews = reviews.filter(r => r.timestamp && r.timestamp.startsWith(todayStr));
    const totalToday = todayReviews.length;
    const breakfastToday = todayReviews.filter(r => r.mealType === "Breakfast").length;
    const lunchToday = todayReviews.filter(r => r.mealType === "Lunch").length;
    const dinnerToday = todayReviews.filter(r => r.mealType === "Dinner").length;

    // Averages
    const totalReviews = reviews.length;
    const sumRatings = reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0);
    const avgRating = totalReviews > 0 ? (sumRatings / totalReviews).toFixed(1) : "0.0";

    // Satisfaction % (4 & 5 stars / total reviews)
    const satisfied = reviews.filter(r => Number(r.rating) >= 4).length;
    const satisfactionPct = totalReviews > 0 ? Math.round((satisfied / totalReviews) * 100) : 0;

    return {
      totalToday,
      breakfastToday,
      lunchToday,
      dinnerToday,
      avgRating,
      satisfactionPct
    };
  };

  const stats = getReviewStats();

  // Aggregate Chart Data
  const getChartData = () => {
    // 1. Rating Distribution (Pie Chart)
    const dist = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach(r => {
      const rate = Number(r.rating);
      if (dist[rate] !== undefined) dist[rate]++;
    });

    const pieData = [
      { name: "5 Stars", value: dist[5] },
      { name: "4 Stars", value: dist[4] },
      { name: "3 Stars", value: dist[3] },
      { name: "2 Stars", value: dist[2] },
      { name: "1 Star", value: dist[1] }
    ].filter(item => item.value > 0);

    // 2. Meal average ratings comparison (Bar Chart)
    const meals = {
      Breakfast: { sum: 0, count: 0 },
      Lunch: { sum: 0, count: 0 },
      Dinner: { sum: 0, count: 0 }
    };
    reviews.forEach(r => {
      if (meals[r.mealType]) {
        meals[r.mealType].sum += Number(r.rating);
        meals[r.mealType].count++;
      }
    });

    const barData = Object.entries(meals).map(([name, data]) => ({
      name,
      rating: data.count > 0 ? parseFloat((data.sum / data.count).toFixed(2)) : 0
    }));

    // 3. Weekly trend (last 7 days average ratings)
    const weeklyDataMap = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];
      const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      weeklyDataMap[dateStr] = { label, sum: 0, count: 0 };
    }

    reviews.forEach(r => {
      if (r.timestamp) {
        const dStr = r.timestamp.split("T")[0];
        if (weeklyDataMap[dStr]) {
          weeklyDataMap[dStr].sum += Number(r.rating);
          weeklyDataMap[dStr].count++;
        }
      }
    });

    const weeklyTrendData = Object.entries(weeklyDataMap).map(([dateStr, data]) => ({
      date: data.label,
      rating: data.count > 0 ? parseFloat((data.sum / data.count).toFixed(2)) : null
    }));

    // 4. Monthly Trend
    const monthlyDataMap = {};
    reviews.forEach(r => {
      if (r.timestamp) {
        const monthStr = r.timestamp.slice(0, 7); // YYYY-MM
        const label = new Date(r.timestamp).toLocaleDateString("en-US", { month: "short", year: "2-digit" });
        if (!monthlyDataMap[monthStr]) {
          monthlyDataMap[monthStr] = { label, sum: 0, count: 0 };
        }
        monthlyDataMap[monthStr].sum += Number(r.rating);
        monthlyDataMap[monthStr].count++;
      }
    });

    const monthlyTrendData = Object.entries(monthlyDataMap)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([monthStr, data]) => ({
        month: data.label,
        rating: data.count > 0 ? parseFloat((data.sum / data.count).toFixed(2)) : 0
      }));

    return { pieData, barData, weeklyTrendData, monthlyTrendData };
  };

  const charts = getChartData();

  // Filter Reviews Log
  const getFilteredReviews = () => {
    const today = new Date();
    let startLimit = null;

    if (reviewFilterDate === "today") {
      startLimit = new Date();
      startLimit.setHours(0,0,0,0);
    } else if (reviewFilterDate === "this-week") {
      const first = today.getDate() - today.getDay();
      startLimit = new Date(today.setDate(first));
      startLimit.setHours(0,0,0,0);
    } else if (reviewFilterDate === "this-month") {
      startLimit = new Date(today.getFullYear(), today.getMonth(), 1);
    }

    return reviews.filter(r => {
      const matchesMeal = reviewFilterMeal ? r.mealType === reviewFilterMeal : true;
      const matchesRating = reviewFilterRating ? Number(r.rating) === Number(reviewFilterRating) : true;
      
      let matchesDate = true;
      if (startLimit && r.timestamp) {
        matchesDate = new Date(r.timestamp) >= startLimit;
      }
      
      return matchesMeal && matchesRating && matchesDate;
    });
  };

  const filteredReviews = getFilteredReviews();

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
          <h2>Food & Mess Management</h2>
          <p className="text-slate-500">Coordinate food menus and monitor anonymous student feedback.</p>
        </div>
        
        {activeTab === "menu" && (
          <button
            className="add-btn flex items-center gap-2"
            onClick={() => {
              setEditingItem(null);
              setShowForm(true);
            }}
          >
            <Plus size={18} />
            <span>Add Menu Item</span>
          </button>
        )}
      </div>

      {/* Tabs list */}
      <div className="flex border-b border-slate-200 mb-6 gap-2">
        <button
          onClick={() => setActiveTab("menu")}
          className={`px-5 py-3 text-sm font-semibold border-none bg-transparent cursor-pointer relative transition-all ${
            activeTab === "menu" ? "text-blue-600 font-bold" : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Weekly Menu
          {activeTab === "menu" && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />}
        </button>
        
        <button
          onClick={() => setActiveTab("analytics")}
          className={`px-5 py-3 text-sm font-semibold border-none bg-transparent cursor-pointer relative transition-all ${
            activeTab === "analytics" ? "text-blue-600 font-bold" : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Reviews & Analytics
          {activeTab === "analytics" && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />}
        </button>

        <button
          onClick={() => setActiveTab("ai")}
          className={`px-5 py-3 text-sm font-semibold border-none bg-transparent cursor-pointer relative transition-all ${
            activeTab === "ai" ? "text-blue-600 font-bold" : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Daily AI Summaries
          {activeTab === "ai" && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />}
        </button>

        <button
          onClick={() => setActiveTab("log")}
          className={`px-5 py-3 text-sm font-semibold border-none bg-transparent cursor-pointer relative transition-all ${
            activeTab === "log" ? "text-blue-600 font-bold" : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Feedback Log
          {activeTab === "log" && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />}
        </button>
      </div>

      {/* Main views rendering */}
      <AnimatePresence mode="wait">
        
        {/* WEEKLY MENU PLANNER TAB */}
        {activeTab === "menu" && (
          <motion.div
            key="menu-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            {/* Weekdays Tab Selector & Meal Filter Row */}
            <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4 mb-8 pb-4 border-b border-slate-200">
              <div className="flex overflow-x-auto gap-2 pb-2 md:pb-0 scrollbar-none">
                {DAYS.map((day) => (
                  <button
                    key={day}
                    onClick={() => setSelectedDayTab(day)}
                    className={`px-4 py-2.5 text-sm font-semibold rounded-xl transition-all border-none cursor-pointer whitespace-nowrap ${
                      selectedDayTab === day
                        ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20"
                        : "bg-white text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>

              <select
                value={mealFilter}
                onChange={(e) => setMealFilter(e.target.value)}
                className="px-4 py-2.5 border border-slate-200 rounded-xl outline-none text-sm font-semibold bg-white text-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">All Meal Types</option>
                <option value="Breakfast">Breakfast</option>
                <option value="Lunch">Lunch</option>
                <option value="Dinner">Dinner</option>
              </select>
            </div>

            {/* Menu Cards List */}
            {menuLoading ? (
              <div className="py-20 text-center">
                <div className="inline-block border-2 border-t-blue-500 border-slate-200 animate-spin rounded-full w-8 h-8 mb-2" />
                <p className="text-slate-500">Loading meals menu...</p>
              </div>
            ) : filteredMeals.length === 0 ? (
              <div className="empty-state-card text-center py-20 bg-white rounded-2xl shadow-xs border border-slate-100">
                <Coffee size={48} className="mx-auto mb-4 text-slate-400 animate-bounce" />
                <h3 className="text-lg font-bold text-slate-700">No Meals Logged</h3>
                <p className="text-slate-500 mt-2">No menu entries registered for {selectedDayTab} yet.</p>
                <button
                  className="add-btn mt-6 flex items-center gap-2 mx-auto"
                  onClick={() => {
                    setEditingItem({ day: selectedDayTab, mealType: "Breakfast", menuItem: "" });
                    setShowForm(true);
                  }}
                >
                  <Plus size={18} />
                  <span>Add Meal Item</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredMeals.map((item) => (
                  <div key={item.id} className="bg-white rounded-xl shadow-xs border border-slate-100 p-5 flex flex-col justify-between hover:shadow-md transition">
                    <div>
                      <div className="flex justify-between items-center mb-3">
                        <span className="text-xs uppercase font-extrabold tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md">
                          {item.mealType}
                        </span>
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => {
                              setEditingItem(item);
                              setShowForm(true);
                            }}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition border-none bg-transparent cursor-pointer"
                            aria-label="Edit meal"
                          >
                            <Edit2 size={15} />
                          </button>
                          <button
                            onClick={() => setItemToDelete(item)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition border-none bg-transparent cursor-pointer"
                            aria-label="Delete meal"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                      <h3 className="text-lg font-bold text-slate-800 mb-1">{item.menuItem}</h3>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-4 pt-3 border-t border-slate-50">
                      <Calendar size={13} />
                      <span>Repeats every {item.day}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* REVIEWS & ANALYTICS DASHBOARD TAB */}
        {activeTab === "analytics" && (
          <motion.div
            key="analytics-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex flex-col gap-6"
          >
            {/* KPI Cards Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs text-center flex flex-col justify-center">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">Reviews Today</span>
                <span className="text-2xl font-extrabold text-slate-800">{stats.totalToday}</span>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs text-center flex flex-col justify-center">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">Breakfast Reviews</span>
                <span className="text-2xl font-extrabold text-blue-600">{stats.breakfastToday}</span>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs text-center flex flex-col justify-center">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">Lunch Reviews</span>
                <span className="text-2xl font-extrabold text-emerald-600">{stats.lunchToday}</span>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs text-center flex flex-col justify-center">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">Dinner Reviews</span>
                <span className="text-2xl font-extrabold text-violet-600">{stats.dinnerToday}</span>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs text-center flex flex-col justify-center">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">Average Rating</span>
                <span className="text-2xl font-extrabold text-amber-500 flex items-center justify-center gap-1">
                  {stats.avgRating} <Star size={18} fill="#f59e0b" stroke="none" />
                </span>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs text-center flex flex-col justify-center">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">Overall Satisfaction</span>
                <span className="text-2xl font-extrabold text-emerald-600">{stats.satisfactionPct}%</span>
              </div>
            </div>

            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Pie Chart: Rating Distribution */}
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs">
                <h3 className="text-base font-bold text-slate-700 mb-4">Rating Distribution</h3>
                {reviews.length === 0 ? (
                  <div className="h-64 flex items-center justify-center text-slate-400 text-sm">No reviews logged yet.</div>
                ) : (
                  <ResponsiveContainer width="100%" height={260}>
                    <PieChart>
                      <Pie
                        data={charts.pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={85}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {charts.pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => [`${value} Reviews`, "Count"]} />
                      <Legend verticalAlign="bottom" height={36} iconType="circle" />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>

              {/* Bar Chart: Meal Rating Comparison */}
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs">
                <h3 className="text-base font-bold text-slate-700 mb-4">Breakfast vs Lunch vs Dinner Ratings</h3>
                {reviews.length === 0 ? (
                  <div className="h-64 flex items-center justify-center text-slate-400 text-sm">No reviews logged yet.</div>
                ) : (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={charts.barData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} domain={[0, 5]} />
                      <Tooltip formatter={(value) => [`${value} / 5`, "Average Rating"]} />
                      <Bar dataKey="rating" radius={[8, 8, 0, 0]}>
                        {charts.barData.map((entry, idx) => (
                          <Cell 
                            key={`cell-${idx}`} 
                            fill={entry.name === "Breakfast" ? "#3B82F6" : entry.name === "Lunch" ? "#10B981" : "#8B5CF6"} 
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Charts Row 2: Trends */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Line Chart: Weekly Trend */}
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs">
                <h3 className="text-base font-bold text-slate-700 mb-4 font-Outfit">Weekly Average Rating Trend</h3>
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={charts.weeklyTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} domain={[1, 5]} />
                    <Tooltip formatter={(value) => [`${value} Stars`, "Rating"]} />
                    <Line type="monotone" dataKey="rating" stroke="#F59E0B" strokeWidth={3} activeDot={{ r: 6 }} connectNulls />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Line Chart: Monthly Trend */}
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs">
                <h3 className="text-base font-bold text-slate-700 mb-4 font-Outfit">Monthly Average Rating Trend</h3>
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={charts.monthlyTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} domain={[1, 5]} />
                    <Tooltip formatter={(value) => [`${value} Stars`, "Rating"]} />
                    <Line type="monotone" dataKey="rating" stroke="#3B82F6" strokeWidth={3} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

            </div>
          </motion.div>
        )}

        {/* AI MEAL SUMMARIES TAB */}
        {activeTab === "ai" && (
          <motion.div
            key="ai-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex flex-col gap-6"
          >
            {/* Header controls for date selection & run summary */}
            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex flex-wrap gap-4 items-center justify-between">
              <div className="flex items-center gap-3">
                <Calendar size={18} className="text-slate-400" />
                <span className="text-sm font-bold text-slate-700">Select Summary Date:</span>
                <input
                  type="date"
                  value={summaryDate}
                  onChange={(e) => {
                    setSummaryDate(e.target.value);
                    loadAISummaries(e.target.value);
                  }}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg outline-none text-sm font-semibold bg-white text-slate-700"
                />
              </div>
              <button
                disabled={summariesLoading}
                onClick={handleGenerateAISummaries}
                className="add-btn flex items-center gap-2"
                style={{ background: "linear-gradient(135deg, #8b5cf6, #7c3aed)" }}
              >
                {summariesLoading ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    <span>Analyzing Reviews...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    <span>Run AI Daily Summaries</span>
                  </>
                )}
              </button>
            </div>

            {summariesLoading ? (
              <div className="py-20 text-center bg-white rounded-2xl border border-slate-100 shadow-xs">
                <div className="inline-block border-2 border-t-purple-500 border-slate-200 animate-spin rounded-full w-8 h-8 mb-2" />
                <p className="text-slate-500">Generating AI Meal Summaries. Please wait...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Breakfast Summary */}
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex flex-col gap-4">
                  <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                    <h3 className="text-base font-extrabold text-blue-600 flex items-center gap-2">
                      <Coffee size={18} />
                      Breakfast AI Summary
                    </h3>
                  </div>
                  {summaries.Breakfast ? (
                    <div className="flex flex-col gap-4 text-sm leading-relaxed">
                      <div>
                        <strong className="text-emerald-600 font-bold block mb-1">👍 Positive Notes:</strong>
                        <ul className="pl-4 list-disc text-slate-600 flex flex-col gap-1">
                          {summaries.Breakfast.positives.map((p, i) => <li key={i}>{p}</li>)}
                        </ul>
                      </div>
                      <div>
                        <strong className="text-rose-600 font-bold block mb-1">👎 Complaints:</strong>
                        <ul className="pl-4 list-disc text-slate-600 flex flex-col gap-1">
                          {summaries.Breakfast.complaints.map((c, i) => <li key={i}>{c}</li>)}
                        </ul>
                      </div>
                      <div>
                        <strong className="text-blue-600 font-bold block mb-1">💡 Suggestions:</strong>
                        <ul className="pl-4 list-disc text-slate-600 flex flex-col gap-1">
                          {summaries.Breakfast.suggestions.map((s, i) => <li key={i}>{s}</li>)}
                        </ul>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-12 text-slate-400 text-sm">
                      <Info size={32} className="mx-auto text-slate-300 mb-2" />
                      No AI Summary logged for Breakfast on this date. Click Run AI to compile.
                    </div>
                  )}
                </div>

                {/* Lunch Summary */}
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex flex-col gap-4">
                  <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                    <h3 className="text-base font-extrabold text-emerald-600 flex items-center gap-2">
                      <Coffee size={18} />
                      Lunch AI Summary
                    </h3>
                  </div>
                  {summaries.Lunch ? (
                    <div className="flex flex-col gap-4 text-sm leading-relaxed">
                      <div>
                        <strong className="text-emerald-600 font-bold block mb-1">👍 Positive Notes:</strong>
                        <ul className="pl-4 list-disc text-slate-600 flex flex-col gap-1">
                          {summaries.Lunch.positives.map((p, i) => <li key={i}>{p}</li>)}
                        </ul>
                      </div>
                      <div>
                        <strong className="text-rose-600 font-bold block mb-1">👎 Complaints:</strong>
                        <ul className="pl-4 list-disc text-slate-600 flex flex-col gap-1">
                          {summaries.Lunch.complaints.map((c, i) => <li key={i}>{c}</li>)}
                        </ul>
                      </div>
                      <div>
                        <strong className="text-blue-600 font-bold block mb-1">💡 Suggestions:</strong>
                        <ul className="pl-4 list-disc text-slate-600 flex flex-col gap-1">
                          {summaries.Lunch.suggestions.map((s, i) => <li key={i}>{s}</li>)}
                        </ul>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-12 text-slate-400 text-sm">
                      <Info size={32} className="mx-auto text-slate-300 mb-2" />
                      No AI Summary logged for Lunch on this date. Click Run AI to compile.
                    </div>
                  )}
                </div>

                {/* Dinner Summary */}
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex flex-col gap-4">
                  <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                    <h3 className="text-base font-extrabold text-violet-600 flex items-center gap-2">
                      <Coffee size={18} />
                      Dinner AI Summary
                    </h3>
                  </div>
                  {summaries.Dinner ? (
                    <div className="flex flex-col gap-4 text-sm leading-relaxed">
                      <div>
                        <strong className="text-emerald-600 font-bold block mb-1">👍 Positive Notes:</strong>
                        <ul className="pl-4 list-disc text-slate-600 flex flex-col gap-1">
                          {summaries.Dinner.positives.map((p, i) => <li key={i}>{p}</li>)}
                        </ul>
                      </div>
                      <div>
                        <strong className="text-rose-600 font-bold block mb-1">👎 Complaints:</strong>
                        <ul className="pl-4 list-disc text-slate-600 flex flex-col gap-1">
                          {summaries.Dinner.complaints.map((c, i) => <li key={i}>{c}</li>)}
                        </ul>
                      </div>
                      <div>
                        <strong className="text-blue-600 font-bold block mb-1">💡 Suggestions:</strong>
                        <ul className="pl-4 list-disc text-slate-600 flex flex-col gap-1">
                          {summaries.Dinner.suggestions.map((s, i) => <li key={i}>{s}</li>)}
                        </ul>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-12 text-slate-400 text-sm">
                      <Info size={32} className="mx-auto text-slate-300 mb-2" />
                      No AI Summary logged for Dinner on this date. Click Run AI to compile.
                    </div>
                  )}
                </div>

              </div>
            )}
          </motion.div>
        )}

        {/* FEEDBACK LOG TAB */}
        {activeTab === "log" && (
          <motion.div
            key="log-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex flex-col gap-6"
          >
            {/* Filter group */}
            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex flex-wrap gap-4 items-center">
              <div className="flex gap-2 items-center mr-2 text-slate-400">
                <ListFilter size={18} />
                <span className="text-sm font-bold text-slate-700">Filters:</span>
              </div>
              <select
                value={reviewFilterMeal}
                onChange={(e) => setReviewFilterMeal(e.target.value)}
                className="filter-select px-3 py-2 border border-slate-200 rounded-lg outline-none text-sm"
              >
                <option value="">All Meals</option>
                <option value="Breakfast">Breakfast</option>
                <option value="Lunch">Lunch</option>
                <option value="Dinner">Dinner</option>
              </select>

              <select
                value={reviewFilterRating}
                onChange={(e) => setReviewFilterRating(e.target.value)}
                className="filter-select px-3 py-2 border border-slate-200 rounded-lg outline-none text-sm"
              >
                <option value="">All Ratings</option>
                <option value="5">⭐⭐⭐⭐⭐ 5 Stars</option>
                <option value="4">⭐⭐⭐⭐ 4 Stars</option>
                <option value="3">⭐⭐⭐ 3 Stars</option>
                <option value="2">⭐⭐ 2 Stars</option>
                <option value="1">⭐ 1 Star</option>
              </select>

              <select
                value={reviewFilterDate}
                onChange={(e) => setReviewFilterDate(e.target.value)}
                className="filter-select px-3 py-2 border border-slate-200 rounded-lg outline-none text-sm"
              >
                <option value="all">All Dates</option>
                <option value="today">Today</option>
                <option value="this-week">This Week</option>
                <option value="this-month">This Month</option>
              </select>

              <div className="ml-auto text-xs font-semibold text-slate-400 bg-slate-100 px-2 py-1 rounded">
                Showing {filteredReviews.length} records
              </div>
            </div>

            {/* Reviews List */}
            {reviewsLoading ? (
              <div className="py-20 text-center">
                <div className="inline-block border-2 border-t-blue-500 border-slate-200 animate-spin rounded-full w-8 h-8 mb-2" />
                <p className="text-slate-500">Loading reviews...</p>
              </div>
            ) : filteredReviews.length === 0 ? (
              <div className="bg-white p-12 text-center rounded-2xl border border-slate-100 shadow-xs">
                <AlertCircle size={44} className="mx-auto text-slate-300 mb-2" />
                <h3 className="text-base font-bold text-slate-700">No Anonymous Reviews Found</h3>
                <p className="text-sm text-slate-400 mt-1">No feedback entries fit the selected criteria.</p>
              </div>
            ) : (
              <div className="table-responsive bg-white rounded-xl shadow-xs border border-slate-100 overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 text-xs font-semibold uppercase border-b border-slate-100">
                      <th className="p-4">Meal</th>
                      <th className="p-4">Rating</th>
                      <th className="p-4">Comment</th>
                      <th className="p-4">Suggestions</th>
                      <th className="p-4">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredReviews.map((rev) => (
                      <tr key={rev.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition">
                        <td className="p-4">
                          <span className={`badge ${
                            rev.mealType === "Breakfast" ? "badge-info" : rev.mealType === "Lunch" ? "badge-success" : "badge-warning"
                          }`}>
                            {rev.mealType}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex gap-0.5 text-amber-500">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star 
                                key={s} 
                                size={14} 
                                fill={s <= Number(rev.rating) ? "#f59e0b" : "none"} 
                                stroke={s <= Number(rev.rating) ? "#f59e0b" : "#cbd5e1"} 
                              />
                            ))}
                          </div>
                        </td>
                        <td className="p-4 text-slate-700 text-sm max-w-xs truncate" title={rev.comment}>
                          {rev.comment || <span className="text-slate-300 italic">None</span>}
                        </td>
                        <td className="p-4 text-slate-700 text-sm max-w-xs truncate" title={rev.suggestion}>
                          {rev.suggestion || <span className="text-slate-300 italic">None</span>}
                        </td>
                        <td className="p-4 text-slate-400 text-xs">
                          {rev.timestamp ? new Date(rev.timestamp).toLocaleString() : "N/A"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </motion.div>
        )}

      </AnimatePresence>

      {/* Food menu item form modal */}
      {showForm && (
        <FoodForm
          onSave={handleSaveMenuItem}
          onClose={() => {
            setShowForm(false);
            setEditingItem(null);
          }}
          initialData={editingItem || { day: selectedDayTab, mealType: "Breakfast", menuItem: "" }}
        />
      )}

      {/* Delete confirmation modal */}
      {itemToDelete && (
        <div className="confirm-overlay z-50">
          <div className="confirm-modal max-w-sm w-full p-6 bg-white rounded-2xl shadow-xl border border-slate-100 text-center">
            <h3 className="text-lg font-bold text-slate-800">Confirm Deletion</h3>
            <p className="text-slate-500 mt-2 mb-6">
              Are you sure you want to delete this food item from the menu?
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

export default Food;
