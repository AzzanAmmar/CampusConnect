import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../App.jsx';
import './AdminVenues.css';

const AdminVenues = () => {
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState('');
  const [error, setError] = useState('');
  
  // Toggle form
  const [showForm, setShowForm] = useState(false);
  
  // Form State
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    capacity: '',
    type: 'other',
    allowedRoles: ['student', 'staff', 'club_organizer'],
    hasProjector: false,
    hasMicrophone: false,
    hasExtraChairs: false
  });
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchVenues = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/venues`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to fetch venues');
      setVenues(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVenues();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRoleChange = (e) => {
    const value = e.target.value;
    const checked = e.target.checked;
    setFormData(prev => {
      let activeRoles = prev.allowedRoles || [];
      if (checked && !activeRoles.includes(value)) {
        activeRoles = [...activeRoles, value];
      } else if (!checked) {
        activeRoles = activeRoles.filter(r => r !== value);
      }
      return { ...prev, allowedRoles: activeRoles };
    });
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      const method = editingId ? 'PUT' : 'POST';
      const url = editingId 
        ? `${API_BASE_URL}/api/venues/${editingId}`
        : `${API_BASE_URL}/api/venues`;

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...formData,
          capacity: parseInt(formData.capacity, 10),
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to save venue');

      setActionMessage(editingId ? 'Venue successfully updated.' : 'Venue successfully added.');
      setFormData({ name: '', location: '', capacity: '', type: 'other', allowedRoles: ['student', 'staff', 'club_organizer'], hasProjector: false, hasMicrophone: false, hasExtraChairs: false });
      setEditingId(null);
      setShowForm(false);
      fetchVenues(); // Refresh list
      
      setTimeout(() => setActionMessage(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (venue) => {
    setFormData({
      name: venue.name,
      location: venue.location,
      capacity: venue.capacity.toString(),
      type: venue.type || 'other',
      allowedRoles: venue.allowed_roles ? venue.allowed_roles.split(',') : ['student', 'staff', 'club_organizer'],
      hasProjector: !!venue.has_projector,
      hasMicrophone: !!venue.has_microphone,
      hasExtraChairs: !!venue.has_extra_chairs
    });
    setEditingId(venue.id);
    setShowForm(true);
  };

  const toggleActive = async (id) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/venues/${id}/toggle-active`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setVenues(venues.map(v => v.id === id ? { ...v, is_active: data.is_active } : v));
      setActionMessage(data.message);
      setTimeout(() => setActionMessage(''), 3000);
    } catch (err) { alert(err.message); }
  };

  const handleCancelForm = () => {
    setFormData({ name: '', location: '', capacity: '', type: 'other', allowedRoles: ['student', 'staff', 'club_organizer'], hasProjector: false, hasMicrophone: false, hasExtraChairs: false });
    setEditingId(null);
    setShowForm(!showForm);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this venue? Future bookings may be affected.")) return;
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/venues/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to delete venue');
      
      setVenues(venues.filter(v => v.id !== id));
      setActionMessage('Venue deleted successfully');
      setTimeout(() => setActionMessage(''), 3000);
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="admin-venues-container">
      <div className="admin-header-flex">
        <div>
          <h2>Venue Management</h2>
          <p>Supervise bookable spaces, add new venues, or manage existing ones.</p>
        </div>
        <button 
          className="admin-btn-primary"
          onClick={handleCancelForm}
        >
          {showForm ? 'Cancel Form' : '+ Add New Venue'}
        </button>
      </div>

      {error && <div className="admin-error-banner">{error}</div>}
      {actionMessage && <div className="admin-success-banner">{actionMessage}</div>}

      {showForm && (
        <div className="admin-venue-form-card">
          <h3>{editingId ? 'Edit Campus Venue' : 'Add Campus Venue'}</h3>
          <form onSubmit={handleAddSubmit} className="admin-grid-form">
            <div className="form-group">
              <label>Venue Name</label>
              <input type="text" name="name" placeholder="e.g. Main Auditorium" value={formData.name} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Location / Building</label>
              <input type="text" name="location" placeholder="e.g. Engineering Block B" value={formData.location} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Capacity (Persons)</label>
              <input type="number" name="capacity" min="1" value={formData.capacity} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Venue Type</label>
              <select name="type" value={formData.type} onChange={handleChange}>
                <option value="auditorium">Auditorium</option>
                <option value="lab">Laboratory</option>
                <option value="sports_hall">Sports Hall</option>
                <option value="study_room">Study Room</option>
                <option value="other">Other</option>
              </select>
            </div>
            
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label>Available Equipment</label>
              <div style={{ display: 'flex', gap: '20px', marginTop: '8px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 'normal', fontSize: '0.95rem' }}>
                  <input type="checkbox" checked={formData.hasProjector} onChange={e => setFormData({...formData, hasProjector: e.target.checked})} style={{ width: '18px', height: '18px', cursor: 'pointer' }} />
                  Projector
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 'normal', fontSize: '0.95rem' }}>
                  <input type="checkbox" checked={formData.hasMicrophone} onChange={e => setFormData({...formData, hasMicrophone: e.target.checked})} style={{ width: '18px', height: '18px', cursor: 'pointer' }} />
                  Microphone
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 'normal', fontSize: '0.95rem' }}>
                  <input type="checkbox" checked={formData.hasExtraChairs} onChange={e => setFormData({...formData, hasExtraChairs: e.target.checked})} style={{ width: '18px', height: '18px', cursor: 'pointer' }} />
                  Extra Chairs
                </label>
              </div>
            </div>

            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label>Allowed User Roles (Who can book this venue?)</label>
              <div style={{ display: 'flex', gap: '20px', marginTop: '8px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 'normal', fontSize: '0.95rem' }}>
                  <input type="checkbox" value="student" checked={(formData.allowedRoles||[]).includes('student')} onChange={handleRoleChange} style={{ width: '18px', height: '18px', cursor: 'pointer' }} /> 
                  Students
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 'normal', fontSize: '0.95rem' }}>
                  <input type="checkbox" value="staff" checked={(formData.allowedRoles||[]).includes('staff')} onChange={handleRoleChange} style={{ width: '18px', height: '18px', cursor: 'pointer' }} /> 
                  Staff
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 'normal', fontSize: '0.95rem' }}>
                  <input type="checkbox" value="club_organizer" checked={(formData.allowedRoles||[]).includes('club_organizer')} onChange={handleRoleChange} style={{ width: '18px', height: '18px', cursor: 'pointer' }} /> 
                  Club Organizers
                </label>
              </div>
            </div>

            <div className="form-group form-actions" style={{ gridColumn: '1 / -1' }}>
              <button type="submit" disabled={saving} className="admin-btn-primary">
                {saving ? 'Saving...' : (editingId ? 'Update Venue' : 'Save Venue')}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="admin-loading">Loading venues...</div>
      ) : (
        <div className="admin-venues-grid">
          {venues.length === 0 && !showForm ? (
            <div className="empty-state">No venues created yet. Click Add New Venue to get started.</div>
          ) : (
            venues.map(venue => (
              <div key={venue.id} className="venue-card" style={{ opacity: venue.is_active === 0 ? 0.6 : 1 }}>
                <div className="venue-card-header">
                  <h4>{venue.name}</h4>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <span className="venue-type-badge">{venue.type}</span>
                    <span style={{
                      padding: '3px 8px', borderRadius: '10px', fontSize: '0.7rem', fontWeight: '600',
                      background: venue.is_active !== 0 ? '#d1fae5' : '#fee2e2',
                      color: venue.is_active !== 0 ? '#065f46' : '#991b1b'
                    }}>{venue.is_active !== 0 ? 'Active' : 'Inactive'}</span>
                  </div>
                </div>
                <div className="venue-card-body">
                  <p><strong>Location:</strong> {venue.location}</p>
                  <p><strong>Capacity:</strong> {venue.capacity} persons</p>
                  {(venue.has_projector || venue.has_microphone || venue.has_extra_chairs) && (
                    <p><strong>Equipment:</strong> {[
                      venue.has_projector ? 'Projector' : null,
                      venue.has_microphone ? 'Microphone' : null,
                      venue.has_extra_chairs ? 'Extra Chairs' : null
                    ].filter(Boolean).join(', ')}</p>
                  )}
                </div>
                <div className="venue-actions" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button onClick={() => startEdit(venue)} style={{flex:1, background: '#3b82f6', color: '#fff', border: 'none', padding: '8px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: '500'}}>
                     Edit
                  </button>
                  <button onClick={() => toggleActive(venue.id)} style={{flex:1, background: venue.is_active !== 0 ? '#f59e0b' : '#10b981', color: '#fff', border: 'none', padding: '8px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: '500'}}>
                     {venue.is_active !== 0 ? 'Deactivate' : 'Activate'}
                  </button>
                  <button onClick={() => handleDelete(venue.id)} className="delete-btn" style={{flex:1}}>
                     Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default AdminVenues;
