/**
 * Gemini AI Integration and Fallback NLP Analysis Service
 */

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || "";
const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

/**
 * Call the live Gemini API
 */
const callGeminiAPI = async (prompt) => {
  if (!GEMINI_API_KEY) {
    throw new Error("Gemini API key is not configured.");
  }
  
  try {
    const url = `${GEMINI_API_URL}?key=${GEMINI_API_KEY}`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: prompt
              }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.2,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 1024,
        }
      })
    });
    
    if (!response.ok) {
      throw new Error(`Gemini API HTTP error! Status: ${response.status}`);
    }
    
    const data = await response.json();
    if (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts[0]) {
      return data.candidates[0].content.parts[0].text;
    }
    throw new Error("Invalid response format from Gemini API");
  } catch (error) {
    console.error("Gemini API direct call failed:", error);
    throw error;
  }
};

/**
 * Local Heuristic NLP review summarizer (runs if no API Key is available)
 */
const fallbackReviewSummary = (reviews, mealType) => {
  const positives = [];
  const complaints = [];
  const suggestions = [];

  const textReviews = reviews.filter(r => r.comment || r.suggestion);

  if (textReviews.length === 0) {
    return {
      mealType,
      positives: ["No detailed text feedback received today."],
      complaints: ["No complaints logged today."],
      suggestions: ["Maintain existing quality standards."]
    };
  }

  // Predefined keyword weights to route comments
  const positiveKeywords = ["good", "nice", "soft", "tasty", "delicious", "fresh", "best", "like", "love", "awesome", "great", "perfect", "clean", "sufficient", "excellent", "happy"];
  const complaintKeywords = ["bad", "spicy", "cold", "oil", "dirty", "less", "delayed", "slow", "rude", "hard", "taste", "salt", "sweet", "watery", "worst", "unclean", "smell", "raw", "burnt"];
  const suggestionKeywords = ["add", "variety", "reduce", "increase", "improve", "more", "make", "need", "could", "should", "please", "change", "try", "serve"];

  textReviews.forEach(r => {
    const commentLower = (r.comment || "").toLowerCase();
    const sugLower = (r.suggestion || "").toLowerCase();
    
    // Process Comment
    if (r.comment) {
      const rating = Number(r.rating || 3);
      if (rating >= 4 || positiveKeywords.some(w => commentLower.includes(w))) {
        if (!positives.includes(r.comment)) positives.push(r.comment);
      } else if (rating <= 2 || complaintKeywords.some(w => commentLower.includes(w))) {
        if (!complaints.includes(r.comment)) complaints.push(r.comment);
      } else {
        if (!suggestions.includes(r.comment)) suggestions.push(r.comment);
      }
    }

    // Process Suggestion
    if (r.suggestion) {
      if (suggestionKeywords.some(w => sugLower.includes(w))) {
        if (!suggestions.includes(r.suggestion)) suggestions.push(r.suggestion);
      } else if (positiveKeywords.some(w => sugLower.includes(w))) {
        if (!positives.includes(r.suggestion)) positives.push(r.suggestion);
      } else {
        if (!complaints.includes(r.suggestion)) complaints.push(r.suggestion);
      }
    }
  });

  // Group similar items and add default bullet points if empty
  return {
    mealType,
    positives: positives.slice(0, 5).map(txt => txt.trim()),
    complaints: complaints.slice(0, 5).map(txt => txt.trim()),
    suggestions: suggestions.slice(0, 5).map(txt => txt.trim()),
  };
};

/**
 * Local Heuristic NLP complaint analyzer (runs if no API Key is available)
 */
