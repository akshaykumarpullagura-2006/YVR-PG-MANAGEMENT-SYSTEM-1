import { MessageSquare, Phone } from "lucide-react";
import { sendWhatsAppMessage, generateRentReminder } from "../../../utils/communication";
import "./PendingRent.css";

function PendingRent({ items, onCollect }) {
  const handleWhatsAppClick = (student) => {
    const msg = generateRentReminder(
      student.student,
      student.buildingName || student.building || "HAIL MARY PG",
      student.room || "N/A",
      student.amount
    );
    sendWhatsAppMessage(student.phone, msg);
  };

  return (
    <div className="pending-card">
      <div className="pending-header">
        <h2>Pending Rent</h2>
        <span>{items?.length || 0} Students</span>
      </div>

      {!items || items.length === 0 ? (
        <div className="pending-empty-state">
          No pending rent for this building! 🎉
        </div>
      ) : (
        items.map((student, index) => (
          <div className="pending-item" key={student.id || index}>
            <div>
              <h4>{student.student}</h4>
              <p>Room {student.room} • {student.month}</p>
              <span className="pending-due text-xs text-amber-500 font-semibold block mt-1">
                Due: {student.dueDate || "N/A"}
              </span>
            </div>

            <div className="pending-right">
              <h3>₹{Number(student.amount || 0).toLocaleString()}</h3>

              <div className="flex gap-2 mt-2 items-center">
                <button 
                  onClick={() => onCollect && onCollect(student)}
                  className="collect-btn"
                >
                  Collect
                </button>
                {student.phone && (
                  <>
                    <button
                      onClick={() => handleWhatsAppClick(student)}
                      className="whatsapp-btn"
                      title="Send WhatsApp Reminder"
                    >
                      <MessageSquare size={14} />
                    </button>
                    <a
                      href={`tel:${student.phone}`}
                      className="call-btn"
                      title="Call Student"
                    >
                      <Phone size={14} />
                    </a>
                  </>
                )}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export default PendingRent;