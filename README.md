# CampusPulse

Real-Time Campus Issue Reporting and Tracking System.

Students report infrastructure problems and follow them to resolution. Administrators
prioritise, assign and analyse them. Status changes arrive live over Socket.IO.

**Stack:** React + Vite, Tailwind CSS, Recharts, Lucide React · Flask, Flask-SocketIO, SQLite

## Setup on Windows (VS Code, PowerShell)

Prerequisites: **Python 3.10–3.13** and **Node.js 20.19 or newer** (22 LTS recommended).
Check with `python --version` and `node --version`.

Open the `campuspulse` folder in VS Code. The commands below call the virtual
environment's Python and `npm.cmd` directly, so you do not need to change the
PowerShell execution policy.

### Terminal 1: backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe setup_env.py
.\.venv\Scripts\python.exe init_db.py
.\.venv\Scripts\python.exe app.py
```

The API runs at `http://127.0.0.1:5000`. Check `http://127.0.0.1:5000/api/health`.

### Terminal 2: frontend

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Open **http://localhost:5173**.

### Next time

```powershell
# Terminal 1
cd backend; .\.venv\Scripts\python.exe app.py
# Terminal 2
cd frontend; npm.cmd run dev
```

## Demo logins (local demo only)

| Role | Email | Password |
|---|---|---|
| Admin | admin@campuspulse.edu | `CampusAdmin#2026` |
| Student | aarav@student.campuspulse.edu | `Student#2026` |
| Student | priya@student.campuspulse.edu | `Student#2026` |
| Student | rohan@student.campuspulse.edu | `Student#2026` |
| Student | sneha@student.campuspulse.edu | `Student#2026` |

Choose the matching **Student** or **Admin** tab on the sign-in page. When **Admin** is selected, the sign-in page also shows a demo account panel and a button to fill the credentials automatically.
These passwords come from `DEMO_ADMIN_PASSWORD` and `DEMO_STUDENT_PASSWORD` in
`backend/.env` (copied from `.env.example`); no application code contains them.
If you change them after the database has already been seeded, run `init_db.py --reset` (this deletes existing demo records and uploads).

Sample data: 1 admin, 4 students, 6 maintenance staff (assignable, no sign-in),
24 complaints with history, assignments, notifications and a few placeholder images.
Dates are relative to the day you seed.

## Admin login troubleshooting

For the preloaded local administrator, select **Admin** on the sign-in page and use:

- Email: `admin@campuspulse.edu`
- Password: `CampusAdmin#2026`

If the login is rejected, make sure you ran `setup_env.py` **before** `init_db.py` and that `backend/.env` contains `DEMO_ADMIN_PASSWORD=CampusAdmin#2026`. If the database was previously created with different demo credentials, reset it only if you are comfortable deleting its current data:

```powershell
cd backend
.\.venv\Scripts\python.exe init_db.py --reset
```

## Try the real-time feature

1. In one browser tab, sign in as **Aarav** and stay on the dashboard.
2. In a **second tab**, sign in as the **admin** (each tab keeps its own session.
   Open a fresh tab and type the address; "Duplicate tab" copies the session).
3. As admin, open one of Aarav's complaints, change the status and save.
4. Aarav's tab shows a toast, a new bell count and updated cards without a refresh.
5. Stop the backend: an **Offline** banner appears. Start it again: the app
   reconnects and refetches anything it missed.

## Tests and production build

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest tests -v

cd ..\frontend
npm.cmd run build
npm.cmd run preview    # stop "npm run dev" first: both use port 5173
```

The tests use a temporary database, so your demo data is not touched.

### Verification status of this delivery

The build environment had no package downloads. Flask, Werkzeug, PyJWT, Pillow and
pytest were installed. **Flask-SocketIO, Vite, Recharts, Lucide, React Router and
socket.io-client were not.**

| Check | Result |
|---|---|
| Backend tests (39) | Passed, with a temporary stand-in for Flask-SocketIO |
| Socket.IO event targeting | Checked against that stand-in only. No real connection was made |
| Browser end-to-end checks (35) | Passed in Chromium against the Flask API, with stand-ins for the router, charts, icons and socket client |
| Tailwind | CSS compiled with Tailwind 4.3.3 (`package.json` asks for 4.1.x) |
| `npm run build`, real charts and icons, live Socket.IO | **Not yet run. Run the commands above and the two-tab check** |

The stand-ins and the browser test script are not part of the project.

## Project structure

```
campuspulse/
├── README.md
├── .gitignore
├── backend/
│   ├── app.py              # entry point
│   ├── init_db.py          # create / reset the database
│   ├── seed.py             # demo data
│   ├── setup_env.py        # creates .env with a random SECRET_KEY
│   ├── requirements.txt
│   ├── .env.example
│   ├── campuspulse/
│   │   ├── __init__.py     # app factory, error handlers, security headers
│   │   ├── config.py  constants.py  db.py  schema.sql
│   │   ├── auth.py         # JWT, role guard, login throttle
│   │   ├── validators.py  errors.py  uploads.py  services.py
│   │   ├── realtime.py     # Socket.IO authentication and rooms
│   │   └── routes/         # auth, complaints, notifications, admin
│   └── tests/              # conftest.py, test_api.py
└── frontend/
    ├── package.json  vite.config.js  index.html  .env.example
    ├── public/favicon.svg
    └── src/
        ├── App.jsx  main.jsx  index.css
        ├── components/     # layout, charts, lists, admin panel, UI kit
        ├── context/        # auth, live connection, toasts
        ├── hooks/          # useApi, useMeta
        ├── lib/            # API client, formatting
        └── pages/
