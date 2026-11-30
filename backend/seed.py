"""Realistic demo data. Called by init_db.py."""
import io
import os
import random
from datetime import datetime, timedelta, timezone

from PIL import Image, ImageDraw
from werkzeug.security import generate_password_hash

from campuspulse.db import transaction
from campuspulse.uploads import save_image

ADMIN = ("Dr. Meera Nair", "admin@campuspulse.edu", "Campus Operations")

STUDENTS = [
    ("Aarav Sharma", "aarav@student.campuspulse.edu", "CS2024001", "Computer Science"),
    ("Priya Patel", "priya@student.campuspulse.edu", "EC2024014", "Electronics"),
    ("Rohan Das", "rohan@student.campuspulse.edu", "ME2023027", "Mechanical"),
    ("Sneha Iyer", "sneha@student.campuspulse.edu", "IT2024033", "Information Technology"),
]

STAFF = [
    ("Ramesh Kumar", "ramesh@staff.campuspulse.edu", "Electrical Maintenance"),
    ("Suresh Yadav", "suresh@staff.campuspulse.edu", "Plumbing"),
    ("Anita Verma", "anita@staff.campuspulse.edu", "IT & Network"),
    ("Joseph Mathew", "joseph@staff.campuspulse.edu", "Carpentry & Civil"),
    ("Lakshmi Reddy", "lakshmi@staff.campuspulse.edu", "Housekeeping"),
    ("Imran Sheikh", "imran@staff.campuspulse.edu", "Security"),
]

