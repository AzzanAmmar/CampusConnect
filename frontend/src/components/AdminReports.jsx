import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../App.jsx';
import './AdminReports.css';

const AdminReports = () => {
  const [tab, setTab] = useState('utilization');
  const [startDate, setStartDate] = useState(() => {
    const d = new Date(); d.setMonth(d.getMonth() - 1);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [utilization, setUtilization] = useState(null);
  const [peakTimes, setPeakTimes] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const token = localStorage.getItem('token');
  const headers = { 'Authorization': `Bearer ${token}` };

  const fetchUtilization = async () => {
    setLoading(true); setError('');
    try {
      const res = await fetch(`${API_BASE_URL}/api/reports/venue-utilization?startDate=${startDate}&endDate=${endDate}`, { headers });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setUtilization(data);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  const fetchPeakTimes = async () => {
    setLoading(true); setError('');
    try {
      const res = await fetch(`${API_BASE_URL}/api/reports/peak-times?startDate=${startDate}&endDate=${endDate}`, { headers });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setPeakTimes(data);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  const handleFetch = () => {
    if (tab === 'utilization') fetchUtilization();
    else fetchPeakTimes();
  };

  useEffect(() => { handleFetch(); }, [tab]);

  const exportCSV = (rows, filename) => {
    const csv = rows.map(r => Object.values(r).join(',')).join('\n');
    const header = Object.keys(rows[0]).join(',') + '\n';
    const blob = new Blob([header + csv], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = filename; a.click();
  };

  return (
    <div className="reports-container">
      <div className="reports-header">
        <h2>Analytics & Reports</h2>
        <p>Data-driven insights on venue usage and booking patterns.</p>
      </div>

      <div className="reports-tabs">
        <button className={`tab-btn ${tab === 'utilization' ? 'active' : ''}`} onClick={() => setTab('utilization')}>Venue Utilization</button>
        <button className={`tab-btn ${tab === 'peak' ? 'active' : ''}`} onClick={() => setTab('peak')}>Peak Times</button>
      </div>

      <div className="reports-filters">
        <label>From: <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} /></label>
        <label>To: <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} /></label>
        <button className="reports-fetch-btn" onClick={handleFetch}>Generate Report</button>
      </div>

      {error && <div className="reports-error">{error}</div>}
      {loading && <div className="reports-loading">Generating report...</div>}

      {tab === 'utilization' && utilization && !loading && (
        <div className="report-section">
          <div className="report-section-header">
            <h3>Venue Utilization ({utilization.startDate} to {utilization.endDate})</h3>
            {utilization.venues.length > 0 && (
              <button className="export-btn" onClick={() => exportCSV(utilization.venues.map(v => ({
                Venue: v.name, Type: v.type, Capacity: v.capacity,
                'Bookings': v.total_bookings, 'Hours Booked': v.hours_booked,
                'Available Hours': v.total_available_hours, 'Utilization %': v.utilization_pct
              })), 'venue_utilization.csv')}>Export CSV</button>
            )}
          </div>
          <div className="util-grid">
            {utilization.venues.map(v => (
              <div key={v.id} className="util-card">
                <h4>{v.name}</h4>
                <span className="util-type">{v.type}</span>
                <div className="util-bar-container">
                  <div className="util-bar" style={{ width: `${Math.min(v.utilization_pct, 100)}%` }}></div>
                </div>
                <div className="util-stats">
                  <span>{v.hours_booked}h / {v.total_available_hours}h</span>
                  <strong>{v.utilization_pct}%</strong>
                </div>
                <p className="util-bookings">{v.total_bookings} bookings</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'peak' && peakTimes && !loading && (
        <div className="report-section">
          <div className="report-section-header">
            <h3>Peak Booking Analysis ({peakTimes.startDate} to {peakTimes.endDate})</h3>
            {peakTimes.peakHours.length > 0 && (
              <button className="export-btn" onClick={() => exportCSV([
                ...peakTimes.peakHours.map(h => ({ Type: 'Peak Hour', Label: h.hour, Bookings: h.bookings })),
                ...peakTimes.peakDays.map(d => ({ Type: 'Peak Day', Label: d.day, Bookings: d.bookings })),
                ...peakTimes.topVenues.map(v => ({ Type: 'Top Venue', Label: v.name, Bookings: v.booking_count }))
              ], 'peak_times.csv')}>Export CSV</button>
            )}
          </div>

          <div className="peak-grid">
            <div className="peak-card">
              <h4>Busiest Hours</h4>
              {peakTimes.peakHours.length === 0 ? <p className="no-data">No data</p> : (
                <div className="peak-bars">
                  {peakTimes.peakHours.map(h => {
                    const max = Math.max(...peakTimes.peakHours.map(x => x.bookings));
                    return (
                      <div key={h.hour} className="peak-bar-row">
                        <span className="peak-label">{h.hour}</span>
                        <div className="peak-bar-track">
                          <div className="peak-bar-fill" style={{ width: `${(h.bookings / max) * 100}%` }}></div>
                        </div>
                        <span className="peak-count">{h.bookings}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="peak-card">
              <h4>Busiest Days</h4>
              {peakTimes.peakDays.length === 0 ? <p className="no-data">No data</p> : (
                <div className="peak-bars">
                  {peakTimes.peakDays.map(d => {
                    const max = Math.max(...peakTimes.peakDays.map(x => x.bookings));
                    return (
                      <div key={d.day} className="peak-bar-row">
                        <span className="peak-label">{d.day}</span>
                        <div className="peak-bar-track">
                          <div className="peak-bar-fill day" style={{ width: `${(d.bookings / max) * 100}%` }}></div>
                        </div>
                        <span className="peak-count">{d.bookings}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="peak-card">
              <h4>Highest Demand Venues</h4>
              {peakTimes.topVenues.length === 0 ? <p className="no-data">No data</p> : (
                <ol className="top-venues-list">
                  {peakTimes.topVenues.map((v, i) => (
                    <li key={i}><strong>{v.name}</strong> - {v.booking_count} bookings</li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminReports;
