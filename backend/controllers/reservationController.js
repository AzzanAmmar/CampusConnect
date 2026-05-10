import { pool } from '../config/db.js';
import { fallbackReservations, fallbackVenues, fallbackEquipmentRequests, fallbackEventRegistrations, ids, isDbUnavailable } from '../utils/fallbackStore.js';
import crypto from 'crypto';

export const createReservation = async (req, res) => {
  const userId = req.user.id;
  const { venueId, eventName, reservationDate, startTime, endTime, equipment, attendeeLimit, isPublic } = req.body;

  try {
    if (!venueId || !eventName || !reservationDate || !startTime || !endTime) {
      return res.status(400).json({ message: 'Please provide all reservation fields.' });
    }

    if (startTime >= endTime) {
      return res.status(400).json({ message: 'End time must be after start time.' });
    }

    const [venues] = await pool.query('SELECT id, capacity FROM venues WHERE id = ? AND is_active = 1', [venueId]);
    if (!venues.length) {
      return res.status(404).json({ message: 'Selected venue was not found or is currently inactive.' });
    }

    const venueCapacity = venues[0].capacity;
    if (attendeeLimit && attendeeLimit > venueCapacity) {
      return res.status(400).json({ message: `Attendee limit (${attendeeLimit}) cannot exceed venue capacity (${venueCapacity}).` });
    }

    const [conflicts] = await pool.query(
      `SELECT id
       FROM reservations
       WHERE venue_id = ?
         AND reservation_date = ?
         AND status <> 'cancelled'
         AND NOT (end_time <= ? OR start_time >= ?)
       LIMIT 1`,
      [venueId, reservationDate, startTime, endTime]
    );

    if (conflicts.length) {
      return res.status(409).json({ message: 'This venue is already booked for that time slot.' });
    }

    const limitValue = attendeeLimit ? parseInt(attendeeLimit) : null;
    const publicValue = isPublic ? 1 : 0;
    const [result] = await pool.query(
      `INSERT INTO reservations (user_id, venue_id, event_name, reservation_date, start_time, end_time, status, attendee_limit, is_public)
       VALUES (?, ?, ?, ?, ?, ?, 'pending_approval', ?, ?)`,
      [userId, venueId, eventName.trim(), reservationDate, startTime, endTime, limitValue, publicValue]
    );

    const reservationId = result.insertId;

    if (equipment && (equipment.projector || equipment.microphone || equipment.extraChairsCount > 0)) {
      await pool.query(
        `INSERT INTO equipment_requests (reservation_id, projector, microphone, extra_chairs_count)
         VALUES (?, ?, ?, ?)`,
        [reservationId, equipment.projector ? 1 : 0, equipment.microphone ? 1 : 0, equipment.extraChairsCount || 0]
      );
    }

    return res.status(201).json({
      message: 'Reservation created successfully.',
      reservationId: reservationId
    });
  } catch (error) {
    if (isDbUnavailable(error)) {
      const venue = fallbackVenues.find((item) => item.id === Number(venueId));
      if (!venue) {
        return res.status(404).json({ message: 'Selected venue was not found.' });
      }

      const hasConflict = fallbackReservations.some(
        (reservation) =>
          reservation.venue_id === Number(venueId) &&
          reservation.reservation_date === reservationDate &&
          reservation.status !== 'cancelled' &&
          !(reservation.end_time <= startTime || reservation.start_time >= endTime)
      );
      if (hasConflict) {
        return res.status(409).json({ message: 'This venue is already booked for that time slot.' });
      }

      const id = ids.nextReservationId();

      if (equipment && (equipment.projector || equipment.microphone || equipment.extraChairsCount > 0)) {
        fallbackEquipmentRequests.push({
          id: ids.nextEquipmentRequestId(),
          reservation_id: id,
          projector: equipment.projector ? 1 : 0,
          microphone: equipment.microphone ? 1 : 0,
          extra_chairs_count: equipment.extraChairsCount || 0
        });
      }

      fallbackReservations.push({
        id,
        user_id: userId,
        venue_id: Number(venueId),
        event_name: eventName.trim(),
        reservation_date: reservationDate,
        start_time: startTime,
        end_time: endTime,
        status: 'pending_approval',
        venue_name: venue.name,
        location: venue.location,
        venue_type: venue.type
      });

      return res.status(201).json({ message: 'Reservation created successfully.', reservationId: id });
    }
    console.error('Error creating reservation:', error);
    return res.status(500).json({ message: 'Server error while creating reservation.' });
  }
};