```

## API summary

All routes except health, meta, register and login need `Authorization: Bearer <token>`.

| Method | Route | Access |
|---|---|---|
| GET | `/api/health`, `/api/meta` | Public |
| POST | `/api/auth/register`, `/api/auth/login` | Public |
| GET | `/api/auth/me` | Signed in |
| GET | `/api/stats` | Signed in (students see their own) |
| GET | `/api/complaints` (`q, status, category, location, priority, sort, page, per_page`) | Signed in |
| POST | `/api/complaints` (multipart, up to 3 `images`) | Student |
| GET | `/api/complaints/<id>`, `/api/images/<id>` | Owner or admin |
| GET / POST | `/api/notifications`, `/<id>/read`, `/read-all` | Own notifications |
| PATCH | `/api/admin/complaints/<id>` | Admin |
| GET | `/api/admin/staff`, `/api/admin/analytics` | Admin |

**Socket.IO:** the client sends `{ token }` when connecting. The server picks the
rooms. Events: `complaint:changed`, `notification:new`, `notification:read`.

**Database tables:** `Users`, `Complaints`, `ComplaintImages`, `Notifications`,
`StatusHistory`, `StaffAssignments`. They are created automatically at startup, with
foreign keys, check constraints and one active assignment per complaint.
To start over, stop the backend and run `.\.venv\Scripts\python.exe init_db.py --reset`
(**this deletes all data and uploads**).

## Security

- Salted password hashes (Werkzeug); admin accounts cannot be self-registered.
- Roles are read from the database on every API request.
- Students get "not found" for other students' complaints and images.
- Parameterised SQL; server-side validation of all inputs.
- Uploads are size-limited, decoded, re-encoded (removing EXIF/GPS data), renamed
  randomly and served only to authorised users.
- Five failed sign-ins for one email from one address cause a five-minute lock.
- `SECRET_KEY` is generated into `.env`, which Git ignores.

## Troubleshooting

| Problem | Fix |
|---|---|
| `SECRET_KEY is missing` | Run `setup_env.py`. If `.env` already exists with an empty key, delete it first |
| "Cannot reach the server" or Offline | Make sure `app.py` is running on port 5000 |
| Port 5173 in use | Stop the other Vite process |
| Port 5000 in use | Set `PORT=5001` in `backend/.env`; copy `frontend/.env.example` to `frontend/.env` and set `BACKEND_URL=http://127.0.0.1:5001` |
| Socket stays Offline on a custom address | Add that address to `CORS_ORIGINS` in `backend/.env` |
| `python` not found | Try `py -m venv .venv` for the first Python command |

## Known limitations

- Intended for local or demo use. It runs on the Werkzeug development server;
  deployment would need a production server, HTTPS and serving the built frontend.
- One server process only: live events and the login throttle live in memory.
- The token is kept in `sessionStorage` (readable by any injected script) and
  expires after 8 hours. There are no refresh tokens or server-side revocation,
  and an already open socket is not cut when its token expires.
- No password reset, email verification or email/SMS/push notifications.
- Staff cannot sign in. Staff, categories and locations cannot be managed in the UI
  (edit `seed.py` or `constants.py`; changing categories or locations needs a database reset).
- Students cannot edit, withdraw or comment on a complaint after submitting it.
- If two admins edit the same field, the last save wins.
- Analytics days use UTC. Notifications show the latest 100.
- No lock file is included. `npm install` creates one; commit it.
- No automated frontend tests are included.
