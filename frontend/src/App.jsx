import { useState, useEffect } from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Outlet,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";
import BrowseVenues from "./components/BrowseVenues.jsx";
import CreateReservation from "./components/CreateReservation.jsx";
import UserBookings from "./components/UserBookings.jsx";
import UserProfile from "./components/UserProfile.jsx";
import UserEvents from "./components/UserEvents.jsx";
import { ForgotPasswordPage, ResetPasswordPage } from "./components/ResetPasswordFlow.jsx";
import AdminAddVenue from "./components/AdminAddVenue.jsx";
import "./Auth.css";
import "./AdminLayout.css";
import heroImage from "./assets/hero.jpg";

export const API_BASE_URL = "http://localhost:5000";

const getStoredUser = () => {
  try {
    const value = localStorage.getItem("user");
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
};

function ProtectedRoute() {
  const token = localStorage.getItem("token");
  return token ? <Outlet /> : <Navigate to="/login" replace />;
}

function PublicOnlyRoute() {
  const token = localStorage.getItem("token");
  return token ? <Navigate to="/app/venues" replace /> : <Outlet />;
}

function RegisterPage() {
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    gender: "male",
    phoneNumber: "",
    universityEmail: "",
    role: "student",
    password: "",
    confirmPassword: "",
  });

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setMessage("Registering...");
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Registration failed.");
      setMessage("Registration successful. You can login now.");
      navigate("/login");
    } catch (error) {
      setMessage(error.message || "Registration failed.");
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-left">
        <div className="auth-header">
          <svg className="logo-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <span className="logo-text">CampusConnect</span>
        </div>
        
        <div className="auth-form-wrapper">
          <p className="auth-subtitle">Start your journey</p>
          <h1 className="auth-title">Sign Up to CampusConnect</h1>
          
          <form onSubmit={onSubmit} className="auth-form-grid">
            <div className="input-group">
              <label>First Name</label>
              <input name="firstName" placeholder="First Name" value={form.firstName} onChange={onChange} required />
            </div>
            <div className="input-group">
              <label>Last Name</label>
              <input name="lastName" placeholder="Last Name" value={form.lastName} onChange={onChange} required />
            </div>
            <div className="input-group full-width">
              <label>E-mail</label>
              <input name="universityEmail" type="email" placeholder="example@email.com" value={form.universityEmail} onChange={onChange} required />
            </div>
            <div className="input-group">
              <label>Gender</label>
              <select name="gender" value={form.gender} onChange={onChange} style={{ width: '100%' }}>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="input-group full-width">
              <label>Phone Number (optional)</label>
              <input name="phoneNumber" placeholder="Phone" value={form.phoneNumber} onChange={onChange} />
            </div>
            <div className="input-group full-width">
              <label>Role</label>
              <select name="role" value={form.role} onChange={onChange} style={{ width: '100%' }}>
                <option value="student">Student</option>
                <option value="staff">Staff</option>
                <option value="club_organizer">Club Organizer</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div className="input-group">
              <label>Password</label>
              <input name="password" type="password" placeholder="••••••••" value={form.password} onChange={onChange} required />
            </div>
            <div className="input-group">
              <label>Confirm Password</label>
              <input name="confirmPassword" type="password" placeholder="••••••••" value={form.confirmPassword} onChange={onChange} required />
            </div>
            
            <button type="submit" className="auth-button full-width">Sign Up</button>
          </form>
          {message && <p className="auth-message">{message}</p>}
          
          <div className="auth-divider">
            <span>or sign up with</span>
          </div>
          
          <div className="social-buttons">
            <button className="social-btn" type="button">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047v-2.66c0-3.005 1.792-4.669 4.533-4.669 1.312 0 2.686.234 2.686.234v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.268h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z" fill="#1877F2"/><path d="M16.671 15.563l.532-3.49h-3.328v-2.268c0-.949.465-1.874 1.956-1.874h1.514V5.008s-1.374-.234-2.686-.234c-2.741 0-4.533 1.664-4.533 4.67v2.659H7.078v3.49h3.047V24a12.043 12.043 0 003.75 0v-8.437h2.796z" fill="#fff"/></svg>
            </button>
            <button className="social-btn" type="button">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.16v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.16C1.43 8.55 1 10.22 1 12s.43 3.45 1.16 4.93l3.68-2.84z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.16 7.07l3.68 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
            </button>
          </div>
          
          <p className="auth-footer">Have an account? <Link to="/login">Sign in</Link></p>
        </div>
      </div>
      <div className="auth-right">
        <img src={heroImage} alt="Campus view" />
      </div>
    </div>
  );
}

