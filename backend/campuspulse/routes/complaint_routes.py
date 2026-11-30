from pathlib import Path

from flask import Blueprint, current_app, g, jsonify, request, send_from_directory

from ..auth import login_required
from ..constants import (CATEGORIES, HOTSPOT_THRESHOLD, LOCATIONS, PRIORITIES, STATUSES)
from ..db import get_db, transaction, utcnow
from ..errors import ApiError
from ..realtime import emit_to_admins, emit_to_user
from ..services import (COMPLAINT_SELECT, add_notification, complaint_detail,
                        escape_like, fetch_complaint, serialize_complaint, status_summary)
from ..uploads import process_images, save_image
from ..validators import Validator

bp = Blueprint("complaints", __name__, url_prefix="/api")

SORTS = {
    "newest": "c.created_at DESC, c.id DESC",
    "oldest": "c.created_at ASC, c.id ASC",
    "updated": "c.updated_at DESC, c.id DESC",
    "priority": "CASE c.priority WHEN 'Critical' THEN 0 WHEN 'High' THEN 1 "
                "WHEN 'Medium' THEN 2 ELSE 3 END, c.created_at DESC",
}


def int_arg(name, default, low, high):
    try:
        value = int(request.args.get(name, default))
    except ValueError:
        raise ApiError(f"'{name}' must be a whole number.")
    return max(low, min(high, value))


def visible_complaint(complaint_id):
    """404 (not 403) for other students' complaints, so ids reveal nothing."""
    row = fetch_complaint(complaint_id)
    if row is None or (g.user["role"] == "student" and row["student_id"] != g.user["id"]):
        raise ApiError("Complaint not found.", 404)
    return row


@bp.get("/health")
def health():
    get_db().execute("SELECT 1")
    return jsonify(status="ok")


@bp.get("/meta")
def meta():
    return jsonify(categories=CATEGORIES, locations=LOCATIONS, priorities=PRIORITIES,
                   statuses=STATUSES, hotspot_threshold=HOTSPOT_THRESHOLD)


@bp.get("/stats")
@login_required()
def stats():
    return jsonify(status_summary(g.user["id"] if g.user["role"] == "student" else None))


@bp.get("/complaints")
@login_required()
def list_complaints():
    clauses, params = [], []
    if g.user["role"] == "student":
        clauses.append("c.student_id = ?")
        params.append(g.user["id"])

    for field, options in (("status", STATUSES), ("category", CATEGORIES),
                           ("location", LOCATIONS), ("priority", PRIORITIES)):
        value = request.args.get(field, "")
        if value:
            if value not in options:
                raise ApiError(f"Invalid {field} filter.")
            clauses.append(f"c.{field} = ?")
            params.append(value)

    query = request.args.get("q", "").strip()[:100]
    if query:
        like = f"%{escape_like(query)}%"
        fields = ["c.title", "c.description", "c.location", "c.location_detail",
                  "('CP-' || printf('%04d', c.id))"]
        if g.user["role"] == "admin":
            fields.append("s.name")
        clauses.append("(" + " OR ".join(f"{f} LIKE ? ESCAPE '\\'" for f in fields) + ")")
        params.extend([like] * len(fields))

    sort = request.args.get("sort", "newest")
    if sort not in SORTS:
        raise ApiError("Invalid sort option.")
    page = int_arg("page", 1, 1, 100000)
    per_page = int_arg("per_page", 10, 1, 100)
    where = (" WHERE " + " AND ".join(clauses)) if clauses else ""

    db = get_db()
    total = db.execute(
        "SELECT COUNT(*) FROM Complaints c JOIN Users s ON s.id = c.student_id" + where,
        params).fetchone()[0]
    rows = db.execute(
        f"{COMPLAINT_SELECT}{where} ORDER BY {SORTS[sort]} LIMIT ? OFFSET ?",
        (*params, per_page, (page - 1) * per_page)).fetchall()
    return jsonify(items=[serialize_complaint(r) for r in rows], total=total, page=page,
                   per_page=per_page, pages=max(1, -(-total // per_page)))


@bp.post("/complaints")
@login_required("student")
def create_complaint():
    v = Validator(request.form)
    title = v.text("title", "Title", 5, 120)
    description = v.text("description", "Description", 15, 2000)
    category = v.choice("category", "Category", CATEGORIES)
    location = v.choice("location", "Location", LOCATIONS)
    detail = v.text("location_detail", "Location detail", 0, 120)
    priority = v.choice("priority", "Priority", PRIORITIES)
    v.check()
    images = process_images(request.files.getlist("images"))

    written, outgoing = [], []
    now = utcnow()
    try:
        with transaction() as conn:
            complaint_id = conn.execute(
                "INSERT INTO Complaints (student_id, title, description, category, location, "
                "location_detail, priority, created_at, updated_at) "
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (g.user["id"], title, description, category, location, detail, priority,
                 now, now)).lastrowid
            conn.execute(
                "INSERT INTO StatusHistory (complaint_id, old_status, new_status, note, "
                "changed_by, created_at) VALUES (?, NULL, 'Pending', 'Complaint submitted', ?, ?)",
                (complaint_id, g.user["id"], now))
            for item in images:
                written.append(save_image(item))
                conn.execute(
                    "INSERT INTO ComplaintImages (complaint_id, filename, original_name, "
                    "mime_type, size_bytes, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                    (complaint_id, item["filename"], item["original_name"],
                     item["mime_type"], len(item["data"]), now))
            for admin in conn.execute("SELECT id FROM Users WHERE role = 'admin'").fetchall():
                outgoing.append(add_notification(
                    conn, admin["id"], complaint_id, f"New {priority.lower()} priority issue",
                    f"CP-{complaint_id:04d}: {title} at {location}"))
    except Exception:
        for path in written:
            path.unlink(missing_ok=True)
        raise

    # Emit only after the commit, so clients that refetch see the new data.
    event = {"complaint_id": complaint_id, "action": "created"}
    emit_to_admins("complaint:changed", event)
    emit_to_user(g.user["id"], "complaint:changed", event)
    for note in outgoing:
        emit_to_user(note["user_id"], "notification:new", note)
    return jsonify(complaint=complaint_detail(fetch_complaint(complaint_id))), 201


@bp.get("/complaints/<int:complaint_id>")
@login_required()
def get_complaint(complaint_id):
    return jsonify(complaint=complaint_detail(visible_complaint(complaint_id)))


@bp.get("/images/<int:image_id>")
@login_required()
def get_image(image_id):
    image = get_db().execute(
        "SELECT * FROM ComplaintImages WHERE id = ?", (image_id,)).fetchone()
    if image is None:
        raise ApiError("Image not found.", 404)
    visible_complaint(image["complaint_id"])
    folder = Path(current_app.config["UPLOAD_FOLDER"])
    response = send_from_directory(folder, image["filename"], mimetype=image["mime_type"])
    response.headers["Cache-Control"] = "private, max-age=3600"
    return response
