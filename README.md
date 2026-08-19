# CampusConnect — Campus Venue & Event Management System

CampusConnect is a web application built for university campuses to handle venue reservations, event organization, equipment requests, and digital ticketing, all with role-based access control.

---

## Features

**Authentication & Role-Based Access Control**
- Multi-role login: Student, Staff, Club Organizer, and Administrator
- Mandatory university email validation and password security
- Verification and password reset workflow

**Venue Management**
- Browse campus venues filtered by capacity, type (Auditorium, Lab, Sports Hall, Study Room), and available equipment
- Admin controls for adding, updating, archiving, and setting role permissions per venue

**Event Reservation & Approval Flow**
- Book campus venues with conflict checking and attendee limits
- Admin approval workflow with approval/rejection comments

**Digital Ticketing & RSVP**
- Public and role-restricted event registration
- Instant QR code ticket generation upon registration/approval
- Waitlist management for full-capacity events

**Equipment Request Integration**
- Request event equipment (projectors, microphones, extra chairs) during venue reservation

**Notifications System**
- Automated in-app notifications for booking approvals/rejections, event reminders, and waitlist updates

**Offline Fallback Mode**
- In-memory fallback store when the database is offline or unconfigured, so demos and local development keep working without interruption

---

## Tech Stack

**Frontend**
- Framework: React 19 + Vite
- Routing: React Router DOM v7
- QR Generation: `qrcode.react`
- Styling: Modern CSS with glassmorphism and custom design tokens

**Backend**
- Runtime: Node.js (ES Modules)
- Framework: Express.js
- Database: MySQL (`mysql2` connection pool)
- Security: JWT authentication, `bcryptjs` password hashing, CORS protection
- Email: `nodemailer` (with a local dev fallback)

---

## Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+ recommended)
- [MySQL Server](https://www.mysql.com/) (optional — the system supports offline fallback mode)

### 1. Clone the repository

```bash
git clone https://github.com/your-username/CampusConnect.git
cd CampusConnect
```

### 2. Backend setup

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend` folder (you can copy `.env.example`):

```bash
cp .env.example .env
```

Adjust the environment variables if you're using a local MySQL server:

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=campusconnect
JWT_SECRET=super_secret_key_campus_connect_2026
PORT=5000
```

Start the backend server:

```bash
npm run dev
```

The backend runs at `http://localhost:5000`.

### 3. Frontend setup

In a new terminal window:

```bash
cd frontend
npm install
npm run dev
```

The frontend launches at `http://localhost:5173`.

---

## Database Setup & Seeding (optional)

If you're using MySQL:

1. Run the SQL schema at `backend/sql/schema.sql` in MySQL Workbench or the CLI.
2. Seed initial sample data (venues, sample accounts, equipment):

```bash
cd backend
npm run seed
```

---

## Demo Login Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| Admin | `admin@isik.edu.tr` | `Admin123!` |
| Student | `ahmet@isik.edu.tr` | `Student1!` |
| Staff | `can@isik.edu.tr` | `Staff1!` |
| Club Organizer | `burak@isik.edu.tr` | `Club1!` |

In offline fallback mode, use `admin@campusconnect.local` with password `Admin123!` for admin access.

---

## Project Structure

```
CampusConnect/
├── backend/
│   ├── config/          # DB connection configuration
│   ├── controllers/     # API route handlers
│   ├── middleware/      # Auth & JWT verification middleware
│   ├── routes/          # Express route definitions
│   ├── services/        # Business logic & services
│   ├── sql/             # Database schema (schema.sql)
│   ├── utils/           # Helper utilities & offline fallback store
│   ├── .env.example     # Environment template
│   ├── seed.js          # Database seed script
│   └── server.js        # Entry point
├── frontend/
│   ├── public/          # Static assets
│   ├── src/             # React components, pages, and context
│   ├── index.html       # HTML entry
│   └── vite.config.js   # Vite configuration
├── package.json         # Root workspace scripts
├── .gitignore            # Git ignore rules
└── README.md             # Documentation
```

---

## License

This project is open-source under the [MIT License](LICENSE).
