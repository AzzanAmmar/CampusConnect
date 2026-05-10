import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { API_BASE_URL } from '../App.jsx';
import './BrowseVenues.css';

const mockImages = [
  "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=600&q=80",
  "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=600&q=80",
  "https://images.unsplash.com/photo-1517502884422-41eaead166d4?auto=format&fit=crop&w=600&q=80"
];

const UserEvents = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [ticketModal, setTicketModal] = useState(null);

  const currentUser = JSON.parse(localStorage.getItem('user')) || {};

  const fetchEvents = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/events`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to fetch events');

      setEvents(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleAction = async (id) => {
    setError('');
    setSuccessMsg('');
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/events/${id}/rsvp`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Action failed');

      fetchEvents(); // Refresh capacity

      if (data.status === 'registered' && data.ticketCode) {
        setTicketModal(data);
      } else {
        setSuccessMsg(data.message);
        setTimeout(() => setSuccessMsg(''), 4000);
      }

    } catch (err) {
      setError(err.message);
      setTimeout(() => setError(''), 4000);
    }
  };

  const closeTicket = () => setTicketModal(null);

  if (loading) return <div className="admin-loading">Loading events...</div>;

  return (
    <div className="browse-container">
      <h1 className="browse-title">Discover Events</h1>
      <p className="browse-subtitle">Browse student and club events happening on campus. Register to secure your digital ticket, or join the waitlist if an event is full.</p>

      {error && <div style={{ background: '#fee2e2', color: '#ef4444', padding: '12px', borderRadius: '8px', marginBottom: '15px' }}>{error}</div>}
      {successMsg && <div style={{ background: '#ecfdf5', color: '#10b981', padding: '12px', borderRadius: '8px', marginBottom: '15px' }}>{successMsg}</div>}

      <div className="venue-grid">
        {events.length === 0 ? (
          <div className="empty-state">No upcoming events are available right now.</div>
        ) : (
          events.map((evt, index) => {
            const effectiveCap = evt.effective_capacity || evt.attendee_limit || evt.capacity;
            const isFull = evt.registered_count >= effectiveCap;
            const isOwner = parseInt(evt.user_id) === parseInt(currentUser.id);
            const imgUrl = mockImages[index % mockImages.length];

            return (
              <div key={evt.id} className="venue-card">
                <div className="venue-card-img-container">
                  <img src={imgUrl} alt={evt.event_name} className="venue-card-img" />
                  {isFull && <span style={{ position: 'absolute', top: '10px', right: '10px', background: '#ef4444', color: '#fff', padding: '5px 10px', borderRadius: '15px', fontSize: '0.8rem', fontWeight: 'bold' }}>Event Full</span>}
                </div>
                <div className="venue-card-content">
                  <h3 className="venue-card-title">{evt.event_name}</h3>

                  {evt.first_name && (
                    <div className="venue-info-row">
                      <svg className="venue-icon" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd"></path></svg>
                      <span>{isOwner ? 'You (Organizer)' : `Organized by ${evt.first_name} ${evt.last_name}`}</span>
                    </div>
                  )}

                  <div className="venue-info-row">
                    <svg className="venue-icon" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd"></path></svg>
                    <span>{evt.venue_name} ({evt.location})</span>
                  </div>

                  <div className="venue-info-row">
                    <svg className="venue-icon" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd"></path></svg>
                    <span>{new Date(evt.reservation_date).toLocaleDateString()} {evt.start_time.substring(0, 5)}</span>
                  </div>

                  <div className="venue-info-row">
                    <svg className="venue-icon" fill="currentColor" viewBox="0 0 20 20"><path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z"></path></svg>
                    <span>{evt.registered_count} / {effectiveCap} Registered</span>
                  </div>

                  {isOwner ? (
                    <div style={{marginTop:'10px', padding:'8px 16px', background:'#f0fdf4', border:'1px solid #86efac', borderRadius:'6px', color:'#166534', fontWeight:'600', textAlign:'center'}}>
                      ✅ Your Event
                    </div>
                  ) : (
                    <button
                      className="view-btn"
                      style={{ background: isFull ? '#f59e0b' : '#3b82f6', marginTop: '10px' }}
                      onClick={() => handleAction(evt.id)}
                    >
                      {isFull ? 'Join Waitlist' : 'RSVP / Register'}
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {ticketModal && (
        <div className="modal-overlay" onClick={closeTicket}>
          <div className="modal-box" style={{ textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={closeTicket}>✕</button>
            <div style={{ fontSize: '3rem', margin: '10px 0' }}>🎟️</div>
            <h2 className="modal-title" style={{ color: '#10b981' }}>Registration Successful!</h2>
            <p>You have secured your spot for the event.</p>
            <div style={{ background: '#f8fafc', border: '2px dashed #cbd5e1', padding: '20px', margin: '20px 0', borderRadius: '10px' }}>
              <p style={{ margin: '0', fontSize: '0.9rem', color: '#64748b' }}>Your Digital Ticket Code</p>
              <h1 style={{ margin: '5px 0', color: '#0f172a', letterSpacing: '2px' }}>{ticketModal.ticketCode}</h1>
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: '16px' }}>
                <QRCodeSVG value={ticketModal.ticketCode} size={160} level="H" />
              </div>
              <p style={{ margin: '10px 0 0', fontSize: '0.8rem', color: '#94a3b8' }}>Scan this QR code at the event entrance</p>
            </div>
            <button onClick={closeTicket} style={{ background: '#3b82f6', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', width: '100%' }}>
              Awesome!
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserEvents;
