# MediBook GP — Run on XAMPP

## Why your database looked unchanged

The API was using **SQLite** (`backend/database/database.sqlite`), not **MySQL**.  
phpMyAdmin only shows **MySQL** databases. The new tables (`admins`, `patients`, `doctors`, `appointments`, `telehealth_messages`, etc.) are created by Laravel migrations — they must run against the database in `backend/.env`.

**Default is now MySQL** database `medibook_gp` on XAMPP.

## Database setup (MySQL / phpMyAdmin)

1. Start **Apache** and **MySQL** in XAMPP.
2. Open phpMyAdmin → database **`medibook_gp`** (created automatically on first migrate, or create it manually).
3. In PowerShell:

```powershell
cd "c:\xampp\htdocs\Medibook GP\backend"
c:\xampp\php\php.exe artisan migrate:fresh --seed --force
```

This creates **real tables** (no demo patients or doctors):

| Table | Purpose |
|-------|---------|
| `admins` | Administrator login accounts |
| `patients` | Patient accounts + profile fields |
| `doctors` | Approved doctor login accounts |
| `doctor_applications` | Pending doctor applications (resume, documents) |
| `appointments` | Bookings (patient, doctor, date, time, status, …) |
| `telehealth_messages` | All chat messages |
| `conversation_participants` | Who is in each chat |
| `medical_records` | Notes, tests, prescriptions, referrals |
| `prescriptions` | Prescription records |
| `schedule_slots` | Doctor availability |
| `invoices` | Patient payments |
| `notifications` | In-app notifications |
| `refresh_tokens` | JWT refresh tokens |
| `system_logs` | Admin audit log |

## Seed data (after `migrate:fresh --seed`)

All accounts use password **`password123`**:

| Role | Email |
|------|-------|
| Admin | `admin@medibook.com.au` |
| Patient | `jamie.lawson@email.com` |
| Patient | `marcus.lee@email.com` |
| Doctor | `s.mitchell@medibook.com.au` |
| Doctor | `j.chen@medibook.com.au` |
| Doctor | `p.sharma@medibook.com.au` |
| Doctor | `m.obrien@medibook.com.au` |
| Doctor | `e.watson@medibook.com.au` |
| Doctor | `r.patel@medibook.com.au` |

Also seeded: appointments, schedule slots, medical records, prescriptions, invoices (with invoice numbers), doctor `consultation_fee` values, and welcome telehealth messages.

## Patient dashboard (logged-in)

| Area | Route | Notes |
|------|-------|--------|
| Find doctors | `/dashboard/find-doctors` | Full search + filters inside dashboard |
| Appointments | `/dashboard/appointments` | Upcoming / past / cancelled counts from API |
| Medical records | `/dashboard/records` | View details only (no file download) |
| Payments | `/dashboard/payments` | Invoice history + Download (opens printable invoice) |
| Telehealth | `/dashboard/telehealth` | Messaging with your GP (no separate Messages page) |
| Settings | `/dashboard/settings` | Profile, in-app notification prefs, password |

Logged-in patients visiting `/search` are redirected to `/dashboard/find-doctors`.

To reload seed data:

```powershell
c:\xampp\php\php.exe artisan migrate:fresh --seed --force
```

New users created in the app (register / apply doctor) are stored in the same tables after admin approval.

## Quick start (site)

1. In XAMPP, enable **Apache `mod_rewrite`** (usually on by default).
2. Double-click **`start-medibook.bat`** (builds frontend + starts API on port 8000).
3. Open **http://localhost/Medibook%20GP/** (bookmark this URL; do not open files from `dist/` directly).

Reloading a dashboard URL (e.g. `/dashboard/appointments`) requires the root **`.htaccess`** — it serves `dist/index.html` for all app routes and maps `/assets/` to `dist/assets/`.

## API URL

- **XAMPP build**: `/Medibook GP/backend/public/api/v1`
- **Dev**: `http://127.0.0.1:8000/api/v1`

## Realtime chat (optional)

```powershell
cd services/realtime
pip install -r requirements.txt
python app.py
```
