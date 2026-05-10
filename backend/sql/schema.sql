CREATE DATABASE IF NOT EXISTS campusconnect;
USE campusconnect;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  birth_date DATE NULL,
  birth_country VARCHAR(100) NULL,
  birth_city VARCHAR(100) NULL,
  gender ENUM('male','female','other','prefer_not_to_say') NULL,
  address TEXT NULL,
  phone_number VARCHAR(30) NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('student', 'staff', 'club_organizer', 'admin') NOT NULL DEFAULT 'student',
  is_verified TINYINT(1) NOT NULL DEFAULT 0,
  verification_token VARCHAR(255) NULL,
  reset_password_token VARCHAR(255) NULL,
  reset_password_expires_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Manual admin seed to match acceptance criteria for Administrator Login
-- Password: Admin123!
INSERT INTO users (
  first_name, last_name, email, password_hash, role, is_verified
)
VALUES (
  'System',
  'Administrator',
  'admin@isik.edu.tr',
  '$2a$10$3euPcmQFCiblsZeEu5s7p.9B6Q/EXYc0ZP6YJ6mRfj7Pj8AqhH4Rm',
  'admin',
  1
)
ON DUPLICATE KEY UPDATE email = email;

-- Epic 4: Request Event Equipment
CREATE TABLE IF NOT EXISTS equipment_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  reservation_id INT NOT NULL,
  projector TINYINT(1) NOT NULL DEFAULT 0,
  microphone TINYINT(1) NOT NULL DEFAULT 0,
  extra_chairs_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Epic 2: Venue Management
CREATE TABLE IF NOT EXISTS venues (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  location VARCHAR(150) NOT NULL,
  capacity INT NOT NULL,
  type ENUM('auditorium', 'lab', 'sports_hall', 'study_room', 'other') NOT NULL DEFAULT 'other',
  allowed_roles VARCHAR(255) NOT NULL DEFAULT 'student,staff,club_organizer',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  has_projector TINYINT(1) NOT NULL DEFAULT 0,
  has_microphone TINYINT(1) NOT NULL DEFAULT 0,
  has_extra_chairs TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Epic 3: Reservation Management (Event Booking)
CREATE TABLE IF NOT EXISTS reservations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  venue_id INT NOT NULL,
  event_name VARCHAR(200) NOT NULL,
  reservation_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  status ENUM('upcoming', 'cancelled', 'completed', 'pending_approval') NOT NULL DEFAULT 'upcoming',
  attendee_limit INT NULL,
  is_public TINYINT(1) NOT NULL DEFAULT 1,
  admin_comment TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE CASCADE
);

-- Epic 5: Ticketing & RSVP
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
);

-- Epic 6: Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  type VARCHAR(50) NOT NULL,
  title VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  link VARCHAR(255) NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