const fallbackComplaintAnalysis = (complaints) => {
  if (complaints.length === 0) {
    return {
      topIssues: "No complaints logged today.",
      rootCause: "There are no logged issues on record for this time period.",
      suggestedActions: [
        "Continue routine monitoring of facilities.",
        "Perform scheduled sanitation inspections.",
        "Ensure staff availability during peak hours."
      ],
      priorityRanking: "No action required."
    };
  }

  // Count by category
  const counts = {};
  complaints.forEach(c => {
    counts[c.category] = (counts[c.category] || 0) + 1;
  });

  const sortedCategories = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([cat, val]) => `${cat} (${val} complaint${val > 1 ? "s" : ""})`);

  const topIssuesStr = sortedCategories.join(", ");

  // Create intelligent sentences based on top categories
  const mainCat = Object.keys(counts).reduce((a, b) => counts[a] > counts[b] ? a : b, "facility");
  
  let rootCause = `The primary source of concern today is in the ${mainCat} category, representing the largest percentage of student filings. `;
  if (mainCat === "Food") {
    rootCause += "Student feedback suggests issues with temperature, spice levels, or meal consistency in the mess hall.";
  } else if (mainCat === "Water") {
    rootCause += "Indications point to potential supply delays, purifier maintenance needs, or water-pressure variances.";
  } else if (mainCat === "Hygiene") {
    rootCause += "Filings indicate housekeeping delays, dirty tables, or cleaning supplies shortage in the dining area.";
  } else {
    rootCause += "Grievances highlight minor delays in resolution or communication issues between staff and residents.";
  }

  // Suggested actions mapped to categories
  const actionPool = {
    Food: [
      "Instruct kitchen staff to monitor food temperature prior to serving.",
      "Calibrate spice levels in side dishes like chutneys and sambar.",
      "Review cooking oil quantities in fried breakfast menu items."
    ],
    Hygiene: [
      "Increase dining area sanitization frequency to every 30 minutes during meals.",
      "Review garbage disposal timing and bin cleanliness in the washing zone.",
      "Enforce mandatory hairnet and glove compliance for serving staff."
    ],
    Water: [
      "Schedule immediate water purifier filter inspection and cleaning.",
      "Check overhead water tank pressure and refill scheduler.",
      "Conduct a routine testing of drinking water quality parameters."
    ],
    Staff: [
      "Conduct a briefing for staff regarding student assistance and polite behaviour.",
      "Re-allocate staff to high-traffic counters during rush hours.",
      "Clarify shift schedules to prevent unattended serving desks."
    ],
    Electricity: [
      "Check backup generator fuel reserves and power transfer time.",
      "Inspect dining room bulb flickerings and socket wiring.",
      "Verify ventilation fan switches and cooler power units."
    ],
    Others: [
      "Acknowledge pending inquiries within 2 hours.",
      "Assign a duty warden to resolve active disputes.",
      "Post updated mess and facility schedules on notice boards."
    ]
  };

  const actions = actionPool[mainCat] || actionPool.Others;

  // Rank priority by status and severity
  const highSev = complaints.filter(c => c.severity === "High" || c.status === "Submitted");
  const priorityStr = highSev.length > 0 
    ? highSev.map(c => `[${c.complaintId}] ${c.title} (${c.category} - ${c.severity} Severity)`).slice(0, 3).join("\n")
    : "All major complaints are currently being addressed.";

  return {
    topIssues: topIssuesStr,
    rootCause,
    suggestedActions: actions,
    priorityRanking: priorityStr
  };
};

/**
 * Generate AI Summary for a specific meal based on feedback reviews
 */
export const generateMealAISummary = async (reviews, mealType) => {
  if (!GEMINI_API_KEY) {
    // Return NLP fallback results immediately
    return fallbackReviewSummary(reviews, mealType);
  }

  const reviewTexts = reviews
    .filter(r => r.comment || r.suggestion)
    .map(r => `- Rating: ${r.rating} stars, Comment: "${r.comment || ''}", Suggestion: "${r.suggestion || ''}"`)
    .join("\n");

  if (!reviewTexts) {
    return fallbackReviewSummary(reviews, mealType);
  }

  const prompt = `
You are an AI Food Consultant for a college mess. Analyze the following anonymous review feedback for ${mealType} and generate a structured summary.
Group similar complaints or comments together and avoid duplicate listings.

Reviews logged today:
${reviewTexts}

Output strictly in JSON format matching this schema:
{
  "positives": ["bullet 1", "bullet 2", ...],
  "complaints": ["bullet 1", "bullet 2", ...],
  "suggestions": ["bullet 1", "bullet 2", ...]
}
Ensure each list contains clear, readable, and actionable insights (maximum 5 points per list). Return ONLY the raw JSON string without any markdown wrapping (no \`\`\`json).
`;

  try {
    const rawResult = await callGeminiAPI(prompt);
    // Parse the JSON result
    const cleanResult = rawResult.trim().replace(/^```json/, "").replace(/```$/, "").trim();
    return JSON.parse(cleanResult);
  } catch (err) {
    console.error("Gemini meal summary failed, falling back to local NLP", err);
    return fallbackReviewSummary(reviews, mealType);
  }
};

/**
 * Generate AI Insights for complaints
 */
export const generateComplaintAIInsights = async (complaints) => {
  if (!GEMINI_API_KEY) {
    return fallbackComplaintAnalysis(complaints);
  }

  const complaintTexts = complaints
    .map(c => `- ID: ${c.complaintId}, Category: ${c.category}, Title: "${c.title}", Description: "${c.description}", Severity: ${c.severity || 'Medium'}`)
    .join("\n");

  if (!complaintTexts) {
    return fallbackComplaintAnalysis(complaints);
  }

  const prompt = `
You are an Operations Analyst for a college mess and hostel. Analyze the following list of complaints logged today and generate strategic insights:
${complaintTexts}

Output strictly in JSON format matching this schema:
{
  "topIssues": "A comma separated summary of top 3 issues with count (e.g. Water quality (5 complaints), Dirty tables (3 complaints))",
  "rootCause": "A concise paragraph summarizing the primary underlying cause of these complaints",
  "suggestedActions": ["Action point 1", "Action point 2", "Action point 3"],
  "priorityRanking": "A line-break separated list showing high priority items that need immediate attention"
}
Ensure the actions are concrete and helpful. Return ONLY the raw JSON string without any markdown wrapping (no \`\`\`json).
`;

  try {
    const rawResult = await callGeminiAPI(prompt);
    const cleanResult = rawResult.trim().replace(/^```json/, "").replace(/```$/, "").trim();
    return JSON.parse(cleanResult);
  } catch (err) {
    console.error("Gemini complaint analysis failed, falling back to local NLP", err);
    return fallbackComplaintAnalysis(complaints);
  }
};