# (title, description, category, location, detail, priority, status, days_ago,
#  student index, staff index or None)
COMPLAINTS = [
    ("Wi-Fi keeps dropping in reading hall", "The library Wi-Fi disconnects every few minutes in the second floor reading hall, so online journals are unusable.", "Internet & Wi-Fi", "Central Library", "2nd floor reading hall", "High", "In Progress", 2, 0, 2),
    ("Ceiling fan not working in Room 204", "Two of the four ceiling fans in Room 204 do not start. The room becomes very warm during afternoon lectures.", "Electrical", "Academic Block A", "Room 204", "Medium", "Pending", 1, 0, None),
    ("Water leakage near ground floor washroom", "A pipe joint is leaking continuously outside the washroom and the corridor floor is slippery.", "Plumbing", "Academic Block A", "Ground floor corridor", "Critical", "In Progress", 1, 1, 1),
    ("Projector shows a flickering image", "The projector flickers and turns green after about ten minutes, interrupting presentations.", "Classroom Equipment", "Academic Block A", "Room 301", "High", "Resolved", 12, 0, 0),
    ("Broken chairs in the reading section", "At least five chairs have loose or broken backrests and are unsafe to sit on.", "Furniture", "Central Library", "Ground floor", "Medium", "Pending", 4, 2, None),
    ("Exposed wiring beside lab entrance", "A switchboard cover is missing and live wires are visible right next to the lab door.", "Electrical", "Computer Science Lab", "Lab 2 entrance", "Critical", "Resolved", 9, 3, 0),
    ("Several lab computers have no network", "Eight systems in the last row cannot reach the network, so students are sharing machines.", "Internet & Wi-Fi", "Computer Science Lab", "Lab 1, last row", "High", "In Progress", 3, 0, 2),
    ("Air conditioner dripping on desks", "The wall AC unit is dripping water onto two workstations near the window.", "Electrical", "Computer Science Lab", "Lab 3", "High", "Pending", 0, 1, None),
    ("Drinking water cooler is not cooling", "The water cooler near the cafeteria counter has been dispensing warm water all week.", "Plumbing", "Cafeteria", "Near billing counter", "Medium", "Resolved", 18, 2, 1),
    ("Overflowing dustbins after lunch", "Bins are not emptied between lunch slots and waste spills onto the seating area.", "Cleanliness", "Cafeteria", "Outdoor seating", "Low", "Resolved", 22, 3, 4),
    ("Hostel corridor lights are out", "All lights on the third floor corridor have been off for two nights.", "Electrical", "Boys Hostel", "Block C, 3rd floor", "High", "In Progress", 2, 2, 0),
    ("Blocked drain in shared bathroom", "The shower area drain is blocked and water collects ankle deep.", "Plumbing", "Boys Hostel", "Block B, 1st floor", "High", "Pending", 3, 2, None),
    ("Main gate latch is damaged", "The hostel side gate does not latch properly and stays open at night.", "Safety & Security", "Girls Hostel", "East side gate", "Critical", "Resolved", 7, 1, 5),
    ("Slow internet in common room", "Internet speed in the common room is too slow to attend online sessions in the evening.", "Internet & Wi-Fi", "Girls Hostel", "Common room", "Medium", "Pending", 6, 3, None),
    ("Basketball court floodlight broken", "One floodlight is shattered, leaving half of the court dark for evening practice.", "Electrical", "Sports Complex", "Basketball court", "Medium", "In Progress", 11, 2, 0),
    ("Potholes at the two-wheeler entrance", "Deep potholes at the entrance fill with water and riders have nearly skidded.", "Civil & Structural", "Parking Area", "Two-wheeler gate", "High", "Pending", 14, 0, None),
    ("Stage microphone has loud static", "The stage microphones produce heavy static whenever the second channel is used.", "Classroom Equipment", "Main Auditorium", "Stage", "Medium", "Resolved", 25, 1, 0),
    ("Request for an extra personal charging socket", "Please install an additional socket at one specific seat in the classroom for personal use.", "Other", "Academic Block B", "Room 110", "Low", "Rejected", 16, 3, None),
    ("Cracked window pane in classroom", "A window pane is badly cracked and glass pieces may fall onto the bench below.", "Civil & Structural", "Academic Block B", "Room 112", "High", "Resolved", 20, 0, 3),
    ("Whiteboard surface is unreadable", "The whiteboard no longer erases and old writing makes new notes impossible to read.", "Classroom Equipment", "Academic Block B", "Room 205", "Low", "Pending", 8, 1, None),
    ("Library washroom needs cleaning", "The first floor washroom has not been cleaned today and soap dispensers are empty.", "Cleanliness", "Central Library", "1st floor washroom", "Medium", "Resolved", 5, 3, 4),
    ("Loose floor tiles near admin entrance", "Several tiles move when stepped on and someone could easily trip.", "Civil & Structural", "Administrative Block", "Main entrance", "Medium", "In Progress", 10, 2, 3),
    ("Garden path lamps not switching on", "Lamps along the path from the library to the hostels stay off after sunset.", "Safety & Security", "Campus Grounds", "Library to hostel path", "High", "Pending", 5, 1, None),
    ("Stairwell light flickering", "The light in the north stairwell flickers constantly and sometimes goes out.", "Electrical", "Academic Block A", "North stairwell", "Medium", "Resolved", 27, 0, 0),
]

CLOSING_NOTES = {
    "Resolved": "Inspected on site, repair completed and verified with a working test.",
    "Rejected": "Not approved: personal fixtures are outside the campus maintenance policy.",
}


def _stamp(moment):
    return moment.strftime("%Y-%m-%dT%H:%M:%SZ")


def _demo_image(caption):
    image = Image.new("RGB", (960, 600), (226, 232, 240))
    draw = ImageDraw.Draw(image)
    draw.rectangle((60, 60, 900, 540), outline=(100, 116, 139), width=6)
    draw.line((60, 540, 380, 250, 560, 420, 700, 300, 900, 540), fill=(100, 116, 139), width=6)
    draw.ellipse((700, 120, 790, 210), fill=(148, 163, 184))
    draw.text((90, 90), f"DEMO IMAGE - {caption}", fill=(15, 23, 42))
    buffer = io.BytesIO()
    image.save(buffer, "PNG")
    return buffer.getvalue()


