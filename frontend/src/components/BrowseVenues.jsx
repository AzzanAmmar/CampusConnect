import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./BrowseVenues.css";

function BrowseVenues() {
  const navigate = useNavigate();
  const [venues, setVenues] = useState([]);
  const [error, setError] = useState("");
  const user = JSON.parse(localStorage.getItem('user')) || {};
  const userRole = user.role || 'student';
  
  // Availability Modal State
  const [selectedVenue, setSelectedVenue] = useState(null);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [bookedSlots, setBookedSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  // PBI 19: Equipment filters
  const [filterProjector, setFilterProjector] = useState(false);
  const [filterMicrophone, setFilterMicrophone] = useState(false);
  const [filterExtraChairs, setFilterExtraChairs] = useState(false);

  const ALL_SLOTS = ["09:00","10:00","11:00","12:00","13:00","14:00","15:00","16:00","17:00"];

  useEffect(() => {
    const token = localStorage.getItem("token");
    fetch("http://localhost:5000/api/venues", {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error(data?.message || "Unable to load venues.");
        
        let filtered = Array.isArray(data) ? data : [];
        // Hide inactive venues (PBI 18)
        filtered = filtered.filter(v => v.is_active !== 0);
        filtered = filtered.filter(v => {
          if (!v.allowed_roles) return true;
          return v.allowed_roles.split(',').includes(userRole);
        });
        setVenues(filtered);
      })
      .catch((err) => {
        setError(err.message || "Unable to load venues.");
        setVenues([]);
      });
  }, []);

  const openModal = (venue) => {
    setSelectedVenue(venue);
    fetchAvailability(venue.id, selectedDate);
  };

  const closeModal = () => {
    setSelectedVenue(null);
  };

  const handleDateChange = (e) => {
    const newDate = e.target.value;
    setSelectedDate(newDate);
    if (selectedVenue) {
      fetchAvailability(selectedVenue.id, newDate);
    }
  };

  const fetchAvailability = async (venueId, date) => {
    setLoadingSlots(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`http://localhost:5000/api/reservations/venue/${venueId}?date=${date}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to fetch slots");
      
      // Extract booked start times (e.g. "09:00:00" -> "09:00")
      const booked = data.map(r => r.start_time.substring(0, 5));
      setBookedSlots(booked);
    } catch (err) {
      console.error(err);
      setBookedSlots([]); // Fallback to none on error
    } finally {
      setLoadingSlots(false);
    }
  };

  const proceedToBook = (slot) => {
    // Encode parameters to auto-fill Create Reservation properly
    const params = new URLSearchParams({
      venueId: selectedVenue.id,
      date: selectedDate,
      startTime: slot
    });
    navigate(`/app/reservations/new?${params.toString()}`);
  };

const mockImages = [
  "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=600&q=80", 
  "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=600&q=80",
  "https://images.unsplash.com/photo-1517502884422-41eaead166d4?auto=format&fit=crop&w=600&q=80",
  "https://images.unsplash.com/photo-1577415124269-b911dd91f1c1?auto=format&fit=crop&w=600&q=80"
];

  return (
    <div className="browse-container">
      <h1 className="browse-title">Browse Venues</h1>
      <p className="browse-subtitle">Select a venue to view and reserve availability.</p>

      {error ? <p className="browse-error">{error}</p> : null}

      <div className="equipment-filters" style={{ display: 'flex', gap: '16px', marginBottom: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
        <span style={{ fontWeight: '600', color: '#374151' }}>Filter by Equipment:</span>
        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
          <input type="checkbox" checked={filterProjector} onChange={e => setFilterProjector(e.target.checked)} /> Projector
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
          <input type="checkbox" checked={filterMicrophone} onChange={e => setFilterMicrophone(e.target.checked)} /> Microphone
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
          <input type="checkbox" checked={filterExtraChairs} onChange={e => setFilterExtraChairs(e.target.checked)} /> Extra Chairs
        </label>
      </div>

      <div className="venue-grid">
        {venues.filter(v => {
          if (filterProjector && !v.has_projector) return false;
          if (filterMicrophone && !v.has_microphone) return false;
          if (filterExtraChairs && !v.has_extra_chairs) return false;
          return true;
        }).map((v, index) => {
          const imgUrl = mockImages[index % mockImages.length];
          return (
            <div key={v.id} className="venue-card">
              <div className="venue-card-img-container">
                <img src={imgUrl} alt={v.name} className="venue-card-img" />
              </div>
              <div className="venue-card-content">
                <h3 className="venue-card-title">{v.name}</h3>
                
                <div className="venue-info-row">
                  <svg className="venue-icon" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd"></path></svg>
                  <span><strong>Location:</strong> {v.location}</span>
                </div>

                <div className="venue-info-row">
                  <svg className="venue-icon" fill="currentColor" viewBox="0 0 20 20"><path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z"></path></svg>
                  <span><strong>Capacity:</strong> {v.capacity}</span>
                </div>

                <div className="venue-info-row">
                  <svg className="venue-icon" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd"></path></svg>
                  <span><strong>Type:</strong> {v.type?.replace("_", " ")}</span>
                </div>

                {(v.has_projector || v.has_microphone || v.has_extra_chairs) && (
                  <div className="venue-info-row">
                    <svg className="venue-icon" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd"></path></svg>
                    <span><strong>Equipment:</strong> {[
                      v.has_projector ? 'Projector' : null,
                      v.has_microphone ? 'Microphone' : null,
                      v.has_extra_chairs ? 'Extra Chairs' : null
                    ].filter(Boolean).join(', ')}</span>
                  </div>
                )}

                <button className="view-btn" onClick={() => openModal(v)}>
                  View Availability
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Availability Read-Only Modal */}
      {selectedVenue && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={closeModal}>✕</button>
            <h2 className="modal-title">{selectedVenue.name} - Availability</h2>
            <p className="modal-meta">📍 {selectedVenue.location}</p>

            <div className="availability-picker">
              <label><strong>Select Date:</strong></label>
              <input 
                type="date" 
                value={selectedDate} 
                onChange={handleDateChange} 
                className="date-picker-input"
              />
            </div>

            <div className="slots-grid">
              {loadingSlots ? (
                <p>Loading slots...</p>
              ) : (
                ALL_SLOTS.map(slot => {
                  const isBooked = bookedSlots.includes(slot);
                  return (
                    <div key={slot} className={`slot-card ${isBooked ? 'booked' : 'available'}`}>
                      <span className="slot-time">{slot}</span>
                      {isBooked ? (
                        <span className="slot-status-label">Booked</span>
                      ) : (
                        <button className="slot-book-btn" onClick={() => proceedToBook(slot)}>
                          Select
                        </button>
                      )}
                    </div>
                  )
                })
              )}
            </div>
            
          </div>
        </div>
      )}
    </div>
  );
}

export default BrowseVenues;
