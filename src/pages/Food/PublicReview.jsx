import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getBuildings } from "../../services/buildingService";
import { addFoodReview } from "../../services/reviewService";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { Star, Utensils, MessageSquare, Sparkles, CheckCircle2, ChevronRight, Building2 } from "lucide-react";
import "./PublicReview.css";

function PublicReview() {
  const [searchParams] = useSearchParams();
  const initialBuildingParam = searchParams.get("building") || "";

  const [buildings, setBuildings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  
  const [formData, setFormData] = useState({
    building: initialBuildingParam,
    mealType: "Breakfast",
    rating: 0,
    comment: "",
    suggestion: ""
  });
  const [hoverRating, setHoverRating] = useState(0);

  useEffect(() => {
    const fetchBuildingsList = async () => {
      try {
        const list = await getBuildings();
        setBuildings(list);
        if (!initialBuildingParam && list.length > 0) {
          setFormData((prev) => ({ ...prev, building: list[0].name }));
        }
      } catch (err) {
        console.error("Failed to load buildings:", err);
      }
    };
    fetchBuildingsList();
  }, [initialBuildingParam]);

  const handleRatingClick = (ratingValue) => {
    setFormData((prev) => ({ ...prev, rating: ratingValue }));
  };

  const handleTextChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleMealChange = (meal) => {
    setFormData((prev) => ({ ...prev, mealType: meal }));
  };

  const handleBuildingChange = (e) => {
    setFormData((prev) => ({ ...prev, building: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.building) {
      toast.error("Please select a building/mess.");
      return;
    }
    if (formData.rating === 0) {
      toast.error("Please provide a rating from 1 to 5 stars.");
      return;
    }

    // Spam prevention check: 1 review per meal per day
    const todayStr = new Date().toISOString().split("T")[0];
    const storageKey = `food_review_${formData.building.replace(/\s+/g, "_")}_${formData.mealType}_${todayStr}`;
    
    if (localStorage.getItem(storageKey)) {
      toast.error(`You have already submitted a ${formData.mealType} review today!`, {
        description: "To prevent spam, reviews are limited to one per meal category per day."
      });
      return;
    }

    setLoading(true);
    try {
      await addFoodReview({
        building: formData.building,
        mealType: formData.mealType,
        rating: formData.rating,
        comment: formData.comment.trim(),
        suggestion: formData.suggestion.trim()
      });
      
      // Save in localStorage to prevent repeat submissions
      localStorage.setItem(storageKey, "true");
      
      setSuccess(true);
      toast.success("Feedback submitted anonymously! Thank you.");
    } catch (err) {
      console.error(err);
      toast.error("Failed to submit feedback. Please check connection.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFormData({
      building: buildings.length > 0 ? (initialBuildingParam || buildings[0].name) : "",
      mealType: "Breakfast",
      rating: 0,
      comment: "",
      suggestion: ""
    });
    setSuccess(false);
  };

  return (
    <div className="public-review-container">
      <div className="public-review-card">
        <AnimatePresence mode="wait">
          {success ? (
            <motion.div 
              key="success"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="review-success-view"
            >
              <div className="success-icon-container">
                <CheckCircle2 size={40} />
              </div>
              <h2>Thank You for Your Feedback!</h2>
              <p>
                Your response has been recorded anonymously. Mess management reviews daily summaries to improve food quality, menu items, and dining service.
              </p>
              
              <div className="summary-receipt">
                <div className="receipt-row">
                  <span>Mess Hall:</span>
                  <strong>{formData.building}</strong>
                </div>
                <div className="receipt-row">
                  <span>Meal Served:</span>
                  <strong>{formData.mealType}</strong>
                </div>
                <div className="receipt-row">
                  <span>Your Rating:</span>
                  <span className="stars-receipt">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star 
                        key={s} 
                        size={14} 
                        fill={s <= formData.rating ? "#f59e0b" : "none"} 
                        stroke={s <= formData.rating ? "#f59e0b" : "#94a3b8"} 
                      />
                    ))}
                  </span>
                </div>
              </div>

              <button onClick={handleReset} className="submit-review-btn">
                <span>Submit Another Feedback</span>
                <ChevronRight size={16} />
              </button>
            </motion.div>
          ) : (
            <motion.div 
              key="form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="review-portal-header">
                <div className="portal-icon">
                  <Utensils size={28} />
                </div>
                <h1>Mess Food Review</h1>
                <p>Provide completely anonymous ratings and suggestions to help us improve daily meals</p>
              </div>

              <form onSubmit={handleSubmit} className="review-form">
                {/* Building selector */}
                <div className="review-form-group">
                  <label htmlFor="building-select">Select Mess / Building</label>
                  <div className="select-input-wrapper">
                    <Building2 size={16} className="input-icon" />
                    <select
                      id="building-select"
                      value={formData.building}
                      onChange={handleBuildingChange}
                      required
                    >
                      {buildings.length === 0 ? (
                        <option value="">Loading mess halls...</option>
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

                {/* Meal category selection */}
                <div className="review-form-group">
                  <label>Select Meal Category</label>
                  <div className="meal-tabs">
                    {["Breakfast", "Lunch", "Dinner"].map((meal) => (
                      <button
                        key={meal}
                        type="button"
                        onClick={() => handleMealChange(meal)}
                        className={`meal-tab-btn ${formData.mealType === meal ? "active" : ""}`}
                      >
                        {meal}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Interactive Star Rating */}
                <div className="review-form-group text-center">
                  <label className="block mb-2">How was the food? Rating (1–5) *</label>
                  <div className="star-rating-container">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => handleRatingClick(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        className="star-btn"
                        aria-label={`Rate ${star} Stars`}
                      >
                        <Star
                          size={38}
                          fill={star <= (hoverRating || formData.rating) ? "#f59e0b" : "none"}
                          stroke={star <= (hoverRating || formData.rating) ? "#f59e0b" : "#cbd5e1"}
                          className={`star-icon ${star <= (hoverRating || formData.rating) ? "filled" : ""} ${formData.rating === star ? "selected" : ""}`}
                        />
                      </button>
                    ))}
                  </div>
                  {formData.rating > 0 && (
                    <motion.div 
                      initial={{ scale: 0.8, opacity: 0 }} 
                      animate={{ scale: 1, opacity: 1 }}
                      className="rating-label"
                    >
                      {formData.rating === 1 && "Poor 😞"}
                      {formData.rating === 2 && "Fair 😐"}
                      {formData.rating === 3 && "Good 🙂"}
                      {formData.rating === 4 && "Very Good 😋"}
                      {formData.rating === 5 && "Excellent! 😍"}
                    </motion.div>
                  )}
                </div>

                {/* Comments */}
                <div className="review-form-group">
                  <label htmlFor="comment-text">Comments / Feedback (Optional)</label>
                  <div className="textarea-input-wrapper">
                    <MessageSquare size={16} className="textarea-icon" />
                    <textarea
                      id="comment-text"
                      name="comment"
                      value={formData.comment}
                      onChange={handleTextChange}
                      placeholder="What did you like or dislike about the food? (e.g. Sambar was delicious, Roti was hard)"
                      rows={3}
                    />
                  </div>
                </div>

                {/* Suggestions */}
                <div className="review-form-group">
                  <label htmlFor="suggestion-text">Suggestions for Improvement (Optional)</label>
                  <div className="textarea-input-wrapper">
                    <Sparkles size={16} className="textarea-icon" />
                    <textarea
                      id="suggestion-text"
                      name="suggestion"
                      value={formData.suggestion}
                      onChange={handleTextChange}
                      placeholder="Any suggestions? (e.g. Please reduce oil in breakfast, add curd to lunch menu)"
                      rows={3}
                    />
                  </div>
                </div>

                <div className="anonymity-badge">
                  <span className="pulse-dot" />
                  <span>Security Notice: This feedback is completely anonymous. Your device identity and student profile are never tracked.</span>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="submit-review-btn"
                >
                  {loading ? (
                    <>
                      <div className="loading-spinner" />
                      <span>Submitting Feedback...</span>
                    </>
                  ) : (
                    <>
                      <span>Submit Anonymous Feedback</span>
                      <ChevronRight size={16} />
                    </>
                  )}
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default PublicReview;