// Get current user's bookings
export const getMyBookings = async (req, res) => {
  const userId = req.user.id;

  try {
    // Join with venues table to return the venue name
    const query = `
      SELECT r.*, r.admin_comment, v.name as venue_name, v.location, v.type as venue_type,
             e.projector, e.microphone, e.extra_chairs_count
      FROM reservations r
      JOIN venues v ON r.venue_id = v.id
      LEFT JOIN equipment_requests e ON r.id = e.reservation_id
      WHERE r.user_id = ?
      ORDER BY r.reservation_date ASC, r.start_time ASC
    `;

    const [reservations] = await pool.query(query, [userId]);
    res.json(reservations);
  } catch (error) {
    if (isDbUnavailable(error)) {
      const reservations = fallbackReservations
        .filter((reservation) => reservation.user_id === userId)
        .sort((a, b) => {
          const first = `${a.reservation_date} ${a.start_time}`;
          const second = `${b.reservation_date} ${b.start_time}`;
          return first.localeCompare(second);
        })
        .map(reservation => {
           const equipment = fallbackEquipmentRequests.find(e => e.reservation_id === reservation.id);
           return { ...reservation, projector: equipment?.projector, microphone: equipment?.microphone, extra_chairs_count: equipment?.extra_chairs_count };
        });
      return res.json(reservations);
    }
    console.error('Error fetching bookings:', error);
    res.status(500).json({ message: 'Server error while fetching bookings.' });
  }
};

// Cancel an existing reservation (updates status)
export const cancelReservation = async (req, res) => {
  const reservationId = req.params.id;
  const userId = req.user.id;

  try {
    // First check if the reservation exists and belongs to user
    const [existing] = await pool.query('SELECT * FROM reservations WHERE id = ?', [reservationId]);

    if (existing.length === 0) {
      return res.status(404).json({ message: 'Reservation not found.' });
    }

    if (parseInt(existing[0].user_id) !== parseInt(userId)) {
      return res.status(403).json({ message: 'You can only cancel your own reservations.' });
    }

    if (existing[0].status === 'cancelled') {
        return res.status(400).json({ message: 'Reservation is already cancelled.' });
    }

    await pool.query('UPDATE reservations SET status = ? WHERE id = ?', ['cancelled', reservationId]);

    res.json({ message: 'Reservation cancelled successfully.' });
  } catch (error) {
    if (isDbUnavailable(error)) {
      const reservation = fallbackReservations.find((item) => item.id === Number(reservationId));

      if (!reservation) {
        return res.status(404).json({ message: 'Reservation not found.' });
      }
      if (parseInt(reservation.user_id) !== parseInt(userId)) {
        return res.status(403).json({ message: 'You can only cancel your own reservations.' });
      }
      if (reservation.status === 'cancelled') {
        return res.status(400).json({ message: 'Reservation is already cancelled.' });
      }

      reservation.status = 'cancelled';
      return res.json({ message: 'Reservation cancelled successfully.' });
    }
    console.error('Error cancelling reservation:', error);
    res.status(500).json({ message: 'Server error while cancelling reservation.' });
  }
};

// Get reservations for a specific venue (for availability checking)
export const getVenueReservations = async (req, res) => {
  const { venueId } = req.params;
  const { date } = req.query; // optional date filtering

  try {
    let query = `
      SELECT id, reservation_date, start_time, end_time 
      FROM reservations 
      WHERE venue_id = ? AND status <> 'cancelled'
    `;
    const params = [venueId];

    if (date) {
      query += ' AND reservation_date = ?';
      params.push(date);
    }
    
    query += ' ORDER BY start_time ASC';

    const [reservations] = await pool.query(query, params);
    res.json(reservations);
  } catch (error) {
    if (isDbUnavailable(error)) {
      let results = fallbackReservations.filter(r => 
        r.venue_id === Number(venueId) && r.status !== 'cancelled'
      );
      if (date) {
        results = results.filter(r => r.reservation_date === date);
      }
      return res.json(results.map(r => ({
        id: r.id,
        reservation_date: r.reservation_date,
        start_time: r.start_time,
        end_time: r.end_time
      })));
    }
    console.error('Error fetching venue reservations:', error);
    res.status(500).json({ message: 'Server error while fetching availability.' });
  }
};

