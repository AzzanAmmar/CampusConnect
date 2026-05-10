import { pool } from './backend/config/db.js';

async function alterTable() {
  try {
    const connection = await pool.getConnection();
    console.log("Connected to DB, checking for allowed_roles column...");
    
    try {
      await connection.query("ALTER TABLE venues ADD COLUMN allowed_roles VARCHAR(255) NOT NULL DEFAULT 'student,staff,club_organizer';");
      console.log("Successfully added 'allowed_roles' column to 'venues' table.");
    } catch (err) {
      if (err.code === 'ER_DUP_FIELDNAME') {
        console.log("'allowed_roles' column already exists.");
      } else {
        throw err;
      }
    }
    
    connection.release();
    process.exit(0);
  } catch (err) {
    console.error("Failed to alter table:", err);
    process.exit(1);
  }
}

alterTable();
