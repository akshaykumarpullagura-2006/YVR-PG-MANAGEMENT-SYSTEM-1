/**
 * Utility functions for student communication (WhatsApp, Phone, Email)
 */

/**
 * Clean phone number and redirect to WhatsApp Web/App
 * @param {string} phone 
 * @param {string} message 
 */
export const sendWhatsAppMessage = (phone, message) => {
  if (!phone) return;
  // Strip non-numeric values
  const cleanPhone = phone.replace(/\D/g, "");
  // Prepend default Indian country code '91' if it's a 10-digit number
  const finalPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
  
  window.open(`https://wa.me/${finalPhone}?text=${encodeURIComponent(message)}`, "_blank");
};

/**
 * Generate Rent Pending Reminder Message
 */
export const generateRentReminder = (studentName, buildingName, roomNumber, amount) => {
  return `🏢 HAIL MARY PG\n\nDear ${studentName},\n\nThis is a friendly reminder that your monthly rent is still pending.\n\n📍 Building: ${buildingName}\n🛏 Room: ${roomNumber}\n💰 Amount: ₹${amount}\n\nPlease complete your payment at your earliest convenience.\n\nThank you.\n\nHAIL MARY PG Management`;
};

/**
 * Generate Payment Confirmation Message
 */
export const generatePaymentMessage = (studentName, amount) => {
  return `Hello ${studentName},\n\nWe have successfully received your rent payment.\n\nAmount:\n₹${amount}\n\nThank you for staying with HAIL MARY PG.`;
};

/**
 * Generate Complaint Resolved Message
 */
export const generateComplaintMessage = (studentName, complaintTitle) => {
  return `Hello ${studentName},\n\nYour complaint has been resolved successfully.\n\nComplaint:\n${complaintTitle}\n\nThank you.\n\nHAIL MARY PG`;
};

/**
 * Generate Student Welcome/Admission Message
 */
export const generateWelcomeMessage = (studentName, buildingName, roomNumber) => {
  return `Welcome to HAIL MARY PG.\n\nYour room has been allotted successfully.\n\nBuilding:\n${buildingName}\n\nRoom:\n${roomNumber}\n\nWe wish you a pleasant stay.`;
};

/**
 * Generate Stay Renewal Reminder Message
 */
export const generateRenewalReminder = (studentName) => {
  return `Hello ${studentName},\n\nYour stay expires in 7 days.\n\nPlease renew before the due date.\n\nThank you.\n\nHAIL MARY PG`;
};
