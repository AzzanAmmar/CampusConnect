import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes.js';
import equipmentRoutes from './routes/equipmentRoutes.js';
import venueRoutes from './routes/venueRoutes.js';
import reservationRoutes from './routes/reservationRoutes.js';
import userRoutes from './routes/userRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import { pool } from './config/db.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (_error) {
    res.status(500).json({ status: 'error', database: 'disconnected' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/equipment', equipmentRoutes);
app.use('/api/venues', venueRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/notifications', notificationRoutes);

const basePort = Number(process.env.PORT || 5000);
const maxPortAttempts = 10;

const startServer = async (port, attemptsLeft) => {
  // Auto-migrate: ensure all required tables and columns exist
  try {
    await pool.query("ALTER TABLE venues ADD COLUMN allowed_roles VARCHAR(255) NOT NULL DEFAULT 'student,staff,club_organizer'");
    console.log("Database migrated: added allowed_roles to venues.");
  } catch (err) {
    if (err.code !== 'ER_DUP_FIELDNAME') {
      console.warn("Could not alter venues table:", err.message);
    }
  }

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS event_registrations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        reservation_id INT NOT NULL,
        status ENUM('registered', 'waitlisted', 'cancelled') NOT NULL DEFAULT 'registered',
        ticket_code VARCHAR(100) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE CASCADE,
        UNIQUE KEY unique_user_event (user_id, reservation_id)
      )
    `);
    console.log("Database migrated: ensured event_registrations table exists.");
  } catch (err) {
    console.warn("Could not create event_registrations table:", err.message);
  }

  try {
    await pool.query("ALTER TABLE event_registrations MODIFY COLUMN status ENUM('registered', 'waitlisted', 'cancelled') NOT NULL DEFAULT 'registered'");
    console.log("Database migrated: updated event_registrations status ENUM.");
  } catch (err) {
    console.warn("Could not alter event_registrations status column:", err.message);
  }

  try {
    await pool.query("ALTER TABLE event_registrations MODIFY COLUMN ticket_code VARCHAR(100) NULL");
    console.log("Database migrated: updated event_registrations ticket_code to allow NULL.");
  } catch (err) {
    console.warn("Could not alter event_registrations ticket_code column:", err.message);
  }

  try {
    await pool.query("ALTER TABLE event_registrations ADD COLUMN requires_notification TINYINT(1) NOT NULL DEFAULT 0");
    console.log("Database migrated: updated event_registrations requires_notification.");
  } catch (err) {
    if (err.code !== 'ER_DUP_FIELDNAME') {
      console.warn("Could not alter event_registrations requires_notification column:", err.message);
    }
  }

  try {
    await pool.query("ALTER TABLE reservations ADD COLUMN attendee_limit INT NULL");
    console.log("Database migrated: added attendee_limit to reservations.");
  } catch (err) {
    if (err.code !== 'ER_DUP_FIELDNAME') {
      console.warn("Could not alter reservations table:", err.message);
    }
  }
  try {
    await pool.query("ALTER TABLE reservations ADD COLUMN is_public TINYINT(1) NOT NULL DEFAULT 0");
    console.log("Database migrated: added is_public to reservations.");
  } catch (err) {
    if (err.code !== 'ER_DUP_FIELDNAME') {
      console.warn("Could not add is_public column:", err.message);
    }
  }

  // Sprint 2: PBI 18 - Archive/Remove Venue
  try {
    await pool.query("ALTER TABLE venues ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1");
    console.log("Database migrated: added is_active to venues.");
  } catch (err) {
    if (err.code !== 'ER_DUP_FIELDNAME') {
      console.warn("Could not add is_active column:", err.message);
    }
  }

  // Sprint 2: PBI 19 - Filter Venues by Equipment
  try {
    await pool.query("ALTER TABLE venues ADD COLUMN has_projector TINYINT(1) NOT NULL DEFAULT 0");
    console.log("Database migrated: added has_projector to venues.");
  } catch (err) { if (err.code !== 'ER_DUP_FIELDNAME') console.warn(err.message); }
  try {
    await pool.query("ALTER TABLE venues ADD COLUMN has_microphone TINYINT(1) NOT NULL DEFAULT 0");
    console.log("Database migrated: added has_microphone to venues.");
  } catch (err) { if (err.code !== 'ER_DUP_FIELDNAME') console.warn(err.message); }
  try {
    await pool.query("ALTER TABLE venues ADD COLUMN has_extra_chairs TINYINT(1) NOT NULL DEFAULT 0");
    console.log("Database migrated: added has_extra_chairs to venues.");
  } catch (err) { if (err.code !== 'ER_DUP_FIELDNAME') console.warn(err.message); }

  // Equipment request status column for admin approval
  try {
    await pool.query("ALTER TABLE equipment_requests ADD COLUMN status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending'");
    console.log("Database migrated: added status to equipment_requests.");
  } catch (err) { if (err.code !== 'ER_DUP_FIELDNAME') console.warn(err.message); }

  // Sprint 2: PBI 28 - Rejection comment
  try {
    await pool.query("ALTER TABLE reservations ADD COLUMN admin_comment TEXT NULL");
    console.log("Database migrated: added admin_comment to reservations.");
  } catch (err) { if (err.code !== 'ER_DUP_FIELDNAME') console.warn(err.message); }

  // Sprint 2: PBI 27/28/29 - Notifications table
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        type ENUM('booking_confirmed','booking_rejected','event_reminder','waitlist_promoted') NOT NULL,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        link VARCHAR(255) NULL,
        is_read TINYINT(1) NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    console.log("Database migrated: ensured notifications table exists.");
  } catch (err) {
    console.warn("Could not create notifications table:", err.message);
  }

  // PBI 29: Event Reminder - scan every hour for events starting in next 24 hours
  const sendEventReminders = async () => {
    try {
      const [events] = await pool.query(`
        SELECT r.id, r.event_name, r.reservation_date, r.start_time, v.name as venue_name
        FROM reservations r
        JOIN venues v ON r.venue_id = v.id
        WHERE r.status = 'upcoming'
          AND r.reservation_date = CURDATE() + INTERVAL 1 DAY
      `);

      for (const evt of events) {
        const [attendees] = await pool.query(
          "SELECT user_id FROM event_registrations WHERE reservation_id = ? AND status = 'registered'",
          [evt.id]
        );

        for (const att of attendees) {
          // Avoid duplicate reminders
          const [existing] = await pool.query(
            "SELECT id FROM notifications WHERE user_id = ? AND type = 'event_reminder' AND message LIKE ? AND created_at >= CURDATE()",
            [att.user_id, `%${evt.event_name}%`]
          );
          if (existing.length === 0) {
            await pool.query(
              'INSERT INTO notifications (user_id, type, title, message, link) VALUES (?, ?, ?, ?, ?)',
              [att.user_id, 'event_reminder', 'Event Tomorrow!',
               `Reminder: "${evt.event_name}" starts tomorrow at ${evt.start_time} at ${evt.venue_name}. Don't forget your ticket!`,
               '/app/events']
            );
          }
        }
      }
      if (events.length > 0) {
        console.log(`Event reminders: processed ${events.length} events for tomorrow.`);
      }
    } catch (err) {
      console.warn('Event reminder scan error:', err.message);
    }
  };

  // Run once on startup, then every hour
  sendEventReminders();
  setInterval(sendEventReminders, 60 * 60 * 1000);

  const server = app.listen(port, () => {
    console.log(`Backend running on http://localhost:${port}`);
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE' && attemptsLeft > 0) {
      const nextPort = port + 1;
      console.warn(`Port ${port} is in use. Retrying on ${nextPort}...`);
      startServer(nextPort, attemptsLeft - 1);
      return;
    }

    throw error;
  });
};

startServer(basePort, maxPortAttempts);
