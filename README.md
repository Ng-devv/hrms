# Mini HRMS

A small Human Resource Management System for managing employee profiles, attendance, leave requests, and employee profile summaries. The app has separate admin and employee experiences.

## Features

- Admin and employee login with one-day JWTs.
- Role-protected pages and API endpoints.
- Admin employee directory with search, create, edit, delete, and AI profile summaries.
- Admin attendance marking and date filters.
- Employee daily check-in and personal attendance history.
- Employee leave applications and request history.
- Admin leave review with status filters and optional remarks.
- Admin dashboard with employee, attendance, and pending leave counts.
- Responsive frontend with a collapsible mobile sidebar.

## Tech stack

- **Frontend:** React, Vite, React Router, Axios, plain CSS.
- **Backend:** Node.js, Express, `mysql2/promise`, bcryptjs, JSON Web Tokens.
- **Database:** MySQL.
- **AI summaries:** OpenAI Chat Completions API through Node's built-in `fetch` (optional).

## Project structure

```text
hrms/
├── backend/
│   ├── src/
│   │   ├── config/db.js          # MySQL connection pool
│   │   ├── middleware/auth.js    # JWT and role checks
│   │   ├── routes/               # API route handlers
│   │   ├── services/aiService.js # OpenAI call and fallback summary
│   │   ├── seed.js               # Idempotent sample data setup
│   │   └── server.js             # Express app
│   ├── .env.example
│   └── package.json
├── database/schema.sql
├── frontend/
│   ├── src/api/                  # Axios API client
│   ├── src/components/           # Layout and protected routes
│   ├── src/context/              # Authentication state
│   ├── src/pages/                # Login and HRMS screens
│   └── src/index.css             # Shared styles
└── README.md
```

## Setup

### 1. Create the database tables

Make sure MySQL is running, then run `database/schema.sql` using MySQL Workbench or the MySQL command line. The script creates and selects the `hrms` database and creates the required tables.

For example, from the project root in PowerShell:

```powershell
Get-Content .\database\schema.sql | mysql -u root -p
```

Omit `-p` if your local MySQL root account does not have a password. If the `mysql` command is not on your PATH, open `database/schema.sql` in MySQL Workbench and execute it there.

### 2. Configure the backend

Copy `backend/.env.example` to `backend/.env`, then set the MySQL values and a private JWT secret:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your-mysql-password
DB_NAME=hrms
JWT_SECRET=use-a-long-random-secret
AI_API_KEY=
AI_MODEL=gpt-4o-mini
```

`AI_API_KEY` is optional. Keep it in `backend/.env`; do not put it in a frontend environment variable. When it is missing or the OpenAI request fails, the API creates a template-based employee summary instead.

### 3. Install dependencies and seed sample accounts

Dependencies are already installed in this project. If needed, install them from each folder:

```powershell
cd backend
npm install
npm run seed
```

The seed command only creates accounts that do not already exist:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@hrms.com` | `Admin@123` |
| Employee | `john.doe@hrms.com` | `Employee@123` |
| Employee | `jane.smith@hrms.com` | `Employee@123` |

Change these development passwords before using the app beyond local development.

### 4. Configure and run the frontend

Optionally copy `frontend/.env.example` to `frontend/.env`. Its default points to the local API:

```env
VITE_API_URL=http://localhost:5000/api
```

Run the backend and frontend in separate terminals:

```powershell
cd backend
npm run dev
```

```powershell
cd frontend
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`).

## Test the app manually

1. Sign in at the frontend as `admin@hrms.com` / `Admin@123`. The admin dashboard should show the four summary cards.
2. Use **Employees** to search, add, edit, or remove an employee. Use **AI summary** to request a profile summary; it works with a template if no API key is configured.
3. Use **Attendance** to choose a date and mark employees present or absent. Revisit the date to confirm saved statuses.
4. Sign out and sign in as `john.doe@hrms.com` / `Employee@123`. Use **My attendance** to check in once and view history. Use **My leaves** to submit a leave request and review its status.
5. Sign in again as the admin. Use **Leave requests** to approve or reject pending requests and optionally enter a remark.
6. To check the frontend production build, run `npm run build` from `frontend/`.

The backend is available at `http://localhost:5000`, with API routes under `/api`.

## API list

All successful API responses use `{ "success": true, "data": ... }`. Errors use `{ "success": false, "message": "..." }`. Protected endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/login` | Public | Sign in; returns a one-day token and user details |
| `GET` | `/api/auth/me` | Signed in | Get the current user |
| `POST` | `/api/employees` | Admin | Create employee and login |
| `GET` | `/api/employees?search=` | Admin | Search/list employee profiles |
| `GET` | `/api/employees/me` | Employee | Get own employee profile |
| `GET` | `/api/employees/:id` | Admin | Get an employee profile |
| `PUT` | `/api/employees/:id` | Admin | Update employee profile or email |
| `DELETE` | `/api/employees/:id` | Admin | Delete employee and linked login |
| `POST` | `/api/attendance` | Admin | Mark attendance; updates an existing employee/date record |
| `GET` | `/api/attendance?date=&employee_id=` | Admin | List attendance with optional filters |
| `POST` | `/api/attendance/check-in` | Employee | Check in present for today once |
| `GET` | `/api/attendance/my` | Employee | List own attendance |
| `POST` | `/api/leaves` | Employee | Apply for leave |
| `GET` | `/api/leaves/my` | Employee | List own leave requests and statuses |
| `GET` | `/api/leaves?status=` | Admin | List leave requests, optionally filtered by status |
| `PUT` | `/api/leaves/:id/status` | Admin | Approve/reject a pending request with an optional remark |
| `GET` | `/api/dashboard/stats` | Admin | Get total employees, present/absent today, and pending leaves |
| `POST` | `/api/ai/employee-summary/:id` | Admin | Generate or template an employee profile summary |

## Database structure

- `users`: unique login email, bcrypt password hash, role, and creation time.
- `employees`: employee profile linked one-to-one with a user; employee code is unique.
- `attendance`: employee, date, and present/absent status; one record per employee per date.
- `leaves`: employee leave request, date range, reason, approval status, and optional admin remark.

Foreign keys cascade deletes from users to employees and from employees to their attendance and leave records.

## AI employee summaries

The admin UI sends a request to `POST /api/ai/employee-summary/:id`. The backend loads the employee's name, designation, department, skills, experience, joining date, and attendance record count for the last 30 days. If `AI_API_KEY` is configured, the backend sends these details to the OpenAI Chat Completions API using `AI_MODEL` (default `gpt-4o-mini`) and asks for a professional 3–4 line summary. The API key is read only by the backend. If the key is absent or the external request fails, the backend returns a simple template summary.
