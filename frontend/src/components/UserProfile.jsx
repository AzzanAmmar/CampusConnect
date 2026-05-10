import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { API_BASE_URL } from '../App.jsx';
import './UserProfile.css';

const UserProfile = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user')) || {};

  const [formData, setFormData] = useState({
    firstName: user.first_name || user.firstName || '',
    lastName: user.last_name || user.lastName || '',
    email: user.email || '',
    phoneNumber: user.phone_number || '',
    password: ''
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [tickets, setTickets] = useState([]);
  const [ticketsLoading, setTicketsLoading] = useState(true);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // PBI 23: Fetch user's active tickets to display QR codes in profile
  useEffect(() => {
    const fetchTickets = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_BASE_URL}/api/events/my-tickets`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok && Array.isArray(data)) setTickets(data);
      } catch (err) {
        console.error('Failed to fetch tickets', err);
      } finally {
        setTicketsLoading(false);
      }
    };
    fetchTickets();
  }, []);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/users/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to update profile');

      setMessage('Profile successfully updated.');

      // Update local storage
      const updatedUser = {
        ...user,
        first_name: formData.firstName,
        last_name: formData.lastName,
        email: formData.email,
        phone_number: formData.phoneNumber
      };
      localStorage.setItem('user', JSON.stringify(updatedUser));

      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete your account? This action cannot be undone and will cancel all your bookings.")) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/users/profile`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to delete account');

      localStorage.removeItem('token');
      localStorage.removeItem('user');
      navigate('/login');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="profile-container">
      <div className="profile-header">
        <h2 className="profile-title">My Profile</h2>
        <p className="profile-subtitle">Manage your personal details and account settings.</p>
      </div>

      {message && <div className="message-success">{message}</div>}
      {error && <div className="message-error">{error}</div>}

      {/* PBI 23: My Tickets with QR codes */}
      {!ticketsLoading && tickets.length > 0 && (
        <div style={{ marginBottom: '30px' }}>
          <h3 style={{ fontSize: '1.2rem', color: '#1e293b', marginBottom: '12px' }}>My Tickets</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '16px' }}>
            {tickets.map((t, i) => (
              <div key={i} style={{
                background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px',
                padding: '16px', textAlign: 'center'
              }}>
                <h4 style={{ margin: '0 0 4px', fontSize: '0.95rem', color: '#1e293b' }}>{t.event_name}</h4>
                <p style={{ margin: '0 0 2px', fontSize: '0.8rem', color: '#64748b' }}>{t.venue_name}</p>
                <p style={{ margin: '0 0 10px', fontSize: '0.8rem', color: '#94a3b8' }}>
                  {new Date(t.reservation_date).toLocaleDateString()} at {t.start_time.substring(0, 5)}
                </p>
                <QRCodeSVG value={t.ticket_code} size={120} level="H" />
                <p style={{ margin: '8px 0 0', fontFamily: 'monospace', fontWeight: '700', fontSize: '0.9rem', color: '#0f172a', letterSpacing: '1px' }}>
                  {t.ticket_code}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handleUpdate} className="profile-form">
        <div className="form-group">
          <label>First Name</label>
          <input type="text" name="firstName" value={formData.firstName} onChange={handleChange} required />
        </div>
        <div className="form-group">
          <label>Last Name</label>
          <input type="text" name="lastName" value={formData.lastName} onChange={handleChange} required />
        </div>
        <div className="form-group">
          <label>Email Address</label>
          <input type="email" name="email" value={formData.email} onChange={handleChange} required />
        </div>
        <div className="form-group">
          <label>Phone Number</label>
          <input type="text" name="phoneNumber" value={formData.phoneNumber} onChange={handleChange} />
        </div>
        <div className="form-group">
          <label>New Password (Optional)</label>
          <input type="password" name="password" placeholder="Leave blank to keep current password" value={formData.password} onChange={handleChange} />
        </div>

        <button type="submit" disabled={saving} className="profile-btn">
          {saving ? 'Updating...' : 'Update Account'}
        </button>
      </form>

      <div className="danger-zone">
        <h3 className="danger-title">Danger Zone</h3>
        <p className="danger-desc">Deleting your account will remove all your data and cancel your active reservations. This action is irreversible.</p>
        <button onClick={handleDelete} className="delete-btn">
          Delete My Account
        </button>
      </div>
    </div>
  );
};

export default UserProfile;
