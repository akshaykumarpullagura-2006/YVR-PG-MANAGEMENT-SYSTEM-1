import React, { useEffect, useState } from "react";
import { useBuilding } from "../../context/BuildingContext";
import { getBuildingNames, getBuildings } from "../../services/buildingService";
import { getRoomsByBuilding } from "../../services/roomService";
import { getBeds } from "../../services/bedService";
import { addStudent } from "../../services/studentService";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Building2, 
  Layers, 
  DoorOpen, 
  Bed, 
  User, 
  FileText, 
  CheckCircle, 
  ChevronRight, 
  ChevronLeft, 
  PlusCircle, 
  Info,
  Calendar,
  MessageSquare
} from "lucide-react";
import { sendWhatsAppMessage, generateWelcomeMessage } from "../../utils/communication";
import "./Admissions.css";

const STEPS = [
  { id: "placement", name: "Room Placement", icon: Bed },
  { id: "details", name: "Resident Details", icon: User },
  { id: "documents", name: "KYC Documents", icon: FileText },
  { id: "confirm", name: "Confirmation", icon: CheckCircle },
];

function Admissions() {
  const { selectedBuilding } = useBuilding();

  const [stepIndex, setStepIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [buildings, setBuildings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [availableBeds, setAvailableBeds] = useState([]);

  // Wizard state
  const [form, setForm] = useState({
    building: selectedBuilding ? selectedBuilding.name : "",
    floor: "",
    room: "",
    bedNumber: "",
    name: "",
    phone: "",
    email: "",
    aadhaar: "",
    joiningDate: new Date().toISOString().split("T")[0],
    docType: "Aadhaar",
    docName: "",
    rent: ""
  });

  // Keep building updated with global switcher
  useEffect(() => {
    if (selectedBuilding) {
      setForm(prev => ({
        ...prev,
        building: selectedBuilding.name,
        floor: "",
        room: "",
        bedNumber: "",
        rent: ""
      }));
    }
  }, [selectedBuilding]);

  // Load buildings
  useEffect(() => {
    const loadBuildings = async () => {
      try {
        const list = await getBuildingNames();
        setBuildings(list);
      } catch (err) {
        console.error(err);
      }
    };
    loadBuildings();
  }, []);

  // Load rooms when building changes
  useEffect(() => {
    if (form.building) {
      const loadRooms = async () => {
        try {
          const list = await getRoomsByBuilding(form.building);
          setRooms(list);
        } catch (err) {
          console.error(err);
        }
      };
      loadRooms();
    } else {
      setRooms([]);
    }
  }, [form.building]);

  // Load beds when room changes
  useEffect(() => {
    if (form.building && form.room) {
      const loadBeds = async () => {
        try {
          const list = await getBeds();
          const filtered = list.filter(
            (b) => b.building === form.building && b.roomNumber === form.room && b.status === "Available"
          );
          setAvailableBeds(filtered);
        } catch (err) {
          console.error(err);
        }
      };
      loadBeds();
    } else {
      setAvailableBeds([]);
    }
  }, [form.building, form.room]);

  // Floor options list
  const floorOptions = [...new Set(rooms.map(r => String(r.floor)))].sort();
  // Room options filtered by floor
  const roomOptions = rooms.filter(r => String(r.floor) === form.floor);

  const handleFieldChange = (e) => {
    setForm(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setForm(prev => ({
        ...prev,
        docName: file.name
      }));
    }
  };

  const validateStep = () => {
    if (stepIndex === 0) {
      if (!form.building || !form.floor || !form.room || !form.bedNumber) {
        toast.warning("Please complete all room placement selections");
        return false;
      }
    } else if (stepIndex === 1) {
      if (!form.name || !form.phone || !form.email || !form.aadhaar || !form.joiningDate) {
        toast.warning("Please fill all resident profile details");
        return false;
      }
      if (!form.phone.match(/^\+?[0-9]{10,12}$/)) {
        toast.warning("Please enter a valid phone number");
        return false;
      }
    } else if (stepIndex === 2) {
      if (!form.docName) {
        toast.warning("Please upload a mock KYC verification document");
        return false;
      }
    }
    return true;
  };

  const nextStep = () => {
    if (validateStep()) {
      setStepIndex(prev => Math.min(prev + 1, STEPS.length - 1));
    }
  };

  const prevStep = () => {
    setStepIndex(prev => Math.max(prev - 1, 0));
  };

  const handleAdmissionSubmit = async () => {
    setLoading(true);
    try {
      const studentData = {
        name: form.name,
        phone: form.phone,
        email: form.email,
        aadhaar: form.aadhaar,
        building: form.building,
        room: form.room,
        bedNumber: form.bedNumber,
        rent: Number(form.rent),
        joiningDate: form.joiningDate,
        status: "Active",
        docType: form.docType,
        docName: form.docName,
        createdAt: new Date().toISOString()
      };

      await addStudent(studentData);
      
      toast.success("Resident admitted successfully!", {
        action: {
          label: "Send Welcome WhatsApp",
          onClick: () => {
            const msg = generateWelcomeMessage(form.name, form.building, form.room);
            sendWhatsAppMessage(form.phone, msg);
          }
        }
      });

      // Reset Form
      setForm({
        building: selectedBuilding ? selectedBuilding.name : "",
        floor: "",
        room: "",
        bedNumber: "",
        name: "",
        phone: "",
        email: "",
        aadhaar: "",
        joiningDate: new Date().toISOString().split("T")[0],
        docType: "Aadhaar",
        docName: "",
        rent: ""
      });
      setStepIndex(0);

    } catch (err) {
      console.error(err);
      toast.error("Failed to complete student admission workflow");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="crud-page admissions-page"
    >
      <div className="page-header mb-6">
        <div>
          <h2>Resident Admission Portal</h2>
          <p className="text-slate-500">Enterprise-grade admission wizard linking buildings, rooms, and live beds.</p>
        </div>
      </div>

      {/* Progress Wizard Header */}
      <div className="wizard-progress-bar bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[22px] p-6 mb-8 flex justify-between items-center shadow-xs">
        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          const isActive = idx === stepIndex;
          const isCompleted = idx < stepIndex;

          return (
            <React.Fragment key={step.id}>
              <div className="flex items-center gap-3">
                <div 
                  className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm transition ${
                    isActive 
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/20" 
                      : isCompleted 
                      ? "bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400" 
                      : "bg-slate-100 dark:bg-slate-700 text-slate-400"
                  }`}
                >
                  {isCompleted ? <Icon size={18} /> : <Icon size={18} />}
                </div>
                <div className="hidden sm:block">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Step {idx + 1}</span>
                  <span className={`text-sm font-bold ${isActive ? "text-slate-800 dark:text-slate-200" : "text-slate-400"}`}>
                    {step.name}
                  </span>
                </div>
              </div>
              {idx < STEPS.length - 1 && (
                <div className="flex-1 h-0.5 mx-4 bg-slate-100 dark:bg-slate-700" />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Step Panels */}
      <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[22px] p-6 sm:p-8 shadow-xs">
        <AnimatePresence mode="wait">
          <motion.div
            key={stepIndex}
            initial={{ opacity: 0, x: 15 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -15 }}
            transition={{ duration: 0.25 }}
            className="wizard-step-content"
          >
            {/* Step 1: Room Placement */}
            {stepIndex === 0 && (
              <div className="step-panel">
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-6">Select Room & Bed placement</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="flex flex-col gap-5">
                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Building</label>
                      <select 
                        name="building" 
                        value={form.building} 
                        onChange={handleBuildingChange}
                        className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-primary)] text-[var(--text-primary)] px-4 py-3.5 outline-none focus:border-blue-500"
                      >
                        <option value="">Select Building</option>
                        {buildings.map((b) => (
                          <option key={b.id || b.name || b} value={b.name || b}>{b.name || b}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Floor</label>
                      <select 
                        name="floor" 
                        value={form.floor} 
                        onChange={(e) => setForm(prev => ({ ...prev, floor: e.target.value, room: "", bedNumber: "", rent: "" }))}
                        disabled={!form.building}
                        className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-primary)] text-[var(--text-primary)] px-4 py-3.5 outline-none focus:border-blue-500"
                      >
                        <option value="">Select Floor</option>
                        {floorOptions.map((f) => (
                          <option key={f} value={f}>Floor {String(f || "")}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-col gap-5">
                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Room</label>
                      <select 
                        name="room" 
                        value={form.room} 
                        onChange={handleRoomChange}
                        disabled={!form.floor}
                        className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-primary)] text-[var(--text-primary)] px-4 py-3.5 outline-none focus:border-blue-500"
                      >
                        <option value="">Select Room</option>
                        {roomOptions.map((r) => (
                          <option key={r.id} value={r.roomNumber}>Room {String(r.roomNumber || "")} ({r.type})</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Available Beds</label>
                      <select 
                        name="bedNumber" 
                        value={form.bedNumber} 
                        onChange={handleFieldChange}
                        disabled={!form.room}
                        className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-primary)] text-[var(--text-primary)] px-4 py-3.5 outline-none focus:border-blue-500"
                      >
                        <option value="">Select Bed</option>
                        {availableBeds.map((b) => (
                          <option key={b.id} value={b.bedNumber}>Bed {String(b.bedNumber || "")}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {form.rent && (
                  <div className="mt-6 p-4 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-2xl flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Info className="text-blue-500" size={20} />
                      <span className="text-sm font-semibold text-[var(--text-secondary)]">Operational Monthly Rent for Room {form.room}:</span>
                    </div>
                    <span className="text-xl font-bold text-blue-600 dark:text-blue-400">₹{(Number(form.rent) || 0).toLocaleString()}</span>
                  </div>
                )}
              </div>
            )}

            {/* Step 2: Resident Details */}
            {stepIndex === 1 && (
              <div className="step-panel">
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-6">Resident Details & Contacts</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="flex flex-col gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Full Name</label>
                      <input 
                        type="text" 
                        name="name" 
                        placeholder="Ex: John Doe"
                        value={form.name} 
                        onChange={handleFieldChange}
                        className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-primary)] text-[var(--text-primary)] px-4 py-3.5 outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Phone Number</label>
                      <input 
                        type="text" 
                        name="phone" 
                        placeholder="Ex: 9876543210"
                        value={form.phone} 
                        onChange={handleFieldChange}
                        className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-primary)] text-[var(--text-primary)] px-4 py-3.5 outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Email Address</label>
                      <input 
                        type="email" 
                        name="email" 
                        placeholder="Ex: john@gmail.com"
                        value={form.email} 
                        onChange={handleFieldChange}
                        className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-primary)] text-[var(--text-primary)] px-4 py-3.5 outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Aadhaar / ID Proof Number</label>
                      <input 
                        type="text" 
                        name="aadhaar" 
                        placeholder="Ex: 1234 5678 9012"
                        value={form.aadhaar} 
                        onChange={handleFieldChange}
                        className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-primary)] text-[var(--text-primary)] px-4 py-3.5 outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Joining Date</label>
                  <div className="relative">
                    <input 
                      type="date" 
                      name="joiningDate" 
                      value={form.joiningDate} 
                      onChange={handleFieldChange}
                      className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-primary)] text-[var(--text-primary)] px-4 py-3.5 outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: KYC Documents */}
            {stepIndex === 2 && (
              <div className="step-panel">
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-6">KYC Verification Files</h3>
                
                <div className="p-6 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-[22px] flex flex-col gap-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Document Type</label>
                    <select 
                      name="docType" 
                      value={form.docType} 
                      onChange={handleFieldChange}
                      className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-primary)] text-[var(--text-primary)] px-4 py-3.5 outline-none focus:border-blue-500"
                    >
                      <option value="Aadhaar">Aadhaar Card</option>
                      <option value="PAN">PAN Card</option>
                      <option value="Passport">Passport</option>
                      <option value="StudentID">Student ID Card</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Upload File Copy</label>
                    <div className="border-2 border-dashed border-[var(--border-input)] rounded-[16px] p-8 text-center bg-[var(--bg-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition relative">
                      <input 
                        type="file" 
                        onChange={handleFileChange}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <FileText size={40} className="mx-auto text-slate-400 mb-2" />
                      <span className="text-sm text-slate-500 block font-semibold">Click to browse or drag document file</span>
                      <span className="text-xs text-slate-400 block mt-1">Supports PDF, JPG, PNG (Max 5MB)</span>
                    </div>
                    {form.docName && (
                      <div className="mt-3 flex items-center gap-2 text-emerald-600 font-bold text-sm">
                        <CheckCircle size={16} />
                        <span>Mocked Upload File: {form.docName}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Step 4: Final Confirmation */}
            {stepIndex === 3 && (
              <div className="step-panel">
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-6">Review & Finalize Admission</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-[22px] p-6">
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Room details</h4>
                    <div className="flex flex-col gap-2.5">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500">Building:</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{form.building}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500">Floor:</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{form.floor} Floor</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500">Room Number:</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">Room {form.room}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500">Bed Assigned:</span>
                        <span className="font-bold text-blue-600 dark:text-blue-400">Bed {form.bedNumber}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500">Monthly Rent:</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">₹{(Number(form.rent) || 0).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Resident profile</h4>
                    <div className="flex flex-col gap-2.5">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500">Name:</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{form.name}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500">Phone:</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{form.phone}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500">Email:</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200 text-xs max-w-[180px] truncate">{form.email}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500">KYC Verify:</span>
                        <span className="font-bold text-emerald-600 flex items-center gap-1">
                          <CheckCircle size={14} />
                          {form.docType} ({form.docName})
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500">Joining Date:</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{form.joiningDate}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 p-4 bg-emerald-50 dark:bg-emerald-950/10 border border-emerald-100 dark:border-emerald-900/30 rounded-2xl text-center">
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                    Saving this form will automatically occupy the selected Bed and log the admission activity!
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Wizard Controls */}
        <div className="flex justify-between mt-8 border-t border-slate-100 dark:border-slate-700/60 pt-6">
          <button
            onClick={prevStep}
            disabled={stepIndex === 0 || loading}
            className="flex items-center gap-2 px-5 py-2.5 border border-slate-200 dark:border-slate-600 rounded-xl font-bold hover:bg-slate-50 text-slate-600 disabled:opacity-50 cursor-pointer bg-white"
          >
            <ChevronLeft size={18} />
            <span>Back</span>
          </button>

          {stepIndex < STEPS.length - 1 ? (
            <button
              onClick={nextStep}
              className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold cursor-pointer border-none shadow-md shadow-blue-600/10"
            >
              <span>Continue</span>
              <ChevronRight size={18} />
            </button>
          ) : (
            <button
              onClick={handleAdmissionSubmit}
              disabled={loading}
              className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold cursor-pointer border-none shadow-md shadow-emerald-600/10 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-t-transparent border-white animate-spin rounded-full" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <CheckCircle size={18} />
                  <span>Submit Admission</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );

  function handleBuildingChange(e) {
    const name = e.target.value;
    setForm(prev => ({
      ...prev,
      building: name,
      floor: "",
      room: "",
      bedNumber: "",
      rent: ""
    }));
  }

  function handleRoomChange(e) {
    const num = e.target.value;
    const selectedRoom = rooms.find(r => r.roomNumber === num);
    setForm(prev => ({
      ...prev,
      room: num,
      bedNumber: "",
      rent: selectedRoom ? selectedRoom.rent : ""
    }));
  }
}

export default Admissions;