function LoginPage() {
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({ email: "", password: "" });

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setMessage("Logging in...");
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Login failed.");

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      setMessage("Login successful.");
      
      if (data.user.role === 'admin') {
        navigate("/app/admin/events");
      } else {
        navigate("/app/venues");
      }
    } catch (error) {
      setMessage(error.message || "Login failed.");
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-left">
        <div className="auth-header">
          <svg className="logo-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <span className="logo-text">CampusConnect</span>
        </div>
        
        <div className="auth-form-wrapper">
          <p className="auth-subtitle">Welcome back</p>
          <h1 className="auth-title">Sign In to CampusConnect</h1>
          
          <form onSubmit={onSubmit} className="auth-form-grid">
            <div className="input-group full-width">
              <label>E-mail</label>
              <input name="email" type="email" placeholder="example@email.com" value={form.email} onChange={onChange} required />
            </div>
            <div className="input-group full-width">
              <label>Password</label>
              <input name="password" type="password" placeholder="••••••••" value={form.password} onChange={onChange} required />
            </div>
            <button type="submit" className="auth-button full-width">Sign In</button>
          </form>
          {message && <p className="auth-message">{message}</p>}
          
          <div className="auth-divider">
            <span>or sign in with</span>
          </div>
          
          <div className="social-buttons">
            <button className="social-btn" type="button" onClick={() => alert("Facebook login is not implemented yet!")}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047v-2.66c0-3.005 1.792-4.669 4.533-4.669 1.312 0 2.686.234 2.686.234v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.268h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z" fill="#1877F2"/><path d="M16.671 15.563l.532-3.49h-3.328v-2.268c0-.949.465-1.874 1.956-1.874h1.514V5.008s-1.374-.234-2.686-.234c-2.741 0-4.533 1.664-4.533 4.67v2.659H7.078v3.49h3.047V24a12.043 12.043 0 003.75 0v-8.437h2.796z" fill="#fff"/></svg>
            </button>
            <button className="social-btn" type="button" onClick={() => alert("Google login is not implemented yet!")}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.16v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.16C1.43 8.55 1 10.22 1 12s.43 3.45 1.16 4.93l3.68-2.84z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.16 7.07l3.68 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
            </button>
          </div>
          
          <div style={{display:'flex', justifyContent:'space-between', width:'100%', marginTop:'20px'}}>
            <p className="auth-footer" style={{margin:0}}>No account yet? <Link to="/register">Sign up</Link></p>
            <Link to="/forgot-password" style={{color:'#3b82f6', textDecoration:'none', fontSize:'0.9rem'}}>Forgot Password?</Link>
          </div>
        </div>
      </div>
      <div className="auth-right">
        <img src={heroImage} alt="Campus view" />
      </div>
    </div>
  );
}

import "./UserLayout.css";

