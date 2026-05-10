import { pool } from '../config/db.js';
import { fallbackVenues, ids, isDbUnavailable } from '../utils/fallbackStore.js';

export const createVenue = async (req, res) => {
  const { name, location, capacity, type, allowedRoles, hasProjector, hasMicrophone, hasExtraChairs } = req.body;

  if (!name || !location || !capacity) {
    return res.status(400).json({ message: 'Please provide all required fields.' });
  }

  try {
    const defaultRoles = 'student,staff,club_organizer';
    const rolesStr = Array.isArray(allowedRoles) ? allowedRoles.join(',') : (allowedRoles || defaultRoles);

    const [result] = await pool.query(
      'INSERT INTO venues (name, location, capacity, type, allowed_roles, has_projector, has_microphone, has_extra_chairs) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [name, location, capacity, type || 'other', rolesStr, hasProjector ? 1 : 0, hasMicrophone ? 1 : 0, hasExtraChairs ? 1 : 0]
    );

    res.status(201).json({
      message: 'Venue created successfully',
      venueId: result.insertId,
    });
  } catch (error) {
    if (isDbUnavailable(error)) {
      const defaultRoles = 'student,staff,club_organizer';
      const rolesStr = Array.isArray(allowedRoles) ? allowedRoles.join(',') : (allowedRoles || defaultRoles);
      const newVenue = {
        id: ids.nextVenueId(),
        name,
        location,
        capacity,
        type: type || 'other',
        allowed_roles: rolesStr
      };
      fallbackVenues.push(newVenue);
      return res.status(201).json({
        message: 'Venue created successfully',
        venueId: newVenue.id,
      });
    }
    console.error('Error creating venue:', error);
    res.status(500).json({ message: 'Server error while creating venue.' });
  }
};

export const getVenues = async (req, res) => {
  try {
    const [venues] = await pool.query('SELECT * FROM venues ORDER BY name ASC');
    res.json(venues);
  } catch (error) {
    if (isDbUnavailable(error)) {
      const sortedVenues = [...fallbackVenues].sort((a, b) => a.name.localeCompare(b.name));
      return res.json(sortedVenues);
    }
    console.error('Error fetching venues:', error);
    res.status(500).json({ message: 'Server error while fetching venues.' });
  }
};

export const updateVenue = async (req, res) => {
  const { id } = req.params;
  const { name, location, capacity, type, allowedRoles, hasProjector, hasMicrophone, hasExtraChairs } = req.body;

  try {
    const [existing] = await pool.query('SELECT * FROM venues WHERE id = ?', [id]);
    if (existing.length === 0) return res.status(404).json({ message: 'Venue not found.' });

    const rolesStr = allowedRoles ? (Array.isArray(allowedRoles) ? allowedRoles.join(',') : allowedRoles) : existing[0].allowed_roles;

    await pool.query(
      'UPDATE venues SET name = ?, location = ?, capacity = ?, type = ?, allowed_roles = ?, has_projector = ?, has_microphone = ?, has_extra_chairs = ? WHERE id = ?',
      [name || existing[0].name, location || existing[0].location, capacity || existing[0].capacity, type || existing[0].type, rolesStr,
       hasProjector !== undefined ? (hasProjector ? 1 : 0) : existing[0].has_projector,
       hasMicrophone !== undefined ? (hasMicrophone ? 1 : 0) : existing[0].has_microphone,
       hasExtraChairs !== undefined ? (hasExtraChairs ? 1 : 0) : existing[0].has_extra_chairs,
       id]
    );

    res.json({ message: 'Venue updated successfully' });
  } catch (error) {
    if (isDbUnavailable(error)) {
      const venue = fallbackVenues.find(v => v.id === Number(id));
      if (!venue) return res.status(404).json({ message: 'Venue not found.' });
      
      if (name) venue.name = name;
      if (location) venue.location = location;
      if (capacity) venue.capacity = capacity;
      if (type) venue.type = type;
      if (allowedRoles) venue.allowed_roles = Array.isArray(allowedRoles) ? allowedRoles.join(',') : allowedRoles;
      
      return res.json({ message: 'Venue updated successfully' });
    }
    console.error('Error updating venue:', error);
    res.status(500).json({ message: 'Server error while updating venue.' });
  }
};

// PBI 18: Toggle venue active/inactive
export const toggleVenueActive = async (req, res) => {
  const { id } = req.params;
  try {
    const [existing] = await pool.query('SELECT * FROM venues WHERE id = ?', [id]);
    if (existing.length === 0) return res.status(404).json({ message: 'Venue not found.' });

    const newStatus = existing[0].is_active ? 0 : 1;
    await pool.query('UPDATE venues SET is_active = ? WHERE id = ?', [newStatus, id]);
    res.json({ message: `Venue ${newStatus ? 'activated' : 'deactivated'} successfully.`, is_active: newStatus });
  } catch (error) {
    console.error('Error toggling venue:', error);
    res.status(500).json({ message: 'Server error while toggling venue status.' });
  }
};

export const deleteVenue = async (req, res) => {
  const { id } = req.params;

  try {
    const [existing] = await pool.query('SELECT * FROM venues WHERE id = ?', [id]);
    if (existing.length === 0) return res.status(404).json({ message: 'Venue not found.' });

    // PBI 18: Prevent deletion if there are active future bookings
    const [futureBookings] = await pool.query(
      "SELECT COUNT(*) as count FROM reservations WHERE venue_id = ? AND reservation_date >= CURDATE() AND status NOT IN ('cancelled')",
      [id]
    );
    if (futureBookings[0].count > 0) {
      return res.status(400).json({ message: `Cannot delete venue: ${futureBookings[0].count} active future booking(s) exist. Deactivate instead.` });
    }

    await pool.query('DELETE FROM venues WHERE id = ?', [id]);
    res.json({ message: 'Venue deleted successfully' });
  } catch (error) {
    if (isDbUnavailable(error)) {
      const index = fallbackVenues.findIndex(v => v.id === Number(id));
      if (index === -1) return res.status(404).json({ message: 'Venue not found.' });
      
      fallbackVenues.splice(index, 1);
      return res.json({ message: 'Venue deleted successfully' });
    }
    console.error('Error deleting venue:', error);
    res.status(500).json({ message: 'Server error while deleting venue.' });
  }
};
