import { pool } from '../config/db.js';

export const getMyNotifications = async (req, res) => {
  const userId = req.user.id;
  try {
    const [notifications] = await pool.query(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
      [userId]
    );
    res.json(notifications);
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ message: 'Server error while fetching notifications.' });
  }
};

export const markAsRead = async (req, res) => {
  const userId = req.user.id;
  const { id } = req.params;
  try {
    await pool.query('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [id, userId]);
    res.json({ message: 'Notification marked as read.' });
  } catch (error) {
    console.error('Error marking notification:', error);
    res.status(500).json({ message: 'Server error.' });
  }
};

export const markAllAsRead = async (req, res) => {
  const userId = req.user.id;
  try {
    await pool.query('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0', [userId]);
    res.json({ message: 'All notifications marked as read.' });
  } catch (error) {
    console.error('Error marking notifications:', error);
    res.status(500).json({ message: 'Server error.' });
  }
};

export const getUnreadCount = async (req, res) => {
  const userId = req.user.id;
  try {
    const [result] = await pool.query(
      'SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0',
      [userId]
    );
    res.json({ count: result[0].count });
  } catch (error) {
    console.error('Error fetching unread count:', error);
    res.status(500).json({ message: 'Server error.' });
  }
};