def demo_password(name):
    value = os.getenv(name, "")
    if len(value) < 8:
        raise SystemExit(f"{name} must be set (8+ characters) in backend/.env. "
                         "Run 'python setup_env.py' first.")
    return value


def seed_database():
    admin_password = demo_password("DEMO_ADMIN_PASSWORD")
    student_password = demo_password("DEMO_STUDENT_PASSWORD")
    rng = random.Random(42)
    now = datetime.now(timezone.utc).replace(microsecond=0)
    joined = _stamp(now - timedelta(days=60))

    with transaction() as conn:
        def add_user(name, email, role, password=None, student_id=None, department=None):
            return conn.execute(
                "INSERT INTO Users (name, email, password_hash, role, student_id, "
                "department, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (name, email, generate_password_hash(password) if password else None,
                 role, student_id, department, joined)).lastrowid

        admin_id = add_user(ADMIN[0], ADMIN[1], "admin", admin_password, department=ADMIN[2])
        students = [add_user(n, e, "student", student_password, s, d)
                    for n, e, s, d in STUDENTS]
        staff = [add_user(n, e, "staff", department=d) for n, e, d in STAFF]

        # Insert oldest first so ids increase with time.
        for index, item in enumerate(sorted(COMPLAINTS, key=lambda c: -c[7])):
            (title, description, category, location, detail, priority, status,
             days_ago, student, worker) = item
            created = now - timedelta(days=days_ago, hours=rng.randint(1, 8))
            if days_ago == 0:
                created = now - timedelta(minutes=rng.randint(10, 90))
            step = (now - created) / 3
            started = created + min(step, timedelta(hours=rng.randint(2, 20)))
            finished = started + min(step, timedelta(hours=rng.randint(4, 48)))
            last = {"Pending": created, "In Progress": started}.get(status, finished)
            note = CLOSING_NOTES.get(status, "")
            complaint_id = conn.execute(
                "INSERT INTO Complaints (student_id, title, description, category, location, "
                "location_detail, priority, status, resolution_note, created_at, updated_at, "
                "resolved_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (students[student], title, description, category, location, detail, priority,
                 status, note, _stamp(created), _stamp(last),
                 _stamp(finished) if status == "Resolved" else None)).lastrowid

            history = [(None, "Pending", "Complaint submitted", students[student], created)]
            if status in ("In Progress", "Resolved"):
                history.append(("Pending", "In Progress", "Work has been scheduled.",
                                admin_id, started))
            if status == "Resolved":
                history.append(("In Progress", "Resolved", note, admin_id, finished))
            if status == "Rejected":
                history.append(("Pending", "Rejected", note, admin_id, finished))
            for old, new, text, user, moment in history:
                conn.execute(
                    "INSERT INTO StatusHistory (complaint_id, old_status, new_status, note, "
                    "changed_by, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                    (complaint_id, old, new, text, user, _stamp(moment)))
            if worker is not None:
                conn.execute(
                    "INSERT INTO StaffAssignments (complaint_id, staff_id, assigned_by, "
                    "assigned_at) VALUES (?, ?, ?, ?)",
                    (complaint_id, staff[worker], admin_id, _stamp(started)))
            if status != "Pending":
                conn.execute(
                    "INSERT INTO Notifications (user_id, complaint_id, title, message, "
                    "is_read, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                    (students[student], complaint_id, f"Status updated: {status}",
                     f"CP-{complaint_id:04d} '{title}' is now {status}.",
                     0 if days_ago <= 5 else 1, _stamp(last)))
            if index % 6 == 0:
                data = _demo_image(f"CP-{complaint_id:04d} {location}")
                record = {"filename": f"demo-{complaint_id}.png", "data": data}
                save_image(record)
                conn.execute(
                    "INSERT INTO ComplaintImages (complaint_id, filename, original_name, "
                    "mime_type, size_bytes, created_at) VALUES (?, ?, 'demo.png', "
                    "'image/png', ?, ?)",
                    (complaint_id, record["filename"], len(data), _stamp(created)))
