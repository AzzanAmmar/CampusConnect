const mysql = require('mysql2/promise');
async function run() {
  const pool = mysql.createPool({ host: '127.0.0.1', user: 'root', database: 'campusconnect' });
  try {
    const [rows] = await pool.query("SELECT er.ticket_code, er.status as registration_status, r.event_name, r.reservation_date, r.start_time, r.end_time, v.name as venue_name, v.location, u.first_name as organizer_first, u.last_name as organizer_last FROM event_registrations er JOIN reservations r ON er.reservation_id = r.id JOIN venues v ON r.venue_id = v.id JOIN users u ON r.user_id = u.id WHERE er.user_id = 1 AND r.reservation_date < CURDATE() AND er.status = 'registered' ORDER BY r.reservation_date DESC");
    console.log('Rows:', rows.length);
  } catch(e) {
    console.error(e);
  }
  process.exit(0);
}
run();
