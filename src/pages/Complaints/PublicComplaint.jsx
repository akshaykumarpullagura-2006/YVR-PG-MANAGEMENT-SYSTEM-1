import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getBuildings } from "../../services/buildingService";
import { getStudents } from "../../services/studentService";
import { addComplaint } from "../../services/complaintService";
import { addMessComplaint, trackComplaints } from "../../services/messComplaintService";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "../../firebase/firebaseConfig";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { 
  CheckCircle2, ClipboardList, AlertCircle, Building2, User, Hash, 
  FileText, Phone, Image as ImageIcon, Search, KeyRound, Clock, 
  MapPin, CheckCircle, ChevronDown, ChevronUp 
} from "lucide-react";
import "./PublicComplaint.css";

const CATEGORIES = ["Food", "Hygiene", "Water", "Staff", "Electricity", "Others"];
const SEVERITIES = ["Low", "Medium", "High"];

function PublicComplaint() {
  const [searchParams] = useSearchParams();
  const initialBuildingParam = searchParams.get("building") || "";

  // Tab State: "file" or "track"
  const [activeTab, setActiveTab] = useState("file");
  // Form Type State: "mess" or "room"
  const [formType, setFormType] = useState("mess");

  const [buildings, setBuildings] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [submittedId, setSubmittedId] = useState("");
  
  // Custom Student Name for room complaints
  const [customStudentName, setCustomStudentName] = useState("");

  // Mess Grievance Form Data
  const [messFormData, setMessFormData] = useState({
    building: initialBuildingParam,
    category: "Food",
    title: "",
    description: "",
    phone: "",
    imageFile: null,
    imageUrl: ""
  });

  // Room Grievance Form Data (Backwards Compatible)
  const [roomFormData, setRoomFormData] = useState({
    studentName: "",
    roomNumber: "",
    building: initialBuildingParam,
    title: "",
    description: "",
    status: "Open",
    severity: "Medium",
    date: new Date().toISOString().split("T")[0],
  });

  // Tracking State
  const [searchQuery, setSearchQuery] = useState("");
  const [trackingComplaintsList, setTrackingComplaintsList] = useState([]);
  const [otpStep, setOtpStep] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [enteredOtp, setEnteredOtp] = useState("");
  const [otpTargetPhone, setOtpTargetPhone] = useState("");
  const [trackingLoaded, setTrackingLoaded] = useState(false);
  const [expandedComplaint, setExpandedComplaint] = useState(null);

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [buildingList, studentList] = await Promise.all([
          getBuildings(),
          getStudents(),
        ]);
        setBuildings(buildingList);
        setStudents(studentList);
        
        if (!initialBuildingParam && buildingList.length > 0) {
          const defaultBuilding = buildingList[0].name;
          setMessFormData(prev => ({ ...prev, building: defaultBuilding }));
          setRoomFormData(prev => ({ ...prev, building: defaultBuilding }));
        }
      } catch (err) {
        console.error("Failed to load initial data:", err);
      }
    };
    fetchInitialData();
  }, [initialBuildingParam]);

  // Image Compression helper
  const compressImageToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target.result;
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d");
          const MAX_WIDTH = 400;
          const MAX_HEIGHT = 400;
          let width = img.width;
          let height = img.height;
          
          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }
          
          canvas.width = width;
          canvas.height = height;
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/jpeg", 0.7));
        };
        img.onerror = (err) => reject(err);
      };
      reader.onerror = (err) => reject(err);
    });
  };

  const uploadImageFile = async (file) => {
    if (!file) return "";
    try {
      // Attempt Firebase storage upload
      const storageRef = ref(storage, `mess_complaints/${Date.now()}_${file.name}`);
      const snapshot = await uploadBytes(storageRef, file);
      return await getDownloadURL(snapshot.ref);
    } catch (err) {
      console.warn("Firebase Storage failed, falling back to base64:", err);
      return await compressImageToBase64(file);
    }
  };

  // Form Changes
  const handleMessChange = (e) => {
    const { name, value } = e.target;
    setMessFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setMessFormData(prev => ({ ...prev, imageFile: e.target.files[0] }));
    }
  };

  const handleRoomChange = (e) => {
    const { name, value } = e.target;
    setRoomFormData((prev) => {
      const updated = { ...prev, [name]: value };
      if (name === "roomNumber" || name === "building") {
        updated.studentName = "";
        setCustomStudentName("");
      }
      return updated;
    });
  };

  // Filter students based on current building and room number inputs
  const filteredStudents = students.filter(
    (s) =>
      s.building?.toLowerCase() === roomFormData.building?.toLowerCase() &&
      String(s.room || "").trim().toLowerCase() === String(roomFormData.roomNumber || "").trim().toLowerCase() &&
      s.status === "Active"
  );

  // Submit Handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (formType === "mess") {
        if (!messFormData.building) {
          toast.error("Please select a building.");
          setLoading(false);
          return;
        }

        // Upload image first
        let uploadedUrl = "";
        if (messFormData.imageFile) {
          uploadedUrl = await uploadImageFile(messFormData.imageFile);
        }

        const complaintData = {
          building: messFormData.building,
          category: messFormData.category,
          title: messFormData.title.trim(),
          description: messFormData.description.trim(),
          phone: messFormData.phone.trim(),
          imageUrl: uploadedUrl
        };

        const result = await addMessComplaint(complaintData);
        setSubmittedId(result.complaintId);
        setSuccess(true);
        toast.success("Mess Complaint logged successfully!");
      } else {
        // Room Grievance
        if (!roomFormData.building) {
          toast.error("Please select a building.");
          setLoading(false);
          return;
        }

        const finalStudentName = 
          filteredStudents.length > 0 && roomFormData.studentName === "Other"
            ? customStudentName.trim()
            : roomFormData.studentName.trim();

        if (!finalStudentName) {
          toast.error("Please select or enter your name.");
          setLoading(false);
          return;
        }

        const complaintToSubmit = {
          ...roomFormData,
          studentName: finalStudentName
        };

        await addComplaint(complaintToSubmit);
        setSubmittedId("Room Grievance Registered");
        setSuccess(true);
        toast.success("Resident Room Grievance logged successfully!");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to submit grievance. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Tracking Action: Initiate search
  const handleTrackSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      toast.error("Please enter a Complaint ID or Phone Number.");
      return;
    }

    setLoading(true);
    setTrackingLoaded(false);
    try {
      const results = await trackComplaints(searchQuery.trim());
      
      if (results.length === 0) {
        toast.error("No active complaints found matching your query.");
        setTrackingComplaintsList([]);
        setLoading(false);
        return;
      }

      // Check if query was a phone number (e.g. length > 5 and numeric)
      const isPhone = /^\d{5,15}$/.test(searchQuery.trim().replace(/\D/g, ""));
      if (isPhone) {
        // Trigger simulated OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        setGeneratedOtp(otp);
        setOtpTargetPhone(searchQuery.trim());
        setOtpStep(true);
        setTrackingComplaintsList(results); // store results until OTP passes
        
        toast.info("Verification Required!", {
          description: `Simulating OTP Sent to WhatsApp: ${otp}`,
          duration: 10000,
          action: {
            label: "Auto-Fill OTP",
            onClick: () => setEnteredOtp(otp)
          }
        });
      } else {
        // Querying direct by Complaint ID - no OTP required
        setTrackingComplaintsList(results);
        setTrackingLoaded(true);
        setOtpStep(false);
      }
    } catch (err) {
      console.error(err);
      toast.error("Error occurred while tracking. Please retry.");
    } finally {
      setLoading(false);
    }
  };

  // OTP Verification
  const handleOtpVerify = (e) => {
    e.preventDefault();
    if (enteredOtp.trim() === generatedOtp) {
      setTrackingLoaded(true);
      setOtpStep(false);
      toast.success("Grievances loaded successfully!");
    } else {
      toast.error("Incorrect verification code. Please try again.");
    }
  };

  const handleReset = () => {
    setMessFormData({
      building: buildings.length > 0 ? (initialBuildingParam || buildings[0].name) : "",
      category: "Food",
      title: "",
      description: "",
      phone: "",
      imageFile: null,
      imageUrl: ""
    });
    setRoomFormData({
      studentName: "",
      roomNumber: "",
      building: buildings.length > 0 ? (initialBuildingParam || buildings[0].name) : "",
      title: "",
      description: "",
      status: "Open",
      severity: "Medium",
      date: new Date().toISOString().split("T")[0],
    });
    setCustomStudentName("");
    setSuccess(false);
    setSubmittedId("");
  };

  // Status Classes & Icon helpers
  const getStatusClass = (st) => {
    switch (st) {
      case "Submitted": return "track-badge-submitted";
      case "Under Review": return "track-badge-review";
      case "In Progress": return "track-badge-progress";
      case "Resolved": return "track-badge-resolved";
      case "Closed": return "track-badge-closed";
      default: return "track-badge-info";
    }
  };

  const getTimelineStep = (status) => {
    const steps = ["Submitted", "Under Review", "In Progress", "Resolved", "Closed"];
    return steps.indexOf(status);
  };

  return (
    <div className="public-portal-container">
      <div className="public-portal-card">
        
        {/* Portal Header */}
        <div className="portal-header">
          <div className="portal-logo">
            <ClipboardList size={32} />
          </div>
          <h1>Mess & Grievance Portal</h1>
          <p>File mess complaints, log PG facility issues, or track pending tickets in real-time</p>
          
          {/* Main Tabs */}
          <div className="portal-tabs no-print">
            <button 
              className={`tab-link ${activeTab === "file" ? "active" : ""}`}
              onClick={() => { setActiveTab("file"); setSuccess(false); }}
            >
              Log Grievance
            </button>
            <button 
              className={`tab-link ${activeTab === "track" ? "active" : ""}`}
              onClick={() => { setActiveTab("track"); }}
            >
              Track Status
            </button>
          </div>
        </div>

        {/* Portal Body */}
        <div className="portal-body">
          <AnimatePresence mode="wait">
            {activeTab === "file" ? (
              // FILE COMPLAINT TAB
              success ? (
                <motion.div 
                  key="success-view"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="portal-success"
                >
                  <div className="success-icon-wrapper">
                    <CheckCircle2 size={36} />
                  </div>
                  <h2>Grievance Filed Successfully!</h2>
                  <p>
                    Your feedback is recorded. Mess and facility administrators have been notified of your ticket.
                  </p>
                  
                  {submittedId && (
                    <div className="success-details">
                      <div className="success-details-row">
                        <span className="success-details-label">Reference ID:</span>
                        <span className="success-details-value font-mono font-bold text-blue-600">
                          {submittedId}
                        </span>
                      </div>
                      <div className="success-details-row">
                        <span className="success-details-label">Grievance Category:</span>
                        <span className="success-details-value">
                          {formType === "mess" ? messFormData.category : "Room Facility"}
                        </span>
                      </div>
                      <div className="success-details-row">
                        <span className="success-details-label">Title:</span>
                        <span className="success-details-value">
                          {formType === "mess" ? messFormData.title : roomFormData.title}
                        </span>
                      </div>
                      <div className="success-details-row">
                        <span className="success-details-label">Status:</span>
                        <span className="success-details-value text-red-500 font-bold">
                          Submitted
                        </span>
                      </div>
                    </div>
                  )}

                  <button onClick={handleReset} className="portal-reset-btn">
                    File Another Grievance
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key="form-view"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  {/* Sub Form Toggles */}
                  <div className="form-type-toggles mb-6">
                    <button
                      type="button"
                      className={`type-toggle-btn ${formType === "mess" ? "active" : ""}`}
                      onClick={() => setFormType("mess")}
                    >
                      Mess / General Grievance
                    </button>
                    <button
                      type="button"
                      className={`type-toggle-btn ${formType === "room" ? "active" : ""}`}
                      onClick={() => setFormType("room")}
                    >
                      Room Grievance
                    </button>
                  </div>

                  <form onSubmit={handleSubmit}>
                    {formType === "mess" ? (
                      // MESS GRIEVANCE FIELDS
                      <>
                        <div className="portal-row">
                          <div className="portal-form-group">
                            <label htmlFor="mess-building">Building / Mess</label>
                            <div className="relative">
                              <Building2 size={16} className="absolute-input-icon" />
                              <select
                                id="mess-building"
                                name="building"
                                value={messFormData.building}
                                onChange={handleMessChange}
                                required
                                className="portal-select pl-11"
                              >
                                {buildings.length === 0 ? (
                                  <option value="">Loading buildings...</option>
                                ) : (
                                  buildings.map((b) => (
                                    <option key={b.id} value={b.name}>
                                      {b.name}
                                    </option>
                                  ))
                                )}
                              </select>
                            </div>
                          </div>

                          <div className="portal-form-group">
                            <label htmlFor="mess-category">Category</label>
                            <select
                              id="mess-category"
                              name="category"
                              value={messFormData.category}
                              onChange={handleMessChange}
                              required
                              className="portal-select"
                            >
                              {CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="portal-form-group">
                          <label htmlFor="mess-phone">Phone Number (For WhatsApp Updates) *</label>
                          <div className="relative">
                            <Phone size={16} className="absolute-input-icon" />
                            <input
                              id="mess-phone"
                              name="phone"
                              type="tel"
                              placeholder="e.g. 9876543210"
                              value={messFormData.phone}
                              onChange={handleMessChange}
                              required
                              className="portal-input pl-11"
                            />
                          </div>
                        </div>

                        <div className="portal-form-group">
                          <label htmlFor="mess-title">Grievance Title *</label>
                          <div className="relative">
                            <FileText size={16} className="absolute-input-icon" />
                            <input
                              id="mess-title"
                              name="title"
                              placeholder="e.g. Water is not cold in dispenser, dirty table"
                              value={messFormData.title}
                              onChange={handleMessChange}
                              required
                              className="portal-input pl-11"
                            />
                          </div>
                        </div>

                        <div className="portal-form-group">
                          <label htmlFor="mess-description">Detailed Description *</label>
                          <textarea
                            id="mess-description"
                            name="description"
                            placeholder="Provide details of the issue..."
                            value={messFormData.description}
                            onChange={handleMessChange}
                            required
                            rows={4}
                            className="portal-textarea"
                          />
                        </div>

                        <div className="portal-form-group">
                          <label htmlFor="mess-image">Upload Photo (Optional)</label>
                          <div className="image-upload-zone">
                            <ImageIcon size={22} className="text-slate-400" />
                            <input
                              id="mess-image"
                              type="file"
                              accept="image/*"
                              onChange={handleImageChange}
                              className="file-hidden-input"
                            />
                            <span>
                              {messFormData.imageFile ? messFormData.imageFile.name : "Tap to upload image file"}
                            </span>
                          </div>
                        </div>
                      </>
                    ) : (
                      // ROOM GRIEVANCE FIELDS
                      <>
                        <div className="portal-row">
                          <div className="portal-form-group">
                            <label htmlFor="room-building">Building Name</label>
                            <div className="relative">
                              <Building2 size={16} className="absolute-input-icon" />
                              <select
                                id="room-building"
                                name="building"
                                value={roomFormData.building}
                                onChange={handleRoomChange}
                                required
                                className="portal-select pl-11"
                              >
                                {buildings.length === 0 ? (
                                  <option value="">Loading buildings...</option>
                                ) : (
                                  buildings.map((b) => (
                                    <option key={b.id} value={b.name}>
                                      {b.name}
                                    </option>
                                  ))
                                )}
                              </select>
                            </div>
                          </div>

                          <div className="portal-form-group">
                            <label htmlFor="roomNumber">Room Number</label>
                            <div className="relative">
                              <Hash size={16} className="absolute-input-icon" />
                              <input
                                id="roomNumber"
                                name="roomNumber"
                                placeholder="e.g. 104"
                                value={roomFormData.roomNumber}
                                onChange={handleRoomChange}
                                required
                                className="portal-input pl-11"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="portal-form-group">
                          <label htmlFor="studentName">Resident Name</label>
                          <div className="relative">
                            {filteredStudents.length > 0 ? (
                              <>
                                <User size={16} className="absolute-input-icon" style={{ zIndex: 10 }} />
                                <select
                                  id="studentName"
                                  name="studentName"
                                  value={roomFormData.studentName}
                                  onChange={handleRoomChange}
                                  required
                                  className="portal-select pl-11"
                                >
                                  <option value="">Select Your Name</option>
                                  {filteredStudents.map((s) => (
                                    <option key={s.id} value={s.name}>
                                      {s.name}
                                    </option>
                                  ))}
                                  <option value="Other">Other / Not Listed</option>
                                </select>
                              </>
                            ) : (
                              <>
                                <User size={16} className="absolute-input-icon" />
                                <input
                                  id="studentName"
                                  name="studentName"
                                  placeholder={roomFormData.roomNumber ? "Type your name manually" : "Enter room number first"}
                                  value={roomFormData.studentName}
                                  onChange={handleRoomChange}
                                  required
                                  className="portal-input pl-11"
                                />
                              </>
                            )}
                          </div>
                        </div>

                        {filteredStudents.length > 0 && roomFormData.studentName === "Other" && (
                          <div className="portal-form-group">
                            <label htmlFor="customStudentName">Enter Resident Name</label>
                            <div className="relative">
                              <User size={16} className="absolute-input-icon" />
                              <input
                                id="customStudentName"
                                name="customStudentName"
                                placeholder="Type your name manually"
                                value={customStudentName}
                                onChange={(e) => setCustomStudentName(e.target.value)}
                                required
                                className="portal-input pl-11"
                              />
                            </div>
                          </div>
                        )}

                        <div className="portal-form-group">
                          <label htmlFor="room-title">Grievance Title</label>
                          <div className="relative">
                            <FileText size={16} className="absolute-input-icon" />
                            <input
                              id="room-title"
                              name="title"
                              placeholder="e.g. WiFi issue, Tap leaking in washroom"
                              value={roomFormData.title}
                              onChange={handleRoomChange}
                              required
                              className="portal-input pl-11"
                            />
                          </div>
                        </div>

                        <div className="portal-form-group">
                          <label htmlFor="room-description">Detailed Description</label>
                          <textarea
                            id="room-description"
                            name="description"
                            placeholder="Provide details of room maintenance issue..."
                            value={roomFormData.description}
                            onChange={handleRoomChange}
                            required
                            rows={4}
                            className="portal-textarea"
                          />
                        </div>

                        <div className="portal-form-group">
                          <label htmlFor="severity">Urgency / Severity Level</label>
                          <select
                            id="severity"
                            name="severity"
                            value={roomFormData.severity}
                            onChange={handleRoomChange}
                            className="portal-select"
                          >
                            <option value="Low">Low - Minor issue</option>
                            <option value="Medium">Medium - Regular maintenance</option>
                            <option value="High">High - Emergency / Critical</option>
                          </select>
                        </div>
                      </>
                    )}

                    <button type="submit" disabled={loading} className="portal-submit-btn mt-4">
                      {loading ? (
                        <>
                          <div className="loading-spinner" />
                          <span>Logging Complaint...</span>
                        </>
                      ) : (
                        <span>Submit Grievance</span>
                      )}
                    </button>
                  </form>
                </motion.div>
              )
            ) : (
              // TRACK COMPLAINT TAB
              <motion.div 
                key="track-view"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {!otpStep && !trackingLoaded && (
                  <form onSubmit={handleTrackSearch} className="track-search-form">
                    <p className="track-help-text text-sm text-slate-500 mb-6 text-center">
                      Enter your Complaint Reference ID (e.g. M-4521) or your registered Phone Number to check grievance progress.
                    </p>
                    
                    <div className="portal-form-group">
                      <label htmlFor="track-query">Complaint ID or Phone Number</label>
                      <div className="relative">
                        <Search size={16} className="absolute-input-icon" />
                        <input
                          id="track-query"
                          type="text"
                          placeholder="e.g. M-1452 or 9876543210"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          required
                          className="portal-input pl-11"
                        />
                      </div>
                    </div>
                    
                    <button type="submit" disabled={loading} className="portal-submit-btn">
                      {loading ? (
                        <>
                          <div className="loading-spinner" />
                          <span>Searching...</span>
                        </>
                      ) : (
                        <span>Track Progress</span>
                      )}
                    </button>
                  </form>
                )}

                {/* Simulated OTP verification step */}
                {otpStep && (
                  <form onSubmit={handleOtpVerify} className="otp-verification-form">
                    <div className="text-center mb-6">
                      <KeyRound size={28} className="mx-auto text-blue-600 mb-3" />
                      <h3>Enter Security OTP</h3>
                      <p className="text-xs text-slate-500 mt-1">
                        A simulated verification code was generated for phone number <strong>{otpTargetPhone}</strong>. Check toast notifications.
                      </p>
                    </div>

                    <div className="portal-form-group">
                      <label htmlFor="otp-input">6-Digit Verification Code</label>
                      <input
                        id="otp-input"
                        type="text"
                        maxLength="6"
                        placeholder="Enter 6-digit OTP"
                        value={enteredOtp}
                        onChange={(e) => setEnteredOtp(e.target.value.replace(/\D/g, ""))}
                        required
                        className="portal-input text-center text-lg tracking-widest font-bold"
                      />
                    </div>

                    <div className="flex gap-4">
                      <button 
                        type="button" 
                        onClick={() => { setOtpStep(false); setTrackingLoaded(false); }}
                        className="flex-1 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold border-none cursor-pointer"
                      >
                        Back
                      </button>
                      <button type="submit" className="flex-1 portal-submit-btn">
                        Verify Code
                      </button>
                    </div>
                  </form>
                )}

                {/* Results Screen */}
                {trackingLoaded && (
                  <div className="tracking-results-view">
                    <div className="results-header flex justify-between items-center mb-6 pb-4 border-b border-slate-100 no-print">
                      <h4>Logged Grievances ({trackingComplaintsList.length})</h4>
                      <button 
                        onClick={() => { setTrackingLoaded(false); setSearchQuery(""); }}
                        className="text-xs font-semibold text-blue-600 hover:underline border-none bg-transparent cursor-pointer"
                      >
                        Track Another
                      </button>
                    </div>

                    <div className="complaints-tracking-list">
                      {trackingComplaintsList.map((comp) => {
                        const isExpanded = expandedComplaint === comp.id;
                        const timelineIdx = getTimelineStep(comp.status);
                        
                        return (
                          <div key={comp.id} className="tracking-complaint-item border border-slate-100 rounded-2xl mb-4 overflow-hidden bg-white shadow-xs">
                            {/* Complaint summary header row */}
                            <div 
                              className="p-4 flex items-center justify-between cursor-pointer hover:bg-slate-50 transition select-none"
                              onClick={() => setExpandedComplaint(isExpanded ? null : comp.id)}
                            >
                              <div className="flex-1 min-w-0 pr-4">
                                <div className="flex items-center gap-2 flex-wrap mb-1.5">
                                  <span className="font-mono text-xs font-extrabold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                                    #{comp.complaintId}
                                  </span>
                                  <span className={`badge-track text-[10px] uppercase font-extrabold px-2 py-0.5 rounded ${getStatusClass(comp.status)}`}>
                                    {comp.status}
                                  </span>
                                </div>
                                <h4 className="text-sm font-bold text-slate-800 truncate">{comp.title}</h4>
                              </div>
                              {isExpanded ? <ChevronUp size={18} className="text-slate-400" /> : <ChevronDown size={18} className="text-slate-400" />}
                            </div>

                            {/* Expanded Progress Timeline and Details */}
                            {isExpanded && (
                              <div className="p-4 border-t border-slate-100 bg-slate-50/20 flex flex-col gap-6">
                                
                                {/* Info Cards */}
                                <div className="grid grid-cols-2 gap-4 text-xs">
                                  <div className="flex items-center gap-1.5 text-slate-500">
                                    <MapPin size={13} />
                                    <span>Mess/PG: <strong>{comp.building}</strong></span>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-slate-500">
                                    <Clock size={13} />
                                    <span>Date Logged: <strong>{comp.date}</strong></span>
                                  </div>
                                </div>

                                <div className="bg-white p-3 border border-slate-100 rounded-xl text-xs text-slate-600 leading-relaxed shadow-3xs">
                                  <strong className="block text-slate-700 mb-1">Grievance Description:</strong>
                                  {comp.description}
                                  {comp.imageUrl && (
                                    <div className="mt-3">
                                      <a href={comp.imageUrl} target="_blank" rel="noreferrer" className="text-blue-500 font-semibold hover:underline inline-flex items-center gap-1">
                                        <ImageIcon size={12} /> View Uploaded Photo
                                      </a>
                                    </div>
                                  )}
                                </div>

                                {/* Timeline Visualizer */}
                                <div className="timeline-visualizer mt-2">
                                  <h5 className="text-[10px] uppercase tracking-wider font-extrabold text-slate-400 mb-4">Grievance Progress History</h5>
                                  <div className="timeline-steps-container">
                                    {["Submitted", "Under Review", "In Progress", "Resolved", "Closed"].map((step, idx) => {
                                      const isPassed = idx <= timelineIdx;
                                      const isCurrent = idx === timelineIdx;
                                      return (
                                        <div key={step} className="timeline-step flex items-start gap-4 position-relative">
                                          {/* Circle/Line marker */}
                                          <div className="step-marker flex flex-col items-center">
                                            <div className={`step-circle ${isPassed ? "passed" : ""} ${isCurrent ? "current animate-pulse" : ""}`}>
                                              {isPassed ? <CheckCircle size={14} /> : <span>{idx+1}</span>}
                                            </div>
                                            {idx < 4 && <div className={`step-line ${idx < timelineIdx ? "passed" : ""}`} />}
                                          </div>
                                          {/* Details */}
                                          <div className="step-label pb-6">
                                            <span className={`step-title text-xs font-bold ${isPassed ? "text-slate-800" : "text-slate-400"}`}>
                                              {step}
                                            </span>
                                            {/* Extra log text if available */}
                                            {isPassed && comp.history && comp.history.find(h => h.status === step) && (
                                              <span className="block text-[10px] text-slate-500 mt-1">
                                                {comp.history.find(h => h.status === step).note}
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

export default PublicComplaint;
