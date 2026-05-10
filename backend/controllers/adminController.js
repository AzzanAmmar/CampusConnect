import { pool } from '../config/db.js';
import { fallbackUsers, fallbackReservations, fallbackVenues, isDbUnavailable } from '../utils/fallbackStore.js';

export const getDashboardStats = async (req, res) => {
  try {
    const [venuesRes] = await pool.query('SELECT COUNT(*) as total FROM venues');
    const [usersRes] = await pool.query('SELECT COUNT(*) as total FROM users');
    const [reservationsRes] = await pool.query('SELECT COUNT(*) as total FROM reservations');
    const [pendingRes] = await pool.query('SELECT COUNT(*) as total FROM reservations WHERE status="pending_approval"');
    
    // Recent feed
    const [recentUsers] = await pool.query('SELECT id, first_name, last_name, email, role, created_at FROM users ORDER BY created_at DESC LIMIT 5');
    const [recentReservations] = await pool.query(`
      SELECT r.id, r.event_name, r.status, r.created_at, u.first_name, u.last_name 
      FROM reservations r 
      JOIN users u ON r.user_id = u.id 
      ORDER BY r.created_at DESC LIMIT 5
    `);

    // Map into an activity timeline format sorted by date
    let activityFeed = [];
    
    recentUsers.forEach(u => {
      activityFeed.push({
        id: `u_${u.id}`,
        type: 'user',
        title: 'New User Registered',
        description: `${u.first_name} ${u.last_name} joined as ${u.role}`,
        timestamp: u.created_at
      });
    });

    recentReservations.forEach(r => {
      activityFeed.push({
        id: `r_${r.id}`,
        type: r.status === 'pending_approval' ? 'request' : 'booking',
        title: r.status === 'pending_approval' ? 'New Event Request' : 'New Booking',
        description: `${r.event_name} by ${r.first_name} ${r.last_name}`,
        timestamp: r.created_at
      });
    });

    activityFeed.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    activityFeed = activityFeed.slice(0, 10); // keep it short

    res.json({
      stats: {
        totalVenues: venuesRes[0].total,
        totalUsers: usersRes[0].total,
        totalReservations: reservationsRes[0].total,
        pendingApprovals: pendingRes[0].total
      },
      activityFeed
    });
  } catch (error) {
    if (isDbUnavailable(error)) {
      // Mock stats
      let pendingApprovals = fallbackReservations.filter(r => r.status === 'pending_approval').length;
      return res.json({
        stats: {
          totalVenues: fallbackVenues.length,
          totalUsers: fallbackUsers.length,
          totalReservations: fallbackReservations.length,
          pendingApprovals
        },
        activityFeed: []
      });
    }
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ message: 'Server error while fetching metrics.' });
  }
};
