import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../App.jsx';
import './AdminEquipment.css';

const AdminEquipment = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  const fetchRequests = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/equipment`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to fetch equipment requests');
      setRequests(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRequests(); }, []);

  const handleStatus = async (id, status) => {
    const action = status === 'approved' ? 'approve' : 'reject';
    if (!window.confirm(`Are you sure you want to ${action} this equipment request?`)) return;
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/equipment/${id}/status`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to update status');
      setRequests(requests.map(r => r.id === id ? { ...r, status } : r));
    } catch (err) { alert(err.message); }
  };

  const getFiltered = () => {
    if (filter === 'pending') return requests.filter(r => r.status === 'pending');
    if (filter === 'approved') return requests.filter(r => r.status === 'approved');
    if (filter === 'rejected') return requests.filter(r => r.status === 'rejected');
    return requests;
  };

  const getEquipmentList = (r) => {
    const items = [];
    if (r.projector) items.push('Projector');
    if (r.microphone) items.push('Microphone');
    if (r.extra_chairs_count > 0) items.push(`${r.extra_chairs_count} Extra Chairs`);
    return items.length > 0 ? items.join(', ') : 'None';
  };

  if (loading) return <div className="admin-loading">Loading equipment requests...</div>;

  return (
    <div className="admin-equipment-container">
      <div className="admin-equipment-header">
        <div>
          <h2 className="admin-page-title">Equipment Requests</h2>
          <p>Review and manage equipment requests for venue reservations.</p>
        </div>
        <div className="admin-equipment-filters">
          <button className={`eq-filter-btn ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>All</button>
          <button className={`eq-filter-btn ${filter === 'pending' ? 'active' : ''}`} onClick={() => setFilter('pending')}>Pending</button>
          <button className={`eq-filter-btn ${filter === 'approved' ? 'active' : ''}`} onClick={() => setFilter('approved')}>Approved</button>
          <button className={`eq-filter-btn ${filter === 'rejected' ? 'active' : ''}`} onClick={() => setFilter('rejected')}>Rejected</button>
        </div>
      </div>

      {error && <p style={{color: '#ef4444', background: '#fee2e2', padding: '10px', borderRadius: '8px'}}>{error}</p>}

      {getFiltered().length === 0 ? (
        <div className="admin-equipment-empty">No equipment requests match the selected filter.</div>
      ) : (
        <div className="admin-equipment-table-wrapper">
          <table className="admin-equipment-table">
            <thead>
              <tr>
                <th>Requester</th>
                <th>Event</th>
                <th>Venue</th>
                <th>Date</th>
                <th>Equipment</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {getFiltered().map(r => (
                <tr key={r.id}>
                  <td>
                    <div className="eq-requester">{r.first_name} {r.last_name}</div>
                    <div className="eq-email">{r.email}</div>
                  </td>
                  <td>{r.event_name}</td>
                  <td>{r.venue_name}</td>
                  <td>{new Date(r.reservation_date).toLocaleDateString()}<br/><span className="eq-time">{r.start_time} - {r.end_time}</span></td>
                  <td className="eq-items">{getEquipmentList(r)}</td>
                  <td>
                    <span className={`eq-status-badge eq-status-${r.status}`}>
                      {r.status}
                    </span>
                  </td>
                  <td>
                    {r.status === 'pending' ? (
                      <div className="eq-actions">
                        <button onClick={() => handleStatus(r.id, 'approved')} className="eq-btn eq-approve">Approve</button>
                        <button onClick={() => handleStatus(r.id, 'rejected')} className="eq-btn eq-reject">Reject</button>
                      </div>
                    ) : (
                      <span className="eq-settled">--</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminEquipment;
