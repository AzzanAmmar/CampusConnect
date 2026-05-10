import { pool } from '../config/db.js';
import { fallbackEventRegistrations, fallbackReservations, fallbackVenues, fallbackUsers, ids, isDbUnavailable } from '../utils/fallbackStore.js';
import crypto from 'crypto';

export const getAvailableEvents = async (req, res) => {
  const userRole = req.user.role;
  const userId = req.user.id;

  try {
    let whereClause = `r.status = 'upcoming' AND r.reservation_date >= CURDATE()`;
    // Students only see public events; staff/organizer see all upcoming events
    if (userRole === 'student') {
      whereClause += ` AND r.is_public = 1`;
    }

    const query = `
      SELECT r.id, r.event_name, r.reservation_date, r.start_time, r.end_time,
             r.user_id, r.is_public,
             v.name as venue_name, v.location, v.capacity,
             r.attendee_limit,
             COALESCE(r.attendee_limit, v.capacity) as effective_capacity,
             u.first_name, u.last_name,
             (SELECT COUNT(*) FROM event_registrations er WHERE er.reservation_id = r.id AND er.status = 'registered') as registered_count
      FROM reservations r
      JOIN venues v ON r.venue_id = v.id
      JOIN users u ON r.user_id = u.id
      WHERE ${whereClause}
      ORDER BY r.reservation_date ASC, r.start_time ASC
    `;
    const [events] = await pool.query(query);
    res.json(events);
  } catch (error) {
    if (isDbUnavailable(error)) {
      const publicEvents = fallbackReservations
        .filter(r => r.status === 'upcoming')
        .map(r => {
          const venue = fallbackVenues.find(v => v.id === r.venue_id);
          const registeredCount = fallbackEventRegistrations.filter(er => er.reservation_id === r.id && er.status === 'registered').length;
          return {
            id: r.id,
            event_name: r.event_name,
            reservation_date: r.reservation_date,
            start_time: r.start_time,
            end_time: r.end_time,
            venue_name: venue?.name,
            location: venue?.location,
            capacity: venue?.capacity || 0,
            registered_count: registeredCount
          };
        });
      return res.json(publicEvents);
    }
    console.error('Error fetching available events:', error);
    res.status(500).json({ message: 'Server error while fetching events.' });
  }
};

// PBI 24: View attendee list for an event
export const getAttendeeList = async (req, res) => {
  const reservationId = req.params.id;
  const userId = req.user.id;

  try {
    // Verify the user is the event organizer or admin
    const [reservation] = await pool.query('SELECT user_id FROM reservations WHERE id = ?', [reservationId]);
    if (!reservation.length) return res.status(404).json({ message: 'Event not found.' });

    if (parseInt(reservation[0].user_id) !== parseInt(userId) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only the event organizer or admin can view attendees.' });
    }

    const [attendees] = await pool.query(
      `SELECT er.id, er.status, er.ticket_code, er.created_at,
              u.first_name, u.last_name, u.email
       FROM event_registrations er
       JOIN users u ON er.user_id = u.id
       WHERE er.reservation_id = ?
       ORDER BY er.created_at ASC`,
      [reservationId]
    );

    res.json(attendees);
  } catch (error) {
    if (isDbUnavailable(error)) {
      const attendees = fallbackEventRegistrations
        .filter(er => er.reservation_id === Number(reservationId))
        .map(er => {
          const user = fallbackUsers.find(u => u.id === er.user_id);
          return {
            id: er.id,
            status: er.status,
            ticket_code: er.ticket_code,
            created_at: new Date().toISOString(),
            first_name: user?.first_name || 'Student',
            last_name: user?.last_name || 'User',
            email: user?.email || 'student@isik.edu.tr'
          };
        });
      return res.json(attendees);
    }
    console.error('Error fetching attendee list:', error);
    res.status(500).json({ message: 'Server error while fetching attendees.' });
  }
};

// PBI 30: Attended events history
export const getEventHistory = async (req, res) => {
  const userId = req.user.id;
  try {
    const [history] = await pool.query(
      `SELECT er.ticket_code, er.status as registration_status,
              r.event_name, r.reservation_date, r.start_time, r.end_time,
              v.name as venue_name, v.location,
              u.first_name as organizer_first, u.last_name as organizer_last
       FROM event_registrations er
       JOIN reservations r ON er.reservation_id = r.id
       JOIN venues v ON r.venue_id = v.id
       JOIN users u ON r.user_id = u.id
       WHERE er.user_id = ? AND r.reservation_date < CURDATE() AND er.status = 'registered'
       ORDER BY r.reservation_date DESC`,
      [userId]
    );
    res.json(history);
  } catch (error) {
    if (isDbUnavailable(error)) {
      const history = fallbackEventRegistrations
        .filter(er => er.user_id === userId && er.status === 'registered')
        .map(er => {
          const r = fallbackReservations.find(res => res.id === er.reservation_id);
          if (!r || new Date(r.reservation_date) >= new Date()) return null;
          const v = fallbackVenues.find(venue => venue.id === r.venue_id);
          return {
            ticket_code: er.ticket_code,
            registration_status: er.status,
            event_name: r.event_name,
            reservation_date: r.reservation_date,
            start_time: r.start_time,
            end_time: r.end_time,
            venue_name: v?.name,
            location: v?.location,
            organizer_first: 'Student',
            organizer_last: 'User'
          };
        }).filter(Boolean);
      return res.json(history);
    }
    console.error('Error fetching event history:', error);
    res.status(500).json({ message: 'Server error while fetching event history.' });
  }
};

