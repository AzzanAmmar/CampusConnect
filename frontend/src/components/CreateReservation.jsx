import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { API_BASE_URL } from "../App.jsx";
import "./CreateReservation.css";

function CreateReservation() {
  const [searchParams] = useSearchParams();
  const [venues, setVenues] = useState([]);
  const [venueId, setVenueId] = useState(searchParams.get("venueId") || "");
  const [date, setDate] = useState(searchParams.get("date") || "");
  const [eventName, setEventName] = useState("");
  const [startTime, setStartTime] = useState(searchParams.get("startTime") || "");
  const [equipment, setEquipment] = useState({ projector: false, microphone: false, extraChairsCount: 0 });
  const [attendeeLimit, setAttendeeLimit] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [message, setMessage] = useState('');

  const user = JSON.parse(localStorage.getItem('user')) || {};
  const userRole = user.role || 'student';

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/venues`)
      .then((res) => res.json())
      .then((data) => {
        let filtered = Array.isArray(data) ? data : [];
        filtered = filtered.filter(v => {
          if (!v.allowed_roles) return true;
          return v.allowed_roles.split(',').includes(userRole);
        });
        setVenues(filtered);
      })
      .catch(() => setVenues([]));
  }, []);

  const addOneHour = (timeValue) => {
    const [hours, minutes] = timeValue.split(":").map(Number);
    const nextHours = (hours + 1).toString().padStart(2, "0");
    return `${nextHours}:${minutes.toString().padStart(2, "0")}:00`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const token = localStorage.getItem("token");
    if (!token) {
      setMessage("Please login first to create a reservation.");
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/reservations`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          venueId: Number(venueId),
          eventName,
          reservationDate: date,
          startTime: `${startTime}:00`,
          endTime: addOneHour(startTime),
          equipment,
          attendeeLimit: attendeeLimit ? parseInt(attendeeLimit) : null,
          isPublic
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to create reservation.");
      }

      setMessage("Reservation created successfully.");
      setVenueId("");
      setDate("");
      setEventName("");
      setStartTime('');
      setAttendeeLimit('');
      setIsPublic(false);
      setEquipment({ projector: false, microphone: false, extraChairsCount: 0 });
    } catch (error) {
      setMessage(error.message || "Failed to create reservation.");
    }
  };

  return (
  <div className="reservation-container">
    <div className="reservation-card">

      <h2 className="reservation-title center">
        Create Reservation
      </h2>

      <form className="reservation-form" onSubmit={handleSubmit}>

        
        <label>Select Venue</label>
        <select
          value={venueId}
          onChange={(e) => setVenueId(e.target.value)}
          required
        >
          <option value="">-- Choose Venue --</option>
          {venues.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>

        
        <label>Select Date</label>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
        />

        
        <label>Select Time</label>
        <select
          value={startTime}
          onChange={(e) => setStartTime(e.target.value)}
          required
        >
          <option value="">-- Choose Time --</option>
          {Array.from({ length: 16 }).map((_, i) => {
            const hour = (8 + i).toString().padStart(2, '0');
            return <option key={hour} value={`${hour}:00`}>{`${hour}:00`}</option>;
          })}
        </select>

        
        <label>Event / Purpose</label>
        <input
          type="text"
          placeholder="Study / Meeting..."
          value={eventName}
          onChange={(e) => setEventName(e.target.value)}
          required
        />

        {userRole !== 'student' && (() => {
          const selectedVenue = venues.find(v => v.id === Number(venueId));
          const maxCap = selectedVenue ? selectedVenue.capacity : 0;
          return (
            <>
              <label>Attendee Limit {maxCap > 0 && <span style={{fontWeight: 'normal', color: '#6b7280', fontSize: '0.85rem'}}>(Venue capacity: {maxCap})</span>}</label>
              <input
                type="number"
                min="1"
                max={maxCap || undefined}
                placeholder={maxCap ? `Max ${maxCap} persons` : 'Select a venue first'}
                value={attendeeLimit}
                onChange={(e) => {
                  const val = parseInt(e.target.value) || '';
                  if (val && maxCap && val > maxCap) {
                    setAttendeeLimit(maxCap.toString());
                  } else {
                    setAttendeeLimit(e.target.value);
                  }
                }}
                disabled={!venueId}
              />
              <label className="equipment-label" style={{cursor:'pointer', display:'flex', alignItems:'center', gap:'8px', marginTop:'0.5rem', padding:'10px', background: isPublic ? '#ecfdf5' : '#f9fafb', border: isPublic ? '2px solid #10b981' : '1px solid #e5e7eb', borderRadius:'8px'}}>
                <input type="checkbox" checked={isPublic} onChange={e => setIsPublic(e.target.checked)} />
                Publish as a campus-wide event (RSVP open)
              </label>
              <fieldset className="equipment-group">
                <legend>Equipment Request</legend>
                <label className="equipment-label">
                  <input type="checkbox" checked={equipment.projector} onChange={e => setEquipment({...equipment, projector: e.target.checked})} />
                  Projector
                </label>
                <label className="equipment-label">
                  <input type="checkbox" checked={equipment.microphone} onChange={e => setEquipment({...equipment, microphone: e.target.checked})} />
                  Microphone
                </label>
                <label className="equipment-label">
                  <span>Extra Chairs:</span>
                  <input type="number" min="0" max="100" value={equipment.extraChairsCount} onChange={e => setEquipment({...equipment, extraChairsCount: parseInt(e.target.value)||0})} />
                </label>
              </fieldset>
            </>
          );
        })()}

        <button className="reservation-btn">
          Confirm Reservation
        </button>

      </form>
      {message ? <p className="reservation-message">{message}</p> : null}
    </div>
  </div>
);
}

export default CreateReservation;