export const approveReservation = async (req, res) => {
  const reservationId = req.params.id;
  // Admin can override is_public when approving; if not provided, keep whatever the staff set
  const { isPublic } = req.body;
  console.log(`Approving reservation ID: ${reservationId} by admin ${req.user.id}, isPublic override: ${isPublic}`);
  try {
    const [existing] = await pool.query('SELECT id, status, is_public FROM reservations WHERE id = ?', [reservationId]);
    if (existing.length === 0) return res.status(404).json({ message: 'Reservation not found.' });

    // Use admin's choice if provided, otherwise keep the staff's original is_public value
    const publicValue = isPublic !== undefined ? (isPublic ? 1 : 0) : existing[0].is_public;

    await pool.execute('UPDATE reservations SET status = ?, is_public = ? WHERE id = ?', ['upcoming', publicValue, reservationId]);

    // PBI 27: Create booking confirmation notification
    const [resDetail] = await pool.query(
      'SELECT r.user_id, r.event_name, v.name as venue_name, r.reservation_date, r.start_time FROM reservations r JOIN venues v ON r.venue_id = v.id WHERE r.id = ?',
      [reservationId]
    );
    if (resDetail.length) {
      const d = resDetail[0];
      await pool.query(
        'INSERT INTO notifications (user_id, type, title, message, link) VALUES (?, ?, ?, ?, ?)',
        [d.user_id, 'booking_confirmed', 'Booking Confirmed',
         `Your event "${d.event_name}" at ${d.venue_name} on ${new Date(d.reservation_date).toLocaleDateString()} at ${d.start_time} has been approved.`,
         '/app/bookings']
      );

      // Generate an automatic ticket for the requester to show as proof of booking
      const ticketCode = `TKT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      await pool.query(
        `INSERT IGNORE INTO event_registrations (user_id, reservation_id, status, ticket_code) VALUES (?, ?, 'registered', ?)`,
        [d.user_id, reservationId, ticketCode]
      );
    }

    console.log(`Reservation ${reservationId} approved with is_public=${publicValue}.`);
    res.json({ message: 'Reservation approved successfully.' });
  } catch (error) {
    if (isDbUnavailable(error)) {
      const reservation = fallbackReservations.find((item) => item.id === Number(reservationId));
      if (!reservation) return res.status(404).json({ message: 'Reservation not found.' });
      reservation.status = 'upcoming';

      // Fallback ticket generation
      const ticketCode = `TKT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      fallbackEventRegistrations.push({
        id: ids.nextRegistrationId(),
        user_id: reservation.user_id,
        reservation_id: reservation.id,
        status: 'registered',
        ticket_code: ticketCode
      });

      return res.json({ message: 'Reservation approved successfully.' });
    }
    console.error('Error approving reservation:', error);
    res.status(500).json({ message: 'Server error while approving reservation.' });
  }
};

export const rejectReservation = async (req, res) => {
  const reservationId = req.params.id;
  const { comment } = req.body || {};
  console.log(`Rejecting reservation ID: ${reservationId} by admin ${req.user.id}`);
  try {
    const [existing] = await pool.query('SELECT id, status FROM reservations WHERE id = ?', [reservationId]);
    if (existing.length === 0) return res.status(404).json({ message: 'Reservation not found.' });

    await pool.execute('UPDATE reservations SET status = ?, admin_comment = ? WHERE id = ?', ['cancelled', comment || null, reservationId]);

    // PBI 28: Create status change notification with admin comment
    const [resDetail] = await pool.query(
      'SELECT r.user_id, r.event_name, r.venue_id FROM reservations r WHERE r.id = ?',
      [reservationId]
    );
    if (resDetail.length) {
      const d = resDetail[0];
      const msg = comment
        ? `Your event "${d.event_name}" has been rejected. Admin comment: ${comment}`
        : `Your event "${d.event_name}" has been rejected.`;
      await pool.query(
        'INSERT INTO notifications (user_id, type, title, message, link) VALUES (?, ?, ?, ?, ?)',
        [d.user_id, 'booking_rejected', 'Booking Rejected', msg, '/app/reservations/new']
      );
    }

    console.log(`Reservation ${reservationId} rejected successfully.`);
    res.json({ message: 'Reservation rejected successfully.' });
  } catch (error) {
    if (isDbUnavailable(error)) {
      const reservation = fallbackReservations.find((item) => item.id === Number(reservationId));
      if (!reservation) return res.status(404).json({ message: 'Reservation not found.' });
      reservation.status = 'cancelled';
      return res.json({ message: 'Reservation rejected successfully.' });
    }
    console.error('Error rejecting reservation:', error);
    res.status(500).json({ message: 'Server error while rejecting reservation.' });
  }
};

export const getAllReservations = async (req, res) => {
  try {
    const query = `
      SELECT r.*, v.name as venue_name, v.location, v.type as venue_type, u.first_name, u.last_name, u.role,
              e.projector, e.microphone, e.extra_chairs_count
      FROM reservations r
      JOIN venues v ON r.venue_id = v.id
      JOIN users u ON r.user_id = u.id
      LEFT JOIN equipment_requests e ON r.id = e.reservation_id
      ORDER BY r.created_at DESC
    `;
    const [reservations] = await pool.query(query);
    res.json(reservations);
  } catch (error) {
    if (isDbUnavailable(error)) {
      return res.json(fallbackReservations.map(reservation => {
           const equipment = fallbackEquipmentRequests.find(e => e.reservation_id === reservation.id);
           return { ...reservation, projector: equipment?.projector, microphone: equipment?.microphone, extra_chairs_count: equipment?.extra_chairs_count };
      }));
    }
    console.error('Error fetching all bookings:', error);
    res.status(500).json({ message: 'Server error while fetching all bookings.' });
  }
};