// PBI 23: Get user's active tickets with QR codes for profile view
export const getMyTickets = async (req, res) => {
  const userId = req.user.id;
  try {
    const [tickets] = await pool.query(
      `SELECT er.ticket_code, r.event_name, r.reservation_date, r.start_time,
              v.name as venue_name
       FROM event_registrations er
       JOIN reservations r ON er.reservation_id = r.id
       JOIN venues v ON r.venue_id = v.id
       WHERE er.user_id = ? AND er.status = 'registered' AND er.ticket_code IS NOT NULL
         AND r.reservation_date >= CURDATE()
       ORDER BY r.reservation_date ASC`,
      [userId]
    );
    res.json(tickets);
  } catch (error) {
    if (isDbUnavailable(error)) {
      const tickets = fallbackEventRegistrations
        .filter(er => er.user_id === userId && er.status === 'registered' && er.ticket_code)
        .map(er => {
          const r = fallbackReservations.find(res => res.id === er.reservation_id);
          if (!r || new Date(r.reservation_date) < new Date(new Date().setHours(0,0,0,0))) return null;
          const v = fallbackVenues.find(venue => venue.id === r.venue_id);
          return {
            ticket_code: er.ticket_code,
            event_name: r.event_name,
            reservation_date: r.reservation_date,
            start_time: r.start_time,
            venue_name: v?.name
          };
        }).filter(Boolean);
      return res.json(tickets);
    }
    console.error('Error fetching tickets:', error);
    res.status(500).json({ message: 'Server error while fetching tickets.' });
  }
};

export const rsvpEvent = async (req, res) => {
  const userId = req.user.id;
  const reservationId = req.params.id;

  try {
    const [reservations] = await pool.query(
      `SELECT r.id, r.user_id, v.capacity, r.attendee_limit,
              COALESCE(r.attendee_limit, v.capacity) as effective_capacity
       FROM reservations r
       JOIN venues v ON r.venue_id = v.id
       WHERE r.id = ? AND r.status = 'upcoming'`,
      [reservationId]
    );

    if (reservations.length === 0) {
      return res.status(404).json({ message: 'Public event not found or not active.' });
    }

    // Block owner from registering to their own event
    if (parseInt(reservations[0].user_id) === parseInt(userId)) {
      return res.status(400).json({ message: 'You cannot register for your own event.' });
    }

    const capacity = reservations[0].effective_capacity;

    const [existingRegistration] = await pool.query(
      'SELECT status FROM event_registrations WHERE user_id = ? AND reservation_id = ?',
      [userId, reservationId]
    );

    const [countResult] = await pool.query(
      "SELECT COUNT(*) as count FROM event_registrations WHERE reservation_id = ? AND status = 'registered'",
      [reservationId]
    );

    const registeredCount = countResult[0].count;

    if (existingRegistration.length > 0) {
      if (existingRegistration[0].status === 'waitlisted' && registeredCount < capacity) {
        const newTicketCode = `TKT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
        await pool.query(
          `UPDATE event_registrations SET status = 'registered', ticket_code = ? WHERE user_id = ? AND reservation_id = ?`,
          [newTicketCode, userId, reservationId]
        );
        return res.json({ message: `Successfully registered! Your ticket code is ${newTicketCode}.`, status: 'registered', ticketCode: newTicketCode });
      }
      return res.status(400).json({ message: `You are already ${existingRegistration[0].status} for this event.` });
    }

    let status = 'registered';
    let ticketCode = null;

    if (registeredCount >= capacity) {
      status = 'waitlisted';
    } else {
      ticketCode = `TKT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    }

    await pool.query(
      `INSERT INTO event_registrations (user_id, reservation_id, status, ticket_code) VALUES (?, ?, ?, ?)`,
      [userId, reservationId, status, ticketCode]
    );

    let message = status === 'registered'
      ? `Successfully registered! Your ticket code is ${ticketCode}.`
      : `Event is full. You have been added to the waitlist.`;

    res.json({ message, status, ticketCode });
  } catch (error) {
    if (isDbUnavailable(error)) {
      const reservation = fallbackReservations.find(r => r.id === Number(reservationId) && r.status === 'upcoming');
      if (!reservation) return res.status(404).json({ message: 'Event not found.' });

      const venue = fallbackVenues.find(v => v.id === reservation.venue_id);
      const capacity = venue?.capacity || 0;

      const count = fallbackEventRegistrations.filter(er => er.reservation_id === Number(reservationId) && er.status === 'registered').length;

      const existing = fallbackEventRegistrations.find(er => er.user_id === userId && er.reservation_id === Number(reservationId));
      if (existing) {
        if (existing.status === 'waitlisted' && count < capacity) {
          const newTicketCode = `TKT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
          existing.status = 'registered';
          existing.ticket_code = newTicketCode;
          return res.json({ message: `Successfully registered! Your ticket code is ${newTicketCode}.`, status: 'registered', ticketCode: newTicketCode });
        }
        return res.status(400).json({ message: `You are already ${existing.status} for this event.` });
      }

      let status = 'registered';
      let ticketCode = null;

      if (count >= capacity) {
        status = 'waitlisted';
      } else {
        ticketCode = `TKT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      }

      fallbackEventRegistrations.push({
        id: ids.nextRegistrationId(),
        user_id: userId,
        reservation_id: Number(reservationId),
        status,
        ticket_code: ticketCode
      });

      let message = status === 'registered'
        ? `Successfully registered! Your ticket code is ${ticketCode}.`
        : `Event is full. You have been added to the waitlist.`;

      return res.json({ message, status, ticketCode });
    }
    console.error('Error reserving event:', error);
    res.status(500).json({ message: 'Server error while registering for event.' });
  }
};
