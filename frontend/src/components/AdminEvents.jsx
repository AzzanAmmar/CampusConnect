import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../App.jsx';
import './AdminEvents.css'; 

const mockImages = [
  "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=500&q=60", 
  "https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=500&q=60", 
  "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=500&q=60", 
  "https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=500&q=60", 
  "https://images.unsplash.com/photo-1551818255-e6e10975bc17?auto=format&fit=crop&w=500&q=60"  
];

const AdminEvents = () => {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [rejectComment, setRejectComment] = useState('');
  const [rejectingId, setRejectingId] = useState(null);
  const [attendeeModal, setAttendeeModal] = useState(null);
  const [attendees, setAttendees] = useState([]);

  const fetchReservations = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/reservations`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to fetch reservations');
      setReservations(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReservations();
  }, []);

  const handleApprove = async (id, currentIsPublic) => {
    if (!window.confirm('Are you sure you want to approve this reservation?')) return;
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/reservations/${id}/approve`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublic: currentIsPublic })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Approve failed');
      setReservations(reservations.map(r => r.id === id ? { ...r, status: 'upcoming' } : r));
    } catch (err) { alert(err.message); }
  };

  const handleReject = async (id) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/reservations/${id}/reject`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ comment: rejectComment })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Reject failed');
      setReservations(reservations.map(r => r.id === id ? { ...r, status: 'cancelled', admin_comment: rejectComment } : r));
      setRejectingId(null);
      setRejectComment('');
    } catch (err) { alert(err.message); }
  };

  const viewAttendees = async (reservationId, eventName) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/events/${reservationId}/attendees`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setAttendees(data);
      setAttendeeModal(eventName);
    } catch (err) { alert(err.message); }
  };

  const exportAttendeeCSV = () => {
    const header = 'Name,Email,Status,Ticket Code,Registered At\n';
    const rows = attendees.map(a =>
      `"${a.first_name} ${a.last_name}","${a.email}","${a.status}","${a.ticket_code || ''}","${new Date(a.created_at).toLocaleString()}"`
    ).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `attendees_${attendeeModal}.csv`; a.click();
  };

  const togglePublic = async (id, currentIsPublic) => {
    const newVal = !currentIsPublic;
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/reservations/${id}/update`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ isPublic: newVal })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to update visibility');
      setReservations(reservations.map(r => r.id === id ? { ...r, is_public: newVal ? 1 : 0 } : r));
    } catch (err) {
      alert(err.message);
    }
  };

  const getFilteredEvents = () => {
    if (filter === 'pending') return reservations.filter(r => r.status === 'pending_approval');
    if (filter === 'approved') return reservations.filter(r => r.status === 'upcoming'); // System maps approved to 'upcoming'
    if (filter === 'rejected') return reservations.filter(r => r.status === 'cancelled');
    return reservations;
  };

  if (loading) return <div className="admin-loading">Loading events...</div>;

  return (
    <div className="admin-events-container">
      <div className="admin-events-header">
        <div>
          <h2 className="admin-page-title">Event Approvals</h2>
          <p>Review organization requests, monitor venue usage, and control facility approvals.</p>
        </div>
        <div className="admin-events-filters">
          <button className={`filter-btn ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>All Events</button>
          <button className={`filter-btn ${filter === 'pending' ? 'active' : ''}`} onClick={() => setFilter('pending')}>Pending</button>
          <button className={`filter-btn ${filter === 'approved' ? 'active' : ''}`} onClick={() => setFilter('approved')}>Approved</button>
          <button className={`filter-btn ${filter === 'rejected' ? 'active' : ''}`} onClick={() => setFilter('rejected')}>Rejected</button>
        </div>
      </div>
      
      {error && <p style={{color: '#ef4444', background: '#fee2e2', padding: '10px', borderRadius: '8px'}}>{error}</p>}
      
      <div className="admin-events-grid">
        {getFilteredEvents().length === 0 ? (
          <div className="admin-events-empty">No events match the selected criteria.</div>
        ) : (
          getFilteredEvents().map((r, index) => {
            const imageSrc = mockImages[index % mockImages.length];
            // Format status clearly
            let printStatus = r.status.replace('_', ' ');
            if (r.status === 'upcoming') printStatus = 'approved';
            if (r.status === 'cancelled') printStatus = 'rejected';

            let statusClass = 'pending';
            if (printStatus === 'approved') statusClass = 'approved';
            if (printStatus === 'rejected') statusClass = 'rejected';

            return (
              <div key={r.id} className="admin-event-card">
                <div className="admin-event-image-container">
                  <img src={imageSrc} alt="Event" className="admin-event-image" />
                  <span className={`event-status-badge status-${statusClass}`}>
                    {printStatus}
                  </span>
                </div>
                <div className="admin-event-content">
                  <h3 className="admin-event-name">{r.event_name}</h3>
                  <div className="admin-event-meta-list">
                    <p><strong>Requester:</strong> {r.first_name} {r.last_name} <span style={{fontSize: '0.85rem', color: '#6b7280', textTransform: 'capitalize'}}>({r.role ? r.role.replace('_', ' ') : 'student'})</span></p>
                    <p><strong>Venue:</strong> {r.venue_name}</p>
                    <p><strong>Date:</strong> {new Date(r.reservation_date).toLocaleDateString()}</p>
                    <p><strong>Time:</strong> {r.start_time} to {r.end_time}</p>
                    <p>
                      <strong>Visibility:</strong>{' '}
                      <span style={{ padding: '2px 8px', borderRadius: '10px', fontSize: '0.8rem', fontWeight: '600',
                        background: r.is_public ? '#d1fae5' : '#fef3c7',
                        color: r.is_public ? '#065f46' : '#92400e' }}>
                        {r.is_public ? '🌐 Public Event' : '🔒 Private Booking'}
                      </span>
                    </p>
                    {(r.projector || r.microphone || r.extra_chairs_count > 0) && (
                      <p><strong>Equipment:</strong> {[
                        r.projector ? 'Projector' : null,
                        r.microphone ? 'Microphone' : null,
                        r.extra_chairs_count > 0 ? `${r.extra_chairs_count} Extra Chairs` : null
                      ].filter(Boolean).join(', ')}</p>
                    )}
                  </div>
                  
                  {r.status === 'pending_approval' && (
                    <div className="admin-event-actions">
                      <button onClick={() => handleApprove(r.id, r.is_public)} className="admin-btn approve">Approve Event</button>
                      {rejectingId === r.id ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
                          <textarea
                            placeholder="Rejection reason (optional)..."
                            value={rejectComment}
                            onChange={e => setRejectComment(e.target.value)}
                            style={{ padding: '8px', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.85rem', resize: 'vertical', minHeight: '50px' }}
                          />
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button onClick={() => handleReject(r.id)} className="admin-btn reject" style={{ flex: 1 }}>Confirm Reject</button>
                            <button onClick={() => { setRejectingId(null); setRejectComment(''); }} style={{ flex: 1, padding: '8px', background: '#6b7280', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', fontSize: '0.85rem' }}>Cancel</button>
                          </div>
                        </div>
                      ) : (
                        <button onClick={() => setRejectingId(r.id)} className="admin-btn reject">Reject</button>
                      )}
                    </div>
                  )}
                  {r.admin_comment && r.status === 'cancelled' && (
                    <p style={{ fontSize: '0.85rem', color: '#991b1b', background: '#fee2e2', padding: '8px 12px', borderRadius: '6px', marginTop: '8px' }}>
                      <strong>Admin:</strong> {r.admin_comment}
                    </p>
                  )}
                  {r.status === 'upcoming' && (
                    <div className="admin-event-actions" style={{ gap: '8px' }}>
                      <button
                        onClick={() => togglePublic(r.id, r.is_public)}
                        style={{
                          padding: '8px 14px', border: 'none', borderRadius: '8px', cursor: 'pointer',
                          fontWeight: '600', fontSize: '0.85rem',
                          background: r.is_public ? '#fef3c7' : '#d1fae5',
                          color: r.is_public ? '#92400e' : '#065f46'
                        }}
                      >
                        {r.is_public ? '🔒 Make Private' : '🌐 Make Public'}
                      </button>
                      <button
                        onClick={() => viewAttendees(r.id, r.event_name)}
                        style={{ padding: '8px 14px', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', fontSize: '0.85rem', background: '#eff6ff', color: '#1d4ed8' }}
                      >
                        View Attendees
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>
      {attendeeModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          onClick={() => setAttendeeModal(null)}>
          <div style={{ background: '#fff', borderRadius: '12px', padding: '24px', maxWidth: '600px', width: '90%', maxHeight: '80vh', overflow: 'auto', boxShadow: '0 10px 25px rgba(0,0,0,0.2)' }}
            onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0 }}>Attendees - {attendeeModal}</h3>
              <div style={{ display: 'flex', gap: '8px' }}>
                {attendees.length > 0 && (
                  <button onClick={exportAttendeeCSV} style={{ padding: '6px 14px', background: '#10b981', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: '600', fontSize: '0.8rem' }}>Export CSV</button>
                )}
                <button onClick={() => setAttendeeModal(null)} style={{ background: 'none', border: 'none', fontSize: '1.3rem', cursor: 'pointer' }}>✕</button>
              </div>
            </div>
            {attendees.length === 0 ? (
              <p style={{ color: '#94a3b8', textAlign: 'center', padding: '20px' }}>No attendees registered yet.</p>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', textAlign: 'left' }}>
                    <th style={{ padding: '10px', borderBottom: '1px solid #e2e8f0' }}>Name</th>
                    <th style={{ padding: '10px', borderBottom: '1px solid #e2e8f0' }}>Email</th>
                    <th style={{ padding: '10px', borderBottom: '1px solid #e2e8f0' }}>Status</th>
                    <th style={{ padding: '10px', borderBottom: '1px solid #e2e8f0' }}>Ticket</th>
                  </tr>
                </thead>
                <tbody>
                  {attendees.map(a => (
                    <tr key={a.id}>
                      <td style={{ padding: '10px', borderBottom: '1px solid #f1f5f9' }}>{a.first_name} {a.last_name}</td>
                      <td style={{ padding: '10px', borderBottom: '1px solid #f1f5f9' }}>{a.email}</td>
                      <td style={{ padding: '10px', borderBottom: '1px solid #f1f5f9' }}>
                        <span style={{
                          padding: '3px 8px', borderRadius: '10px', fontSize: '0.75rem', fontWeight: '600',
                          background: a.status === 'registered' ? '#d1fae5' : '#fef3c7',
                          color: a.status === 'registered' ? '#065f46' : '#92400e'
                        }}>{a.status}</span>
                      </td>
                      <td style={{ padding: '10px', borderBottom: '1px solid #f1f5f9', fontFamily: 'monospace', fontSize: '0.8rem' }}>{a.ticket_code || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminEvents;
