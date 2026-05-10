import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../App.jsx';
import './UserBookings.css';

const UserBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchBookings = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/reservations/my-bookings`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to fetch bookings');
      
      setBookings(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const [cancelingId, setCancelingId] = useState(null);
  const [successMsg, setSuccessMsg] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});

  const startEdit = (booking) => {
    setEditingId(booking.id);
    setEditForm({
      eventName: booking.event_name,
      attendeeLimit: booking.attendee_limit || '',
      isPublic: booking.is_public ? true : false,
      reservationDate: booking.reservation_date ? new Date(booking.reservation_date).toISOString().split('T')[0] : '',
      startTime: booking.start_time ? booking.start_time.substring(0, 5) : '',
      endTime: booking.end_time ? booking.end_time.substring(0, 5) : ''
    });
  };

  const handleSaveEdit = async (id) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/reservations/${id}/update`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(editForm)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Update failed');
      setEditingId(null);
      setSuccessMsg('Reservation updated successfully.');
      setTimeout(() => setSuccessMsg(''), 3000);
      fetchBookings();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm("Are you sure you want to cancel this booking?")) return;
    
    setCancelingId(id);
    setSuccessMsg("");
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/reservations/${id}/cancel`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Cancellation failed');
      
      // Update UI immediately
      setBookings(bookings.map(b => b.id === id ? { ...b, status: 'cancelled' } : b));
      setSuccessMsg("Reservation cancelled successfully.");
      
      // Auto dismiss success message after 3 seconds
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (err) {
      alert(err.message);
    } finally {
      setCancelingId(null);
    }
  };

  if (loading) return <div className="bookings-loader">Loading your bookings...</div>;

  return (
    <div className="bookings-container">
      <div className="bookings-header">
        <h2>My Bookings</h2>
        <p>Manage all your upcoming and past venue reservations.</p>
      </div>

      {error && <div className="bookings-error">{error}</div>}
      {successMsg && <div className="bookings-success" style={{color:'#10b981', padding:'10px', background:'#ecfdf5', borderRadius:'8px', textAlign:'center', marginBottom:'15px', fontWeight:'600'}}>{successMsg}</div>}

      {bookings.length === 0 && !error ? (
        <div className="bookings-empty">
          <svg className="bookings-empty-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
          </svg>
          <p>You have no reservations yet.</p>
        </div>
      ) : (
        <div className="bookings-grid">
          {bookings.map((booking) => {
            const isCancelled = booking.status === 'cancelled';
            const isActive = booking.status === 'upcoming' || booking.status === 'pending_approval';

            return (
              <div key={booking.id} className={`booking-card ${isCancelled ? 'cancelled' : ''}`}>
                <div className="booking-card-header">
                  <h3 className="booking-event-name">{booking.event_name}</h3>
                  <span className={`status-badge status-${booking.status}`}>
                    {booking.status === 'cancelled' ? 'Rejected / Cancelled' : booking.status.replace('_', ' ')}
                  </span>
                </div>
                {booking.admin_comment && booking.status === 'cancelled' && (
                  <p style={{ fontSize: '0.85rem', color: '#991b1b', background: '#fee2e2', padding: '8px 12px', borderRadius: '6px', margin: '8px 0 0' }}>
                    <strong>Admin feedback:</strong> {booking.admin_comment}
                  </p>
                )}
                
                <div className="booking-details">
                  <div className="detail-item">
                    <strong>Venue:</strong> {booking.venue_name} ({booking.venue_type.replace('_', ' ')})
                  </div>
                  <div className="detail-item">
                    <strong>Location:</strong> {booking.location}
                  </div>
                  <div className="detail-item">
                    <strong>Date:</strong> {new Date(booking.reservation_date).toLocaleDateString()}
                  </div>
                  <div className="detail-item time">
                    <strong>Time:</strong> {booking.start_time.substring(0,5)} - {booking.end_time.substring(0,5)}
                  </div>
                  {(booking.projector || booking.microphone || booking.extra_chairs_count > 0) && (
                    <div className="detail-item equipment">
                      <strong>Equipment:</strong> {[
                        booking.projector ? 'Projector' : null,
                        booking.microphone ? 'Microphone' : null,
                        booking.extra_chairs_count > 0 ? `${booking.extra_chairs_count} Extra Chairs` : null
                      ].filter(Boolean).join(', ')}
                    </div>
                  )}
                </div>

                {isActive && (
                  <div className="booking-actions" style={{display:'flex', gap:'8px'}}>
                    {editingId === booking.id ? (
                      <div style={{width:'100%', display:'flex', flexDirection:'column', gap:'8px'}}>
                        <input
                          type="text"
                          value={editForm.eventName}
                          onChange={e => setEditForm({...editForm, eventName: e.target.value})}
                          placeholder="Event name"
                          style={{padding:'8px', borderRadius:'6px', border:'1px solid #d1d5db', width:'100%', boxSizing:'border-box'}}
                        />
                        <div style={{display:'flex', gap:'8px'}}>
                          <input type="date" value={editForm.reservationDate}
                            onChange={e => setEditForm({...editForm, reservationDate: e.target.value})}
                            style={{padding:'8px', borderRadius:'6px', border:'1px solid #d1d5db', flex:1, boxSizing:'border-box'}} />
                          <input type="time" value={editForm.startTime}
                            onChange={e => setEditForm({...editForm, startTime: e.target.value})}
                            style={{padding:'8px', borderRadius:'6px', border:'1px solid #d1d5db', flex:1, boxSizing:'border-box'}} />
                          <input type="time" value={editForm.endTime}
                            onChange={e => setEditForm({...editForm, endTime: e.target.value})}
                            style={{padding:'8px', borderRadius:'6px', border:'1px solid #d1d5db', flex:1, boxSizing:'border-box'}} />
                        </div>
                        <p style={{margin:0, fontSize:'0.75rem', color:'#f59e0b'}}>Changing date/time will re-trigger admin approval.</p>
                        <input
                          type="number"
                          value={editForm.attendeeLimit}
                          onChange={e => setEditForm({...editForm, attendeeLimit: e.target.value})}
                          placeholder="Attendee limit"
                          min="1"
                          style={{padding:'8px', borderRadius:'6px', border:'1px solid #d1d5db', width:'100%', boxSizing:'border-box'}}
                        />
                        <label style={{display:'flex', alignItems:'center', gap:'6px', fontSize:'0.85rem', cursor:'pointer'}}>
                          <input type="checkbox" checked={editForm.isPublic} onChange={e => setEditForm({...editForm, isPublic: e.target.checked})} />
                          Public event (visible to students)
                        </label>
                        <div style={{display:'flex', gap:'8px'}}>
                          <button
                            onClick={() => handleSaveEdit(booking.id)}
                            style={{flex:1, padding:'8px', background:'#10b981', color:'#fff', border:'none', borderRadius:'6px', cursor:'pointer', fontWeight:'500'}}
                          >Save</button>
                          <button
                            onClick={() => setEditingId(null)}
                            style={{flex:1, padding:'8px', background:'#6b7280', color:'#fff', border:'none', borderRadius:'6px', cursor:'pointer', fontWeight:'500'}}
                          >Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <button
                          style={{flex:1, padding:'8px', background:'#3b82f6', color:'#fff', border:'none', borderRadius:'6px', cursor:'pointer', fontWeight:'500'}}
                          onClick={() => startEdit(booking)}
                        >Edit</button>
                        <button 
                          className="cancel-btn" 
                          style={{ flex:1, opacity: cancelingId === booking.id ? 0.6 : 1 }}
                          onClick={() => handleCancel(booking.id)}
                          disabled={cancelingId === booking.id}
                        >
                          {cancelingId === booking.id ? "Canceling..." : "Cancel"}
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default UserBookings;
