"""Queries and serialisation shared by the route modules."""
from .constants import CATEGORIES, CLOSED_STATUSES, LOCATIONS, PRIORITIES, STATUSES
from .db import get_db, utcnow

COMPLAINT_SELECT = """
SELECT c.*, s.name AS student_name, s.email AS student_email,
       s.student_id AS student_number,
       a.staff_id AS staff_id, st.name AS staff_name, st.department AS staff_department,
       (SELECT COUNT(*) FROM ComplaintImages i WHERE i.complaint_id = c.id) AS image_count
FROM Complaints c
JOIN Users s ON s.id = c.student_id
LEFT JOIN StaffAssignments a ON a.complaint_id = c.id AND a.unassigned_at IS NULL
LEFT JOIN Users st ON st.id = a.staff_id
"""


def serialize_user(row) -> dict:
    return {k: row[k] for k in ("id", "name", "email", "role", "student_id", "department")}


def serialize_complaint(row) -> dict:
    data = dict(row)
    data["reference"] = f"CP-{row['id']:04d}"
    data["student_user_id"] = data.pop("student_id")
    return data


def fetch_complaint(complaint_id: int):
    return get_db().execute(COMPLAINT_SELECT + " WHERE c.id = ?", (complaint_id,)).fetchone()


def complaint_detail(row) -> dict:
    db = get_db()
    data = serialize_complaint(row)
    data["images"] = [dict(r) for r in db.execute(
        "SELECT id, original_name, mime_type, size_bytes FROM ComplaintImages "
        "WHERE complaint_id = ? ORDER BY id", (row["id"],))]
    data["history"] = [dict(r) for r in db.execute(
        "SELECT h.id, h.old_status, h.new_status, h.note, h.created_at, "
        "u.name AS changed_by_name, u.role AS changed_by_role FROM StatusHistory h "
        "JOIN Users u ON u.id = h.changed_by WHERE h.complaint_id = ? ORDER BY h.id",
        (row["id"],))]
    return data


def escape_like(value: str) -> str:
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def counts_by(column: str, options: list, where="", params=()) -> list:
    # `column` and `where` are internal constants, never user input.
    rows = get_db().execute(
        f"SELECT {column} AS name, COUNT(*) AS total FROM Complaints {where} "
        f"GROUP BY {column}", params).fetchall()
    found = {r["name"]: r["total"] for r in rows}
    return [{"name": o, "total": found.get(o, 0)} for o in options]


def status_summary(student_id: int | None = None) -> dict:
    where, params = ("WHERE student_id = ?", (student_id,)) if student_id else ("", ())
    by_status = counts_by("status", STATUSES, where, params)
    totals = {r["name"]: r["total"] for r in by_status}
    urgent = get_db().execute(
        "SELECT COUNT(*) FROM Complaints WHERE priority IN ('High','Critical') "
        "AND status NOT IN (?, ?)" + (" AND student_id = ?" if student_id else ""),
        (*CLOSED_STATUSES, *params)).fetchone()[0]
    return {
        "total": sum(totals.values()),
        "pending": totals["Pending"],
        "in_progress": totals["In Progress"],
        "resolved": totals["Resolved"],
        "rejected": totals["Rejected"],
        "open_urgent": urgent,
        "by_status": by_status,
        "by_category": counts_by("category", CATEGORIES, where, params),
        "by_priority": counts_by("priority", PRIORITIES, where, params),
        "by_location": counts_by("location", LOCATIONS, where, params),
    }


def add_notification(conn, user_id, complaint_id, title, message) -> dict:
    now = utcnow()
    cursor = conn.execute(
        "INSERT INTO Notifications (user_id, complaint_id, title, message, created_at) "
        "VALUES (?, ?, ?, ?, ?)", (user_id, complaint_id, title, message, now))
    return {"id": cursor.lastrowid, "user_id": user_id, "complaint_id": complaint_id,
            "title": title, "message": message, "is_read": 0, "created_at": now}
