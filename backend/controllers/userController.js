import { pool } from '../config/db.js';
import { fallbackUsers, isDbUnavailable } from '../utils/fallbackStore.js';
import bcrypt from 'bcryptjs';

export const getAllUsers = async (req, res) => {
  try {
    const query = `
      SELECT id, first_name, last_name, email, role, created_at
      FROM users
      ORDER BY created_at DESC
    `;
    const [users] = await pool.query(query);
    res.json(users);
  } catch (error) {
    if (isDbUnavailable(error)) {
      return res.json(fallbackUsers);
    }
    console.error('Error fetching users:', error);
    res.status(500).json({ message: 'Server error while fetching users.' });
  }
};

export const updateUserRole = async (req, res) => {
  const userId = req.params.id;
  const { role } = req.body;

  if (!['student', 'staff', 'admin', 'club_organizer'].includes(role)) {
    return res.status(400).json({ message: 'Invalid role.' });
  }

  try {
    const [existing] = await pool.query('SELECT id FROM users WHERE id = ?', [userId]);
    if (existing.length === 0) return res.status(404).json({ message: 'User not found.' });

    await pool.query('UPDATE users SET role = ? WHERE id = ?', [role, userId]);
    res.json({ message: 'User role updated successfully.' });
  } catch (error) {
    if (isDbUnavailable(error)) {
      const user = fallbackUsers.find(u => u.id === Number(userId));
      if (!user) return res.status(404).json({ message: 'User not found.' });
      user.role = role;
      return res.json({ message: 'User role updated successfully.' });
    }
    console.error('Error updating user role:', error);
    res.status(500).json({ message: 'Server error while updating role.' });
  }
};

export const deleteUser = async (req, res) => {
  const userId = req.params.id;

  try {
    const [existing] = await pool.query('SELECT id, role FROM users WHERE id = ?', [userId]);
    if (existing.length === 0) return res.status(404).json({ message: 'User not found.' });
    
    // Prevent deleting the primary system admin to avoid permanent lockout
    if (existing[0].role === 'admin' && Number(userId) === 6) {
      return res.status(403).json({ message: 'Cannot delete primary system administrator.' });
    }

    await pool.query('DELETE FROM users WHERE id = ?', [userId]);
    res.json({ message: 'User deleted successfully.' });
  } catch (error) {
    if (isDbUnavailable(error)) {
      const index = fallbackUsers.findIndex(u => u.id === Number(userId));
      if (index === -1) return res.status(404).json({ message: 'User not found.' });
      if (fallbackUsers[index].role === 'admin' && Number(userId) === 6) {
        return res.status(403).json({ message: 'Cannot delete primary admin.' });
      }
      fallbackUsers.splice(index, 1);
      return res.json({ message: 'User deleted successfully.' });
    }
    console.error('Error deleting user:', error);
    res.status(500).json({ message: 'Server error while deleting user.' });
  }
};

export const updateProfile = async (req, res) => {
  const userId = req.user.id;
  const { firstName, lastName, email, phoneNumber, password } = req.body;

  try {
    const [existing] = await pool.query('SELECT * FROM users WHERE id = ?', [userId]);
    if (existing.length === 0) return res.status(404).json({ message: 'User not found.' });

    let newPasswordHash = existing[0].password_hash;
    if (password) {
      const salt = await bcrypt.genSalt(10);
      newPasswordHash = await bcrypt.hash(password, salt);
    }

    await pool.query(
      `UPDATE users 
       SET first_name = ?, last_name = ?, email = ?, phone_number = ?, password_hash = ?
       WHERE id = ?`,
      [firstName || existing[0].first_name, lastName || existing[0].last_name, email || existing[0].email, phoneNumber || existing[0].phone_number, newPasswordHash, userId]
    );

    res.json({ message: 'Profile updated successfully.' });
  } catch (error) {
    if (isDbUnavailable(error)) {
      const user = fallbackUsers.find(u => u.id === Number(userId));
      if (!user) return res.status(404).json({ message: 'User not found.' });
      
      if (firstName) user.first_name = firstName;
      if (lastName) user.last_name = lastName;
      if (email) user.email = email;
      if (phoneNumber) user.phone_number = phoneNumber;
      if (password) user.password_hash = password; // In memory
      return res.json({ message: 'Profile updated successfully.' });
    }
    console.error('Error updating profile:', error);
    res.status(500).json({ message: 'Server error while updating profile.' });
  }
};

export const deleteProfile = async (req, res) => {
  const userId = req.user.id;
  
  try {
    const [existing] = await pool.query('SELECT role FROM users WHERE id = ?', [userId]);
    if (existing.length === 0) return res.status(404).json({ message: 'User not found.' });
    if (existing[0].role === 'admin' && Number(userId) === 6) {
      return res.status(403).json({ message: 'Cannot delete primary system administrator.' });
    }

    await pool.query('DELETE FROM users WHERE id = ?', [userId]);
    res.json({ message: 'Account deleted successfully.' });
  } catch (error) {
    if (isDbUnavailable(error)) {
      const index = fallbackUsers.findIndex(u => u.id === Number(userId));
      if (index === -1) return res.status(404).json({ message: 'User not found.' });
      if (fallbackUsers[index].role === 'admin' && Number(userId) === 6) {
        return res.status(403).json({ message: 'Cannot delete primary admin.' });
      }
      fallbackUsers.splice(index, 1);
      return res.json({ message: 'Account deleted successfully.' });
    }
    console.error('Error deleting profile:', error);
    res.status(500).json({ message: 'Server error while deleting profile.' });
  }
};

export const getNotifications = async (req, res) => {
  const userId = req.user.id;
  try {
    const query = `
      SELECT er.id, er.reservation_id, r.event_name 
      FROM event_registrations er
      JOIN reservations r ON er.reservation_id = r.id
      WHERE er.user_id = ? AND er.requires_notification = 1 AND er.status = 'registered'
    `;
    const [notifications] = await pool.query(query, [userId]);
    res.json(notifications);
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ message: 'Server error while fetching notifications.' });
  }
};

export const dismissNotification = async (req, res) => {
  const userId = req.user.id;
  try {
    await pool.query(
      'UPDATE event_registrations SET requires_notification = 0 WHERE user_id = ? AND requires_notification = 1',
      [userId]
    );
    res.json({ message: 'Notifications dismissed.' });
  } catch (error) {
    console.error('Error dismissing notifications:', error);
    res.status(500).json({ message: 'Server error while dismissing notifications.' });
  }
};
