from datetime import datetime, timedelta, timezone

from flask import Blueprint, g, jsonify,request

from ..auth import login_required
from ..constants import CLOSED_STATUSES, HOTSPOT_THRESHOLD, PRIORITIES, STATUSES
from ..db import get_db, transaction, utcnow
from ..errors import ApiError
from ..realtime import emit_to_admins, emit_to_user
from ..services import add_notification, complaint_detail, fetch_complaint, status_summary
from ..validators import Validator, json_body

bp = Blueprint("admin", __name__, url_prefix="/api/admin")

ALLOWED_FIELDS = {"status", "priority", "staff_id", "resolution_note", "comment"}


@bp.patch("/complaints/<int:complaint_id>")
@login_required("admin")
def update_complaint(complaint_id):
    """Atomically update status, priority, assignment and resolution note."""
    data = json_body()
    unknown = set(data) - ALLOWED_FIELDS
    if unknown:
        raise ApiError(f"Unknown field(s): {', '.join(sorted(unknown))}.", 422)
    if not data:
        raise ApiError("Nothing to update.", 422)

    v = Validator(data)
    status = v.choice("status", "Status", STATUSES) if "status" in data else None
    priority = v.choice("priority", "Priority", PRIORITIES) if "priority" in data else None
    note = (v.text("resolution_note", "Resolution note", 0, 1000)
            if "resolution_note" in data else None)
    comment = v.text("comment", "Comment", 0, 500) if "comment" in data else ""
    staff_id = data.get("staff_id")
    if staff_id is not None and (type(staff_id) is not int or not 0 < staff_id < 2**31):
        v.errors["staff_id"] = "Select a valid staff member."
    v.check()

    now = utcnow()
    notification = None
    with transaction() as conn:
        row = fetch_complaint(complaint_id)
        if row is None:
            raise ApiError("Complaint not found.", 404)

        old_status = row["status"]
        new_status = status or old_status
        new_priority = priority or row["priority"]
        if note is not None:
            new_note = note
        elif new_status != old_status:
            new_note = ""  # an old closing note must not describe a new status
        else:
            new_note = row["resolution_note"]
        if new_status in CLOSED_STATUSES and not new_note:
            message = f"A resolution note is required when marking an issue {new_status}."
            raise ApiError(message, 422, {"resolution_note": message})

        changes = []
        if new_status != old_status:
            changes.append(f"status changed to {new_status}")
        if new_priority != row["priority"]:
            changes.append(f"priority set to {new_priority}")
        if new_note != row["resolution_note"] and new_note:
            changes.append("a resolution note was added")

        if "staff_id" in data and staff_id != row["staff_id"]:
            staff = None
            if staff_id is not None:
                staff = conn.execute(
                    "SELECT * FROM Users WHERE id = ? AND role = 'staff'", (staff_id,)).fetchone()
                if staff is None:
                    raise ApiError("Staff member not found.", 422,
                                   {"staff_id": "Select a valid staff member."})
            conn.execute(
                "UPDATE StaffAssignments SET unassigned_at = ? "
                "WHERE complaint_id = ? AND unassigned_at IS NULL", (now, complaint_id))
            if staff:
                conn.execute(
                    "INSERT INTO StaffAssignments (complaint_id, staff_id, assigned_by, "
                    "assigned_at) VALUES (?, ?, ?, ?)",
                    (complaint_id, staff_id, g.user["id"], now))
                changes.append(f"assigned to {staff['name']}")
            else:
                changes.append("staff assignment removed")

        if not changes and not comment and new_note == row["resolution_note"]:
            raise ApiError("No changes to save.", 422)

        resolved_at = row["resolved_at"]
        if new_status != old_status:
            resolved_at = now if new_status == "Resolved" else None
        conn.execute(
            "UPDATE Complaints SET status = ?, priority = ?, resolution_note = ?, "
            "resolved_at = ?, updated_at = ? WHERE id = ?",
            (new_status, new_priority, new_note, resolved_at, now, complaint_id))

        # The timeline records status changes and admin comments.
        if new_status != old_status or comment:
            history_note = comment or (new_note if new_status in CLOSED_STATUSES else "")
            conn.execute(
                "INSERT INTO StatusHistory (complaint_id, old_status, new_status, note, "
                "changed_by, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                (complaint_id, old_status, new_status, history_note, g.user["id"], now))
        if comment:
            changes.append("an update was posted")

        if changes:
            title = (f"Status updated: {new_status}" if new_status != old_status
                     else "Complaint updated")
            summary = "; ".join(changes)
            notification = add_notification(
                conn, row["student_id"], complaint_id, title,
                f"CP-{complaint_id:04d} '{row['title']}': {summary}.")

    updated = fetch_complaint(complaint_id)
    event = {"complaint_id": complaint_id, "action": "updated", "status": updated["status"]}
    emit_to_user(updated["student_id"], "complaint:changed", event)
    emit_to_admins("complaint:changed", event)
    if notification:
        emit_to_user(updated["student_id"], "notification:new", notification)
    return jsonify(complaint=complaint_detail(updated))


@bp.route("/staff", methods=["POST"])
@login_required("admin")
def create_staff():
    data = json_body()
    v = Validator(data)

    name = v.text("name", "Full name", 2, 80)
    email = v.email()
    department = v.text("department", "Department", 2, 80)

    v.check()

    try:
        with transaction() as conn:
            cursor = conn.execute(
                """
                INSERT INTO Users
                (name, email, password_hash, role, department, created_at)
                VALUES (?, ?, NULL, 'staff', ?, ?)
                """,
                (name, email, department, utcnow())
            )
    except sqlite3.IntegrityError:
        raise ApiError(
            "This email is already registered.",
            409,
            {"email": "Email already exists."}
        )

    return jsonify(
        message="Staff member added successfully.",
        id=cursor.lastrowid
    ), 201


@bp.route("/staff", methods=["GET"])
@login_required("admin")
def staff_list():
    rows = get_db().execute(
        """
        SELECT u.id, u.name, u.email, u.department,
               COALESCE(SUM(c.status IN ('Pending','In Progress')), 0) AS active,
               COALESCE(SUM(c.status = 'Resolved'), 0) AS resolved,
               COUNT(c.id) AS total
        FROM Users u
        LEFT JOIN StaffAssignments a
            ON a.staff_id = u.id AND a.unassigned_at IS NULL
        LEFT JOIN Complaints c ON c.id = a.complaint_id
        WHERE u.role = 'staff'
        GROUP BY u.id ORDER BY u.name
        """
    ).fetchall()

    return jsonify(items=[dict(r) for r in rows])

@bp.get("/analytics")
@login_required("admin")
def analytics():
    db = get_db()
    summary = status_summary()

    hotspots = [dict(r) for r in db.execute(
        """
        SELECT location AS name, COUNT(*) AS total,
               SUM(status IN ('Pending','In Progress')) AS open,
               SUM(priority IN ('High','Critical')) AS urgent
        FROM Complaints GROUP BY location
        ORDER BY total DESC, open DESC, name
        """)]
    for spot in hotspots:
        spot["frequent"] = spot["total"] >= HOTSPOT_THRESHOLD
        top = db.execute(
            "SELECT category FROM Complaints WHERE location = ? GROUP BY category "
            "ORDER BY COUNT(*) DESC, category LIMIT 1", (spot["name"],)).fetchone()
        spot["top_category"] = top["category"]

    today = datetime.now(timezone.utc).date()
    days = [(today - timedelta(days=i)).isoformat() for i in range(29, -1, -1)]

    def per_day(column):  # `column` is an internal constant
        return {r["day"]: r["total"] for r in db.execute(
            f"SELECT substr({column}, 1, 10) AS day, COUNT(*) AS total FROM Complaints "
            f"WHERE {column} IS NOT NULL AND substr({column}, 1, 10) >= ? GROUP BY day",
            (days[0],))}

    created, resolved = per_day("created_at"), per_day("resolved_at")
    trend = [{"date": d, "reported": created.get(d, 0), "resolved": resolved.get(d, 0)}
             for d in days]
    average = db.execute(
        "SELECT AVG((julianday(resolved_at) - julianday(created_at)) * 24) "
        "FROM Complaints WHERE status = 'Resolved'").fetchone()[0]
    decided = summary["total"] - summary["rejected"]
    return jsonify(
        summary=summary, hotspots=hotspots, trend=trend,
        hotspot_threshold=HOTSPOT_THRESHOLD,
        avg_resolution_hours=round(average, 1) if average is not None else None,
        resolution_rate=round(100 * summary["resolved"] / decided) if decided else 0)