function UserLayout() {
  const navigate = useNavigate();
  const user = getStoredUser();
  const location = window.location.pathname;
  const [notifications, setNotifications] = useState([]);
  const [bellNotifications, setBellNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifPanel, setShowNotifPanel] = useState(false);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const token = localStorage.getItem("token");
        // Waitlist promotions (existing)
        const res = await fetch(`${API_BASE_URL}/api/users/me/notifications`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setNotifications(data);
        }
        // Bell notifications (PBI 27/28/29)
        const res2 = await fetch(`${API_BASE_URL}/api/notifications`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data2 = await res2.json();
        if (Array.isArray(data2)) setBellNotifications(data2);

        const res3 = await fetch(`${API_BASE_URL}/api/notifications/unread-count`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data3 = await res3.json();
        setUnreadCount(data3.count || 0);
      } catch (err) {
        console.error("Failed to fetch notifications", err);
      }
    };
    fetchNotifications();
  }, []);

  const dismissNotifications = async () => {
    try {
      const token = localStorage.getItem("token");
      await fetch(`${API_BASE_URL}/api/users/me/notifications/dismiss`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications([]);
    } catch (err) {
      console.error(err);
    }
  };

  const markAllRead = async () => {
    try {
      const token = localStorage.getItem("token");
      await fetch(`${API_BASE_URL}/api/notifications/read-all`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      });
      setBellNotifications(bellNotifications.map(n => ({ ...n, is_read: 1 })));
      setUnreadCount(0);
    } catch (err) { console.error(err); }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <div className="admin-layout-wrapper">
      {notifications.length > 0 && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
          backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 9999, 
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <div style={{
            background: 'white', padding: '30px', borderRadius: '12px', 
            maxWidth: '400px', textAlign: 'center', boxShadow: '0 10px 25px rgba(0,0,0,0.2)'
          }}>
            <h2 style={{marginTop: 0, color: '#3b82f6'}}>Good News! 🎉</h2>
            <p style={{fontSize: '1rem', color: '#4b5563', marginBottom: '20px'}}>
              Space has opened up and you have been automatically registered for:
            </p>
            <ul style={{textAlign: 'left', background: '#f3f4f6', padding: '15px', borderRadius: '8px', marginBottom: '20px'}}>
              {notifications.map(n => <li key={n.id} style={{fontWeight: 'bold', marginBottom: '5px'}}>{n.event_name}</li>)}
            </ul>
            <p style={{fontSize: '0.9rem', color: '#6b7280', marginBottom: '20px'}}>
              You can find your tickets in the "My Bookings" tab.
            </p>
            <button 
              onClick={dismissNotifications}
              style={{
                background: '#3b82f6', color: 'white', border: 'none', 
                padding: '10px 20px', borderRadius: '6px', fontSize: '1rem', 
                cursor: 'pointer', width: '100%'
              }}
            >
              Awesome, thanks!
            </button>
          </div>
        </div>
      )}
      <aside className="admin-sidebar">
        <div className="admin-sidebar-brand">CampusConnect</div>
        <nav className="admin-nav">
          <Link to="/app/venues" className={`admin-nav-item ${location.includes('venues') ? 'active' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1v2H9V7zm0 4h1v2H9v-2zm0 4h1v2H9v-2zm3-8h2v2h-2V7zm0 4h2v2h-2v-2zm0 4h2v2h-2v-2z"></path></svg>
            Browse Venues
          </Link>
          <Link to="/app/events" className={`admin-nav-item ${location.includes('events') ? 'active' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
            Discover Events
          </Link>
          <Link to="/app/reservations/new" className={`admin-nav-item ${location.includes('new') ? 'active' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"></path></svg>
            Reserve Space
          </Link>
          <Link to="/app/bookings" className={`admin-nav-item ${location.includes('bookings') ? 'active' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            My Bookings
          </Link>
          <Link to="/app/history" className={`admin-nav-item ${location.includes('history') ? 'active' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            Event History
          </Link>
          <Link to="/app/profile" className={`admin-nav-item ${location.includes('profile') ? 'active' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>
            Profile
          </Link>
        </nav>
      </aside>
      
      <main className="admin-main">
        <header className="admin-topbar" style={{ justifyContent: 'flex-end' }}>
          <div className="admin-topbar-actions" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setShowNotifPanel(!showNotifPanel)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', position: 'relative', padding: '4px' }}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"></path></svg>
                {unreadCount > 0 && (
                  <span style={{
                    position: 'absolute', top: '-2px', right: '-4px', background: '#ef4444', color: '#fff',
                    borderRadius: '50%', width: '18px', height: '18px', fontSize: '0.7rem', display: 'flex',
                    alignItems: 'center', justifyContent: 'center', fontWeight: 'bold'
                  }}>{unreadCount}</span>
                )}
              </button>
              {showNotifPanel && (
                <div style={{
                  position: 'absolute', right: 0, top: '35px', width: '340px', maxHeight: '400px',
                  overflow: 'auto', background: '#fff', borderRadius: '12px', boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
                  zIndex: 999, border: '1px solid #e2e8f0'
                }}>
                  <div style={{ padding: '12px 16px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ color: '#1e293b' }}>Notifications</strong>
                    {unreadCount > 0 && <button onClick={markAllRead} style={{ background: 'none', border: 'none', color: '#3b82f6', cursor: 'pointer', fontSize: '0.8rem', fontWeight: '600' }}>Mark all read</button>}
                  </div>
                  {bellNotifications.length === 0 ? (
                    <p style={{ padding: '20px', textAlign: 'center', color: '#94a3b8' }}>No notifications</p>
                  ) : (
                    bellNotifications.map(n => (
                      <div key={n.id} onClick={() => { if (n.link) navigate(n.link); setShowNotifPanel(false); }}
                        style={{
                          padding: '12px 16px', borderBottom: '1px solid #f1f5f9', cursor: n.link ? 'pointer' : 'default',
                          background: n.is_read ? '#fff' : '#eff6ff'
                        }}>
                        <p style={{ margin: 0, fontWeight: '600', fontSize: '0.85rem', color: n.type === 'booking_rejected' ? '#ef4444' : '#1e293b' }}>{n.title}</p>
                        <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: '#64748b' }}>{n.message}</p>
                        <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>{new Date(n.created_at).toLocaleString()}</span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
            <div className="admin-user-info" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              👤 <strong>
                <span style={{textTransform: 'capitalize'}}>{user?.first_name || user?.firstName}</span>{' '}
                <span style={{textTransform: 'capitalize'}}>{user?.last_name || user?.lastName}</span>
              </strong> | <span style={{textTransform: 'capitalize'}}>{user?.role}</span>
            </div>
            <button onClick={logout} className="admin-logout-btn">Logout</button>
          </div>
        </header>
        <div className="admin-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

import "./AdminLayout.css";

function AdminLayout() {
  const navigate = useNavigate();
  const user = getStoredUser();
  const location = window.location.pathname;

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <div className="admin-layout-wrapper">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-brand">CampusConnect</div>
        <nav className="admin-nav">
          <Link to="/app/admin/dashboard" className={`admin-nav-item ${location.includes('dashboard') ? 'active' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path></svg>
            Dashboard
          </Link>
          <Link to="/app/admin/venues" className={`admin-nav-item ${location.includes('venues') ? 'active' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1v2H9V7zm0 4h1v2H9v-2zm0 4h1v2H9v-2zm3-8h2v2h-2V7zm0 4h2v2h-2v-2zm0 4h2v2h-2v-2z"></path></svg>
            Venues
          </Link>
          <Link to="/app/admin/events" className={`admin-nav-item ${location.includes('events') ? 'active' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
            Events
          </Link>
          <Link to="/app/admin/users" className={`admin-nav-item ${location.includes('users') ? 'active' : ''}`}>
             <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path></svg>
             Users
          </Link>
          <Link to="/app/admin/reports" className={`admin-nav-item ${location.includes('reports') ? 'active' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path></svg>
            Reports
          </Link>
          <Link to="/app/admin/equipment" className={`admin-nav-item ${location.includes('equipment') ? 'active' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path><circle cx="12" cy="12" r="3"></circle></svg>
            Equipment
          </Link>
          <Link to="/app/admin/profile" className={`admin-nav-item ${location.includes('profile') ? 'active' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>
            Profile
          </Link>
        </nav>
      </aside>
      
      <main className="admin-main">
        <header className="admin-topbar" style={{ justifyContent: 'flex-end' }}>
          <div className="admin-topbar-actions" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <div className="admin-user-info" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              👤 <strong>
                <span style={{textTransform: 'capitalize'}}>{user?.first_name || user?.firstName}</span>{' '}
                <span style={{textTransform: 'capitalize'}}>{user?.last_name || user?.lastName}</span>
              </strong> | <span style={{textTransform: 'capitalize'}}>{user?.role}</span>
            </div>
            <button onClick={logout} className="admin-logout-btn">Logout</button>
          </div>
        </header>
        <div className="admin-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

// Simple role wrapper
function AdminRoute({ children }) {
  const user = getStoredUser();
  if (user?.role !== 'admin') return <Navigate to="/app/venues" replace />;
  return children ? children : <Outlet />;
}
function UserRoute({ children }) {
  const user = getStoredUser();
  if (user?.role === 'admin') return <Navigate to="/app/admin/events" replace />;
  return children ? children : <Outlet />;
}

import AdminEvents from "./components/AdminEvents.jsx";
import AdminDashboard from "./components/AdminDashboard.jsx";
import AdminVenues from "./components/AdminVenues.jsx";
import AdminUsers from "./components/AdminUsers.jsx";
import AdminReports from "./components/AdminReports.jsx";
import AdminEquipment from "./components/AdminEquipment.jsx";
import EventHistory from "./components/EventHistory.jsx";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />

        <Route element={<PublicOnlyRoute />}>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          
          {/* User Routes */}
          <Route element={<UserRoute />}>
            <Route path="/app" element={<UserLayout />}>
              <Route path="venues" element={<BrowseVenues />} />
              <Route path="events" element={<UserEvents />} />
              <Route path="reservations/new" element={<CreateReservation />} />
              <Route path="bookings" element={<UserBookings />} />
              <Route path="profile" element={<UserProfile />} />
              <Route path="history" element={<EventHistory />} />
              <Route index element={<Navigate to="venues" replace />} />
            </Route>
          </Route>

          {/* Admin Routes */}
          <Route element={<AdminRoute />}>
            <Route path="/app/admin" element={<AdminLayout />}>
              <Route path="venues" element={<AdminVenues />} />
              <Route path="events" element={<AdminEvents />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="reports" element={<AdminReports />} />
              <Route path="equipment" element={<AdminEquipment />} />
              <Route path="profile" element={<UserProfile />} />
              <Route index element={<Navigate to="dashboard" replace />} />
            </Route>
          </Route>

        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;