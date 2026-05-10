import { pool } from '../config/db.js';
import { fallbackEquipmentRequests, ids, isDbUnavailable } from '../utils/fallbackStore.js';

export const getAllEquipmentRequests = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT eq.*, r.event_name, r.reservation_date, r.start_time, r.end_time,
              v.name AS venue_name, u.first_name, u.last_name, u.email
       FROM equipment_requests eq
       JOIN reservations r ON eq.reservation_id = r.id
       JOIN venues v ON r.venue_id = v.id
       JOIN users u ON r.user_id = u.id
       ORDER BY eq.created_at DESC`
    );
    res.json(rows);
  } catch (error) {
    console.error('Error fetching equipment requests:', error);
    res.status(500).json({ message: 'Server error fetching equipment requests' });
  }
};

export const updateEquipmentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status must be approved or rejected.' });
    }

    const [result] = await pool.query(
      'UPDATE equipment_requests SET status = ? WHERE id = ?',
      [status, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Equipment request not found.' });
    }

    res.json({ message: `Equipment request ${status} successfully.` });
  } catch (error) {
    console.error('Error updating equipment request status:', error);
    res.status(500).json({ message: 'Server error updating equipment request' });
  }
};

export const createEquipmentRequest = async (req, res) => {
  try {
    const { reservation_id, projector, microphone, extra_chairs_count } = req.body;

    // The teammate's reservation system must provide the reservation_id
    if (!reservation_id) {
      return res.status(400).json({ message: 'Reservation ID is required' });
    }

    const [result] = await pool.query(
      'INSERT INTO equipment_requests (reservation_id, projector, microphone, extra_chairs_count) VALUES (?, ?, ?, ?)',
      [
        reservation_id,
        projector ? 1 : 0,
        microphone ? 1 : 0,
        extra_chairs_count || 0
      ]
    );

    res.status(201).json({
      message: 'Equipment request saved successfully',
      requestId: result.insertId
    });
  } catch (error) {
    if (isDbUnavailable(error)) {
      const newRequest = {
        id: ids.nextEquipmentRequestId(),
        reservation_id,
        projector: projector ? 1 : 0,
        microphone: microphone ? 1 : 0,
        extra_chairs_count: extra_chairs_count || 0
      };
      fallbackEquipmentRequests.push(newRequest);
      return res.status(201).json({
        message: 'Equipment request saved successfully',
        requestId: newRequest.id
      });
    }
    console.error('Error creating equipment request:', error);
    res.status(500).json({ message: 'Server error saving equipment request' });
  }
};
