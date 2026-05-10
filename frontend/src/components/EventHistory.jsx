import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../App.jsx';
import './EventHistory.css';

const EventHistory = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_BASE_URL}/api/events/history`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message);
        setHistory(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  const downloadSummary = () => {
    let text = 'ATTENDED EVENTS SUMMARY\n';
    text += '========================\n\n';
    history.forEach((e, i) => {
      text += `${i + 1}. ${e.event_name}\n`;
      text += `   Date: ${new Date(e.reservation_date).toLocaleDateString()}\n`;
      text += `   Time: ${e.start_time.substring(0, 5)} - ${e.end_time.substring(0, 5)}\n`;
      text += `   Venue: ${e.venue_name} (${e.location})\n`;
      text += `   Organized by: ${e.organizer_first} ${e.organizer_last}\n`;
      text += `   Ticket: ${e.ticket_code || 'N/A'}\n\n`;
    });
    const blob = new Blob([text], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'attended_events_summary.txt';
    a.click();
  };

  if (loading) return <div className="history-loading">Loading event history...</div>;

  return (
    <div className="history-container">
      <div className="history-header">
        <div>
          <h2>Attended Events</h2>
          <p>Your extracurricular involvement history.</p>
        </div>
        {history.length > 0 && (
          <button className="download-btn" onClick={downloadSummary}>Download Summary</button>
        )}
      </div>

      {error && <div className="history-error">{error}</div>}

      {history.length === 0 && !error ? (
        <div className="history-empty">
          <p>No past events found. Events you attend will appear here.</p>
        </div>
      ) : (
        <div className="history-list">
          {history.map((evt, i) => (
            <div key={i} className="history-card">
              <div className="history-date-badge">
                <span className="history-month">{new Date(evt.reservation_date).toLocaleString('default', { month: 'short' })}</span>
                <span className="history-day">{new Date(evt.reservation_date).getDate()}</span>
              </div>
              <div className="history-details">
                <h4>{evt.event_name}</h4>
                <p>{evt.venue_name} - {evt.location}</p>
                <p className="history-meta">
                  {evt.start_time.substring(0, 5)} - {evt.end_time.substring(0, 5)} |
                  Organized by {evt.organizer_first} {evt.organizer_last}
                </p>
                {evt.ticket_code && <span className="history-ticket">Ticket: {evt.ticket_code}</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default EventHistory;
