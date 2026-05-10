import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { pool } from './config/db.js';

const hash = (pw) => bcrypt.hashSync(pw, 10);
const ticket = () => `TKT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

async function seed() {
  console.log('Seeding database...\n');

  // ── USERS ──────────────────────────────────────────────
  const users = [
    // id=1 is already admin@isik.edu.tr
    [2, 'Ahmet', 'Yilmaz', 'ahmet@isik.edu.tr', hash('Student1!'), 'student', 1],
    [3, 'Elif', 'Demir', 'elif@isik.edu.tr', hash('Student1!'), 'student', 1],
    [4, 'Mehmet', 'Kaya', 'mehmet@isik.edu.tr', hash('Student1!'), 'student', 1],
    [5, 'Zeynep', 'Arslan', 'zeynep@isik.edu.tr', hash('Student1!'), 'student', 1],
    [6, 'Can', 'Ozturk', 'can@isik.edu.tr', hash('Staff1!'), 'staff', 1],
    [7, 'Ayse', 'Celik', 'ayse@isik.edu.tr', hash('Staff1!'), 'staff', 1],
    [8, 'Burak', 'Sahin', 'burak@isik.edu.tr', hash('Club1!'), 'club_organizer', 1],
    [9, 'Selin', 'Yildiz', 'selin@isik.edu.tr', hash('Club1!'), 'club_organizer', 1],
    [10, 'Deniz', 'Aksoy', 'deniz@isik.edu.tr', hash('Student1!'), 'student', 1],
    [11, 'Emre', 'Tas', 'emre@isik.edu.tr', hash('Student1!'), 'student', 1],
  ];

  for (const u of users) {
    await pool.query(
      `INSERT INTO users (id, first_name, last_name, email, password_hash, role, is_verified)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE first_name=VALUES(first_name)`,
      u
    );
  }
  console.log(`  ${users.length} users seeded.`);

  // ── VENUES ─────────────────────────────────────────────
  const venues = [
    [1, 'Main Auditorium', 'Engineering Block A, Floor 1', 300, 'auditorium', 'student,staff,club_organizer', 1, 1, 1, 0],
    [2, 'Computer Lab 101', 'Science Building, Floor 1', 40, 'lab', 'student,staff', 1, 1, 0, 0],
    [3, 'Sports Hall', 'Campus Sports Center', 500, 'sports_hall', 'student,staff,club_organizer', 0, 1, 0, 1],
    [4, 'Study Room A', 'Library, Floor 2', 15, 'study_room', 'student,staff,club_organizer', 1, 0, 0, 1],
    [5, 'Conference Room B', 'Admin Building, Floor 3', 50, 'other', 'staff,club_organizer', 1, 1, 1, 0],
    [6, 'Lecture Hall 201', 'Engineering Block B, Floor 2', 120, 'auditorium', 'student,staff,club_organizer', 1, 1, 0, 0],
    [7, 'Music Room', 'Arts Building, Floor 1', 25, 'other', 'student,staff,club_organizer', 0, 1, 0, 0],
    [8, 'Outdoor Amphitheater', 'Campus Garden', 400, 'other', 'staff,club_organizer', 0, 0, 0, 1],
    // PBI 18: one inactive venue for demo
    [9, 'Old Lab 3B (Renovating)', 'Science Building, Floor 3', 30, 'lab', 'student,staff', 0, 0, 0, 0],
  ];

  for (const v of venues) {
    await pool.query(
      `INSERT INTO venues (id, name, location, capacity, type, allowed_roles, is_active, has_projector, has_microphone, has_extra_chairs)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE name=VALUES(name), location=VALUES(location), capacity=VALUES(capacity),
       type=VALUES(type), allowed_roles=VALUES(allowed_roles), is_active=VALUES(is_active),
       has_projector=VALUES(has_projector), has_microphone=VALUES(has_microphone), has_extra_chairs=VALUES(has_extra_chairs)`,
      v
    );
  }
  // Deactivate venue 9
  await pool.query('UPDATE venues SET is_active = 0 WHERE id = 9');
  console.log(`  ${venues.length} venues seeded (1 inactive).`);

  // ── RESERVATIONS ───────────────────────────────────────
  // Clear old data to avoid conflicts
  await pool.query('DELETE FROM event_registrations');
  await pool.query('DELETE FROM equipment_requests');
  await pool.query('DELETE FROM notifications');
  await pool.query('DELETE FROM reservations');

  const reservations = [
    // UPCOMING / APPROVED events (public)
    [1, 8, 1, 'Annual Tech Summit 2026', '2026-05-15', '09:00', '12:00', 'upcoming', 200, 1, null],
    [2, 9, 6, 'Photography Club Exhibition', '2026-05-16', '14:00', '17:00', 'upcoming', 80, 1, null],
    [3, 6, 5, 'Faculty Research Seminar', '2026-05-17', '10:00', '12:00', 'upcoming', 40, 1, null],
    [4, 8, 3, 'Inter-University Basketball Tournament', '2026-05-18', '13:00', '17:00', 'upcoming', 300, 1, null],
    [5, 7, 1, 'Career Fair - Spring 2026', '2026-05-20', '09:00', '16:00', 'upcoming', 250, 1, null],

    // UPCOMING private events (staff only)
    [6, 6, 5, 'Department Budget Meeting', '2026-05-19', '14:00', '15:00', 'upcoming', null, 0, null],
    [7, 7, 2, 'Python Workshop for Staff', '2026-05-21', '10:00', '12:00', 'upcoming', 35, 0, null],

    // PENDING APPROVAL (for admin to demo approve/reject)
    [8, 8, 1, 'Hackathon 2026 - 24hr Coding Challenge', '2026-05-25', '09:00', '17:00', 'pending_approval', 150, 1, null],
    [9, 9, 8, 'Open-Air Movie Night', '2026-05-26', '19:00', '22:00', 'pending_approval', 350, 1, null],
    [10, 2, 4, 'Study Group - Calculus II', '2026-05-22', '15:00', '17:00', 'pending_approval', 12, 0, null],

    // CANCELLED / REJECTED (with admin comment)
    [11, 8, 3, 'Cancelled: Indoor Soccer Match', '2026-05-12', '16:00', '18:00', 'cancelled', 100, 1, 'Venue is reserved for maintenance on that day.'],
    [12, 9, 7, 'Rejected: Band Practice', '2026-05-13', '18:00', '20:00', 'cancelled', null, 0, 'Noise restrictions after 6 PM in Arts Building.'],

    // COMPLETED / PAST events (for event history - PBI 30)
    [13, 8, 1, 'Welcome Week Orientation', '2026-04-01', '09:00', '12:00', 'upcoming', 200, 1, null],
    [14, 6, 5, 'AI in Education Workshop', '2026-04-10', '10:00', '13:00', 'upcoming', 45, 1, null],
    [15, 9, 6, 'Student Film Festival', '2026-04-15', '14:00', '18:00', 'upcoming', 100, 1, null],
    [16, 7, 2, 'Cybersecurity Bootcamp', '2026-04-20', '09:00', '16:00', 'upcoming', 38, 1, null],
    [17, 8, 3, 'Spring Sports Day', '2026-04-25', '10:00', '17:00', 'upcoming', 400, 1, null],

    // Extra bookings for utilization reports (PBI 25/26)
    [18, 6, 5, 'HR All-Hands', '2026-05-05', '09:00', '10:00', 'upcoming', null, 0, null],
    [19, 6, 2, 'Lab Session - Data Structures', '2026-05-06', '11:00', '13:00', 'upcoming', 40, 0, null],
    [20, 7, 5, 'Grant Proposal Review', '2026-05-07', '14:00', '16:00', 'upcoming', null, 0, null],
  ];

  for (const r of reservations) {
    await pool.query(
      `INSERT INTO reservations (id, user_id, venue_id, event_name, reservation_date, start_time, end_time, status, attendee_limit, is_public, admin_comment)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      r
    );
  }
  console.log(`  ${reservations.length} reservations seeded.`);

  // ── EQUIPMENT REQUESTS ─────────────────────────────────
  const equipment = [
    [1, 1, 1, 1, 20],   // Tech Summit: projector + mic + 20 chairs
    [2, 2, 1, 0, 0],    // Photo Exhibition: projector
    [3, 3, 1, 1, 0],    // Research Seminar: projector + mic
    [4, 5, 1, 1, 50],   // Career Fair: projector + mic + 50 chairs
    [5, 8, 1, 0, 30],   // Hackathon: projector + 30 chairs
    [6, 13, 1, 1, 0],   // Welcome Week: projector + mic
    [7, 14, 1, 1, 0],   // AI Workshop: projector + mic
    [8, 15, 1, 0, 0],   // Film Festival: projector
  ];

  for (const e of equipment) {
    await pool.query(
      `INSERT INTO equipment_requests (id, reservation_id, projector, microphone, extra_chairs_count) VALUES (?, ?, ?, ?, ?)`,
      e
    );
  }
  console.log(`  ${equipment.length} equipment requests seeded.`);

  // ── EVENT REGISTRATIONS (RSVP + WAITLIST) ──────────────
  const registrations = [
    // Tech Summit (res 1, cap 200) - several registered
    [1, 2, 1, 'registered', ticket()],
    [2, 3, 1, 'registered', ticket()],
    [3, 4, 1, 'registered', ticket()],
    [4, 5, 1, 'registered', ticket()],
    [5, 10, 1, 'registered', ticket()],
    [6, 11, 1, 'registered', ticket()],

    // Photo Exhibition (res 2, cap 80)
    [7, 2, 2, 'registered', ticket()],
    [8, 4, 2, 'registered', ticket()],
    [9, 10, 2, 'registered', ticket()],

    // Basketball Tournament (res 4, cap 300) - many registered + some waitlisted
    [10, 2, 4, 'registered', ticket()],
    [11, 3, 4, 'registered', ticket()],
    [12, 4, 4, 'registered', ticket()],
    [13, 5, 4, 'registered', ticket()],
    [14, 10, 4, 'registered', ticket()],
    [15, 11, 4, 'registered', ticket()],

    // Career Fair (res 5, cap 250) - several registered
    [16, 2, 5, 'registered', ticket()],
    [17, 3, 5, 'registered', ticket()],
    [18, 5, 5, 'registered', ticket()],
    [19, 10, 5, 'registered', ticket()],

    // PAST events registrations (for event history - PBI 30)
    // Welcome Week (res 13)
    [20, 2, 13, 'registered', ticket()],
    [21, 3, 13, 'registered', ticket()],
    [22, 4, 13, 'registered', ticket()],
    [23, 5, 13, 'registered', ticket()],
    [24, 10, 13, 'registered', ticket()],

    // AI Workshop (res 14)
    [25, 2, 14, 'registered', ticket()],
    [26, 3, 14, 'registered', ticket()],

    // Film Festival (res 15)
    [27, 2, 15, 'registered', ticket()],
    [28, 4, 15, 'registered', ticket()],
    [29, 5, 15, 'registered', ticket()],
    [30, 10, 15, 'registered', ticket()],
    [31, 11, 15, 'registered', ticket()],

    // Cybersecurity Bootcamp (res 16)
    [32, 3, 16, 'registered', ticket()],
    [33, 10, 16, 'registered', ticket()],

    // Spring Sports Day (res 17)
    [34, 2, 17, 'registered', ticket()],
    [35, 3, 17, 'registered', ticket()],
    [36, 4, 17, 'registered', ticket()],
    [37, 5, 17, 'registered', ticket()],
    [38, 10, 17, 'registered', ticket()],
    [39, 11, 17, 'registered', ticket()],
  ];

  for (const r of registrations) {
    await pool.query(
      `INSERT INTO event_registrations (id, user_id, reservation_id, status, ticket_code) VALUES (?, ?, ?, ?, ?)`,
      r
    );
  }
  console.log(`  ${registrations.length} event registrations seeded.`);

  // ── NOTIFICATIONS ──────────────────────────────────────
  const notifications = [
    // Booking confirmations
    [8, 'booking_confirmed', 'Booking Confirmed', 'Your event "Annual Tech Summit 2026" at Main Auditorium on May 15 has been approved!', '/app/bookings', 0],
    [9, 'booking_confirmed', 'Booking Confirmed', 'Your event "Photography Club Exhibition" at Lecture Hall 201 on May 16 has been approved!', '/app/bookings', 0],
    [6, 'booking_confirmed', 'Booking Confirmed', 'Your event "Faculty Research Seminar" at Conference Room B on May 17 has been approved.', '/app/bookings', 1],
    [8, 'booking_confirmed', 'Booking Confirmed', 'Your event "Inter-University Basketball Tournament" at Sports Hall on May 18 has been approved!', '/app/bookings', 1],
    [7, 'booking_confirmed', 'Booking Confirmed', 'Your event "Career Fair - Spring 2026" at Main Auditorium on May 20 has been approved.', '/app/bookings', 1],

    // Rejection notifications
    [8, 'booking_rejected', 'Booking Rejected', 'Your event "Indoor Soccer Match" has been rejected. Admin comment: Venue is reserved for maintenance on that day.', '/app/reservations/new', 0],
    [9, 'booking_rejected', 'Booking Rejected', 'Your event "Band Practice" has been rejected. Admin comment: Noise restrictions after 6 PM in Arts Building.', '/app/reservations/new', 0],

    // Waitlist promotions
    [2, 'waitlist_promoted', 'Spot Opened Up!', 'A spot has opened for "Annual Tech Summit 2026". You have been automatically registered!', '/app/events', 1],

    // Event reminders (for events happening "tomorrow")
    [2, 'event_reminder', 'Event Tomorrow!', 'Reminder: "Annual Tech Summit 2026" starts tomorrow at 09:00 at Main Auditorium. Don\'t forget your ticket!', '/app/events', 0],
    [3, 'event_reminder', 'Event Tomorrow!', 'Reminder: "Annual Tech Summit 2026" starts tomorrow at 09:00 at Main Auditorium.', '/app/events', 0],
    [4, 'event_reminder', 'Event Tomorrow!', 'Reminder: "Photography Club Exhibition" is coming up on May 16 at Lecture Hall 201.', '/app/events', 0],
  ];

  for (const n of notifications) {
    await pool.query(
      `INSERT INTO notifications (user_id, type, title, message, link, is_read) VALUES (?, ?, ?, ?, ?, ?)`,
      n
    );
  }
  console.log(`  ${notifications.length} notifications seeded.`);

  // ── SUMMARY ────────────────────────────────────────────
  const [userCount] = await pool.query('SELECT COUNT(*) as c FROM users');
  const [venueCount] = await pool.query('SELECT COUNT(*) as c FROM venues');
  const [resCount] = await pool.query('SELECT COUNT(*) as c FROM reservations');
  const [regCount] = await pool.query('SELECT COUNT(*) as c FROM event_registrations');
  const [notifCount] = await pool.query('SELECT COUNT(*) as c FROM notifications');
  const [eqCount] = await pool.query('SELECT COUNT(*) as c FROM equipment_requests');

  console.log('\n=== SEED COMPLETE ===');
  console.log(`  Users:          ${userCount[0].c}`);
  console.log(`  Venues:         ${venueCount[0].c} (1 inactive)`);
  console.log(`  Reservations:   ${resCount[0].c}`);
  console.log(`  Equipment Req:  ${eqCount[0].c}`);
  console.log(`  Registrations:  ${regCount[0].c}`);
  console.log(`  Notifications:  ${notifCount[0].c}`);

  console.log('\n=== LOGIN CREDENTIALS ===');
  console.log('  Admin:          admin@isik.edu.tr / Admin123!');
  console.log('  Staff:          can@isik.edu.tr / Staff1!');
  console.log('  Staff:          ayse@isik.edu.tr / Staff1!');
  console.log('  Club Organizer: burak@isik.edu.tr / Club1!');
  console.log('  Club Organizer: selin@isik.edu.tr / Club1!');
  console.log('  Student:        ahmet@isik.edu.tr / Student1!');
  console.log('  Student:        elif@isik.edu.tr / Student1!');
  console.log('  Student:        mehmet@isik.edu.tr / Student1!');
  console.log('  Student:        zeynep@isik.edu.tr / Student1!');
  console.log('  Student:        deniz@isik.edu.tr / Student1!');
  console.log('  Student:        emre@isik.edu.tr / Student1!');

  console.log('\n=== DEMO SCENARIOS ===');
  console.log('  1. Login as admin  -> Dashboard shows stats, activity feed');
  console.log('  2. Admin Venues    -> 9 venues (1 inactive), toggle active, equipment shown');
  console.log('  3. Admin Events    -> 3 pending to approve/reject, 7 approved, 2 rejected with comments');
  console.log('  4. Admin Events    -> Click "View Attendees" on approved events to see registrations');
  console.log('  5. Admin Users     -> 11 users, change roles, search');
  console.log('  6. Admin Reports   -> Venue utilization + Peak times with data');
  console.log('  7. Login as student (ahmet) -> Browse Venues with equipment filters');
  console.log('  8. Student Events  -> 5 public events, RSVP to get QR ticket');
  console.log('  9. Student Bookings -> See bookings, edit (date change re-triggers approval)');
  console.log('  10. Event History  -> 5 past attended events with download');
  console.log('  11. Notification bell -> Unread alerts for confirmations, rejections, reminders');
  console.log('  12. Login as club_organizer (burak) -> See own events, pending approvals');

  await pool.end();
}

seed().catch(err => { console.error('Seed failed:', err); process.exit(1); });