export const updateReservation = async (req, res) => {
  const reservationId = req.params.id;
  const userId = req.user.id;
  const { eventName, reservationDate, startTime, endTime, attendeeLimit, isPublic } = req.body;

  try {
    const [existing] = await pool.query(
      'SELECT r.*, v.capacity FROM reservations r JOIN venues v ON r.venue_id = v.id WHERE r.id = ?',
      [reservationId]
    );

    if (!existing.length) {
      return res.status(404).json({ message: 'Reservation not found.' });
    }

    // Admins can edit any reservation; regular users can only edit their own
    const isAdmin = req.user.role === 'admin';
    if (!isAdmin && parseInt(existing[0].user_id) !== parseInt(userId)) {
      return res.status(403).json({ message: 'You can only edit your own reservations.' });
    }

    if (existing[0].status === 'cancelled') {
      return res.status(400).json({ message: 'Cannot edit a cancelled reservation.' });
    }

    const venueCapacity = existing[0].capacity;
    if (attendeeLimit && parseInt(attendeeLimit) > venueCapacity) {
      return res.status(400).json({ message: `Attendee limit cannot exceed venue capacity (${venueCapacity}).` });
    }

    const updates = {};
    if (eventName) updates.event_name = eventName.trim();
    if (reservationDate) updates.reservation_date = reservationDate;
    if (startTime) updates.start_time = startTime;
    if (endTime) updates.end_time = endTime;
    if (attendeeLimit !== undefined) updates.attendee_limit = attendeeLimit ? parseInt(attendeeLimit) : null;
    if (isPublic !== undefined) updates.is_public = isPublic ? 1 : 0;

    // PBI 22: Re-trigger admin approval if time/date changed by non-admin
    const timeChanged = reservationDate || startTime || endTime;
    if (timeChanged && !isAdmin && existing[0].status === 'upcoming') {
      updates.status = 'pending_approval';
    }

    // PBI 22: Re-check availability if time changed
    if (timeChanged) {
      const checkDate = reservationDate || existing[0].reservation_date;
      const checkStart = startTime || existing[0].start_time;
      const checkEnd = endTime || existing[0].end_time;
      const [conflicts] = await pool.query(
        `SELECT id FROM reservations WHERE venue_id = ? AND reservation_date = ? AND status <> 'cancelled' AND id <> ? AND NOT (end_time <= ? OR start_time >= ?) LIMIT 1`,
        [existing[0].venue_id, checkDate, reservationId, checkStart, checkEnd]
      );
      if (conflicts.length) {
        return res.status(409).json({ message: 'Time conflict with another booking.' });
      }
    }

    const setClauses = Object.keys(updates).map(k => `${k} = ?`).join(', ');
    const values = Object.values(updates);

    if (!setClauses) {
      return res.status(400).json({ message: 'No fields to update.' });
    }

    await pool.query(`UPDATE reservations SET ${setClauses} WHERE id = ?`, [...values, reservationId]);

    // Automatically process waitlist if capacity changed
    if (attendeeLimit !== undefined) {
      const [updatedReservation] = await pool.query(
        `SELECT r.id, v.capacity, r.attendee_limit,
                COALESCE(r.attendee_limit, v.capacity) as effective_capacity
         FROM reservations r
         JOIN venues v ON r.venue_id = v.id
         WHERE r.id = ?`,
        [reservationId]
      );

      const capacity = updatedReservation[0].effective_capacity;

      const [countResult] = await pool.query(
        "SELECT COUNT(*) as count FROM event_registrations WHERE reservation_id = ? AND status = 'registered'",
        [reservationId]
      );
      const registeredCount = countResult[0].count;

      if (registeredCount < capacity) {
        const slotsAvailable = capacity - registeredCount;

        const [waitlistedUsers] = await pool.query(
          "SELECT id, user_id FROM event_registrations WHERE reservation_id = ? AND status = 'waitlisted' ORDER BY created_at ASC LIMIT ?",
          [reservationId, slotsAvailable]
        );

        for (const user of waitlistedUsers) {
          const newTicketCode = `TKT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
          await pool.query(
            "UPDATE event_registrations SET status = 'registered', ticket_code = ?, requires_notification = 1 WHERE id = ?",
            [newTicketCode, user.id]
          );
        }
      }
    }

    res.json({ message: 'Reservation updated successfully.' });
  } catch (error) {
    console.error('Error updating reservation:', error);
    res.status(500).json({ message: 'Server error while updating reservation.' });
  }
};
