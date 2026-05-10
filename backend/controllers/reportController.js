import { pool } from '../config/db.js';

// PBI 25: Venue Utilization Report
export const getVenueUtilization = async (req, res) => {
  const { startDate, endDate } = req.query;

  try {
    const start = startDate || new Date(new Date().setMonth(new Date().getMonth() - 1)).toISOString().split('T')[0];
    const end = endDate || new Date().toISOString().split('T')[0];

    const [data] = await pool.query(
      `SELECT v.id, v.name, v.capacity, v.type,
              COUNT(r.id) as total_bookings,
              SUM(TIMESTAMPDIFF(HOUR, r.start_time, r.end_time)) as hours_booked
       FROM venues v
       LEFT JOIN reservations r ON v.id = r.venue_id
         AND r.reservation_date BETWEEN ? AND ?
         AND r.status NOT IN ('cancelled')
       GROUP BY v.id
       ORDER BY hours_booked DESC`,
      [start, end]
    );

    // Calculate total available hours (9am-6pm = 9hrs per day)
    const daysBetween = Math.max(1, Math.ceil((new Date(end) - new Date(start)) / (1000 * 60 * 60 * 24)) + 1);
    const totalAvailableHours = daysBetween * 9; // 9 bookable hours per day

    const report = data.map(v => ({
      ...v,
      hours_booked: v.hours_booked || 0,
      total_available_hours: totalAvailableHours,
      utilization_pct: Math.round(((v.hours_booked || 0) / totalAvailableHours) * 100)
    }));

    res.json({ startDate: start, endDate: end, venues: report });
  } catch (error) {
    console.error('Error generating utilization report:', error);
    res.status(500).json({ message: 'Server error while generating report.' });
  }
};

// PBI 26: Peak Booking Times Analysis
export const getPeakTimes = async (req, res) => {
  const { startDate, endDate } = req.query;

  try {
    const start = startDate || new Date(new Date().setMonth(new Date().getMonth() - 1)).toISOString().split('T')[0];
    const end = endDate || new Date().toISOString().split('T')[0];

    // Busiest hours
    const [hourlyData] = await pool.query(
      `SELECT HOUR(r.start_time) as hour, COUNT(*) as booking_count
       FROM reservations r
       WHERE r.reservation_date BETWEEN ? AND ? AND r.status NOT IN ('cancelled')
       GROUP BY HOUR(r.start_time)
       ORDER BY booking_count DESC`,
      [start, end]
    );

    // Busiest days of week
    const [dailyData] = await pool.query(
      `SELECT DAYOFWEEK(r.reservation_date) as day_of_week, COUNT(*) as booking_count
       FROM reservations r
       WHERE r.reservation_date BETWEEN ? AND ? AND r.status NOT IN ('cancelled')
       GROUP BY DAYOFWEEK(r.reservation_date)
       ORDER BY booking_count DESC`,
      [start, end]
    );

    // Highest demand venues during peak
    const [venueData] = await pool.query(
      `SELECT v.name, COUNT(r.id) as booking_count
       FROM reservations r
       JOIN venues v ON r.venue_id = v.id
       WHERE r.reservation_date BETWEEN ? AND ? AND r.status NOT IN ('cancelled')
       GROUP BY v.id
       ORDER BY booking_count DESC
       LIMIT 5`,
      [start, end]
    );

    const dayNames = ['', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    res.json({
      startDate: start,
      endDate: end,
      peakHours: hourlyData.map(h => ({ hour: `${h.hour}:00`, bookings: h.booking_count })),
      peakDays: dailyData.map(d => ({ day: dayNames[d.day_of_week], bookings: d.booking_count })),
      topVenues: venueData
    });
  } catch (error) {
    console.error('Error generating peak times report:', error);
    res.status(500).json({ message: 'Server error while generating report.' });
  }
};
