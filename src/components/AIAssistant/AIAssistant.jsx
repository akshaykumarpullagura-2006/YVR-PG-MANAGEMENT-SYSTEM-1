import React, { useState, useEffect, useRef } from "react";
import { Sparkles, X, Send, Bot, User, HelpCircle, Loader2 } from "lucide-react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../../firebase/firebaseConfig";
import { useBuilding } from "../../context/BuildingContext";
import "./AIAssistant.css";

function AIAssistant() {
  const { selectedBuilding } = useBuilding();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: "ai",
      text: "Hello Akshay! I'm your YVR operational assistant. I can query live PG records, count vacancies, check rent statuses, or summarize complaints. Ask me anything!",
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!inputValue.trim()) return;

    const userText = inputValue;
    setMessages((prev) => [
      ...prev,
      {
        sender: "user",
        text: userText,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
    setInputValue("");
    setLoading(true);

    try {
      // Fetch database collections to answer context-aware questions
      const [studSnap, roomSnap, bedSnap, compSnap, rentSnap, expSnap] = await Promise.all([
        getDocs(collection(db, "students")),
        getDocs(collection(db, "rooms")),
        getDocs(collection(db, "beds")),
        getDocs(collection(db, "complaints")),
        getDocs(collection(db, "rent")),
        getDocs(collection(db, "expenses")),
      ]);

      const students = studSnap.docs.map((d) => d.data());
      const rooms = roomSnap.docs.map((d) => d.data());
      const beds = bedSnap.docs.map((d) => d.data());
      const complaints = compSnap.docs.map((d) => d.data());
      const rents = rentSnap.docs.map((d) => d.data());
      const expenses = expSnap.docs.map((d) => d.data());

      // Filter by current building
      const bName = selectedBuilding?.name || "";
      const bStudents = students.filter((s) => s.building === bName);
      const bRooms = rooms.filter((r) => r.building === bName);
      const bBeds = beds.filter((b) => b.building === bName);
      const bComplaints = complaints.filter((c) => c.building === bName);
      const bRents = rents.filter((r) => r.building === bName);
      const bExpenses = expenses.filter((e) => e.building === bName);

      const query = userText.toLowerCase();
      let reply = "";

      // Smart routing of queries
      if (query.includes("student") || query.includes("resident") || query.includes("occupant")) {
        const activeCount = bStudents.filter((s) => s.status === "Active").length;
        const leftCount = bStudents.filter((s) => s.status === "Left").length;
        reply = `In ${bName}, there are currently **${activeCount} active residents** checked in. We also have a history of **${leftCount} ex-students** in our database.`;
      } 
      else if (query.includes("complaint") || query.includes("issue") || query.includes("ticket")) {
        const pending = bComplaints.filter((c) => c.status !== "Resolved");
        if (pending.length === 0) {
          reply = `Great news! There are **no pending complaints** for ${bName}. All logged tickets are resolved.`;
        } else {
          reply = `There are **${pending.length} unresolved complaints** in ${bName}:\n` + 
            pending.map((c, i) => `${i + 1}. **${c.title}** (Room ${c.roomNumber || "N/A"}) - Status: *${c.status}*`).join("\n");
        }
      } 
      else if (query.includes("vacancy") || query.includes("vacant") || query.includes("available")) {
        const totalBeds = bRooms.reduce((sum, r) => sum + Number(r.beds || 0), 0);
        const activeResidents = bStudents.filter((s) => s.status === "Active").length;
        const vacantCount = Math.max(0, totalBeds - activeResidents);
        const availableList = bBeds.filter((b) => b.status === "Available");
        
        reply = `Current vacancy stats for ${bName}:\n` +
          `• Total beds configured: **${totalBeds}**\n` +
          `• Occupied beds: **${activeResidents}**\n` +
          `• Vacant beds: **${vacantCount}**\n` +
          `We have live vacancies in the following beds: ` + 
          (availableList.length > 0 ? availableList.map((b) => `Room ${b.roomNumber} (Bed ${b.bedNumber})`).slice(0, 5).join(", ") + "..." : "None");
      } 
      else if (query.includes("rent") || query.includes("revenue") || query.includes("finance") || query.includes("profit")) {
        let rev = 0;
        let pending = 0;
        bRents.forEach((r) => {
          if (r.status === "Paid") rev += Number(r.amount || 0);
          else if (r.status === "Pending") pending += Number(r.amount || 0);
        });
        let expTotal = bExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
        let profit = rev - expTotal;

        reply = `Financial summary for **${bName}**:\n` +
          `• Total collected rent (revenue): **₹${rev.toLocaleString()}**\n` +
          `• Pending collection: **₹${pending.toLocaleString()}**\n` +
          `• Operational expenses: **₹${expTotal.toLocaleString()}**\n` +
          `• Net Profit: **₹${profit.toLocaleString()}**`;
      } 
      else if (query.includes("room")) {
        reply = `**${bName}** has **${bRooms.length} rooms** registered. Types include AC and Non-AC. You can configure and view occupants directly under the Rooms tab.`;
      }
      else if (query.includes("help") || query.includes("what can you")) {
        reply = `You can ask me questions like:\n` +
          `1. "How many students live here?"\n` +
          `2. "Show me any pending complaints"\n` +
          `3. "What is our current vacancy count?"\n` +
          `4. "Give me a finance and rent report"`;
      }
      else {
        reply = `I processed your request, Akshay. For operational details of **${bName}**, you can use the sidebar navigation or query specifically about residents, complaints, finances, or vacancy status. How else can I assist you?`;
      }

      // Add delay for realism
      setTimeout(() => {
        setMessages((prev) => [
          ...prev,
          {
            sender: "ai",
            text: reply,
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          },
        ]);
        setLoading(false);
      }, 600);

    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: "Sorry, I had trouble querying the database collections. Please check your Firestore rules or connection status.",
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
      setLoading(false);
    }
  };

  return (
    <div className="ai-assistant-wrapper">
      {/* Floating Toggle Icon */}
      <button 
        className={`floating-chat-btn ${isOpen ? "open" : ""}`}
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Ask Assistant"
      >
        {isOpen ? <X size={22} /> : <Sparkles size={22} className="animate-pulse" />}
      </button>

      {/* Slide-in Card Drawer */}
      {isOpen && (
        <div className="ai-chat-drawer bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xl rounded-2xl flex flex-col overflow-hidden">
          {/* Drawer Header */}
          <div className="drawer-header bg-blue-600 text-white p-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot size={20} />
              <div>
                <h4 className="font-bold text-sm leading-tight">YVR AI Assistant</h4>
                <span className="text-[10px] text-blue-100 flex items-center gap-1 font-bold">
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping" />
                  Live Operational Database
                </span>
              </div>
            </div>
            <button 
              onClick={() => setIsOpen(false)}
              className="bg-transparent border-none text-white hover:text-blue-100 cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>

          {/* Quick FAQ info */}
          <div className="bg-slate-50 dark:bg-slate-700/50 px-4 py-2 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center text-xs text-slate-500 dark:text-slate-300">
            <div className="flex items-center gap-1">
              <HelpCircle size={14} />
              <span>Ask about residents, complaints, or vacancy</span>
            </div>
          </div>

          {/* Message List */}
          <div className="chat-messages p-4 flex-1 overflow-y-auto flex flex-col gap-3">
            {messages.map((msg, idx) => (
              <div 
                key={idx}
                className={`flex gap-2 max-w-[85%] ${msg.sender === "user" ? "self-end flex-row-reverse" : "self-start"}`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                  msg.sender === "user" ? "bg-blue-100 text-blue-600" : "bg-slate-100 dark:bg-slate-700 text-slate-500"
                }`}>
                  {msg.sender === "user" ? <User size={14} /> : <Bot size={14} />}
                </div>
                <div className={`p-3 rounded-2xl text-xs leading-relaxed ${
                  msg.sender === "user" 
                    ? "bg-blue-600 text-white rounded-tr-none font-medium" 
                    : "bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-200 rounded-tl-none font-normal"
                }`}>
                  {/* Handle line breaks and markdown format */}
                  {msg.text.split("\n").map((line, lIdx) => (
                    <p key={lIdx} className="mb-1 last:mb-0">
                      {line.replace(/\*\*(.*?)\*\*/g, "$1")}
                    </p>
                  ))}
                  <span className={`text-[9px] block text-right mt-1.5 ${msg.sender === "user" ? "text-blue-200" : "text-slate-400"}`}>
                    {msg.time}
                  </span>
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex gap-2 self-start max-w-[85%] items-center">
                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-500 flex items-center justify-center">
                  <Loader2 size={14} className="animate-spin" />
                </div>
                <span className="text-xs text-slate-400">Querying database...</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Chat Form Footer */}
          <form onSubmit={handleSend} className="chat-footer p-3 border-t border-slate-100 dark:border-slate-700 flex gap-2 bg-slate-50 dark:bg-slate-800">
            <input 
              type="text"
              placeholder="Ask about live records..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              disabled={loading}
              className="flex-1 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3.5 py-2 text-xs outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
            <button 
              type="submit"
              disabled={!inputValue.trim() || loading}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl border-none cursor-pointer disabled:opacity-50 transition flex items-center justify-center shadow-md shadow-blue-600/10"
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default AIAssistant;
