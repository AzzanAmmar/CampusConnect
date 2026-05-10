import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { API_BASE_URL } from '../App.jsx';
import heroImage from '../assets/hero.png';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage('');
    setError('');

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to request reset');
      
      setMessage(data.message + (data.resetUrl ? ` (Simulated Link Pattern: ${data.resetUrl})` : ''));
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-left">
        <div className="auth-header">
          <Link to="/login" style={{textDecoration:'none', color:'#3b82f6', fontWeight:'bold'}}>← Back to Login</Link>
        </div>
        <div className="auth-form-wrapper">
          <h1 className="auth-title">Forgot Password</h1>
          <p className="auth-subtitle">Enter your email and we'll send you a reset link.</p>
          
          <form onSubmit={onSubmit} className="auth-form-grid" style={{display:'block'}}>
            <div className="input-group full-width" style={{marginBottom: '20px'}}>
              <label>E-mail</label>
              <input type="email" placeholder="example@email.com" value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
            
            <button type="submit" disabled={submitting} className="auth-button full-width">
              {submitting ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
          
          {message && <p className="auth-message" style={{color:'#10b981', background:'#ecfdf5', padding:'10px', marginTop:'15px'}}>{message}</p>}
          {error && <p className="auth-message" style={{color:'#ef4444', background:'#fee2e2', padding:'10px', marginTop:'15px'}}>{error}</p>}
        </div>
      </div>
      <div className="auth-right">
        <img src={heroImage} alt="Campus view" />
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();

  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onChange = (e) => setForm(prev => ({...prev, [e.target.name]: e.target.value}));

  const onSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      return setError('Passwords do not match');
    }

    setSubmitting(true);
    setMessage('');
    setError('');

    try {
      // Clean up the token in case the user accidentally copied the closing parenthesis from the UI
      const cleanToken = token.replace(/[^a-fA-F0-9]/g, '');

      const res = await fetch(`${API_BASE_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: cleanToken, newPassword: form.password, confirmPassword: form.confirmPassword })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to reset password');
      
      setMessage('Password reset successful. Redirecting to login...');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!token) return <div style={{padding:'50px', textAlign:'center'}}>Invalid or missing token.</div>;

  return (
    <div className="auth-container">
      <div className="auth-left">
        <div className="auth-form-wrapper">
          <h1 className="auth-title">Reset Password</h1>
          <p className="auth-subtitle">Enter your new password below.</p>
          
          <form onSubmit={onSubmit} className="auth-form-grid" style={{display:'block'}}>
            <div className="input-group full-width" style={{marginBottom: '15px'}}>
              <label>New Password</label>
              <input type="password" name="password" placeholder="••••••••" value={form.password} onChange={onChange} required />
            </div>
            <div className="input-group full-width" style={{marginBottom: '20px'}}>
              <label>Confirm Password</label>
              <input type="password" name="confirmPassword" placeholder="••••••••" value={form.confirmPassword} onChange={onChange} required />
            </div>
            
            <button type="submit" disabled={submitting} className="auth-button full-width">
              {submitting ? 'Resetting...' : 'Change Password'}
            </button>
          </form>
          
          {message && <p className="auth-message" style={{color:'#10b981', background:'#ecfdf5', padding:'10px', marginTop:'15px'}}>{message}</p>}
          {error && <p className="auth-message" style={{color:'#ef4444', background:'#fee2e2', padding:'10px', marginTop:'15px'}}>{error}</p>}
        </div>
      </div>
      <div className="auth-right">
        <img src={heroImage} alt="Campus view" />
      </div>
    </div>
  );
}
