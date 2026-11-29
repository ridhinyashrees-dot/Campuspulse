from flask import Blueprint, g, jsonify

from ..auth import login_required
from ..db import get_db, transaction
from ..errors import ApiError
from ..realtime import emit_to_user

bp = Blueprint("notifications", __name__, url_prefix="/api/notifications")


@bp.get("")
@login_required()
def list_notifications():
    db = get_db()
    items = db.execute(
        "SELECT * FROM Notifications WHERE user_id = ? ORDER BY id DESC LIMIT 100",
        (g.user["id"],)).fetchall()
    unread = db.execute(
        "SELECT COUNT(*) FROM Notifications WHERE user_id = ? AND is_read = 0",
        (g.user["id"],)).fetchone()[0]
    return jsonify(items=[dict(r) for r in items], unread=unread)


@bp.post("/<int:notification_id>/read")
@login_required()
def mark_read(notification_id):
    with transaction() as conn:
        changed = conn.execute(
            "UPDATE Notifications SET is_read = 1 WHERE id = ? AND user_id = ?",
            (notification_id, g.user["id"])).rowcount
    if not changed:
        raise ApiError("Notification not found.", 404)
    emit_to_user(g.user["id"], "notification:read", {})
    return jsonify(ok=True)


@bp.post("/read-all")
@login_required()
def mark_all_read():
    with transaction() as conn:
        conn.execute("UPDATE Notifications SET is_read = 1 WHERE user_id = ?", (g.user["id"],))
    emit_to_user(g.user["id"], "notification:read", {})
    return jsonify(ok=True)
