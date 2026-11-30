import os
import secrets
import sqlite3
from flask import Blueprint, current_app, g, jsonify, request
from werkzeug.security import check_password_hash, generate_password_hash

from ..auth import create_token, login_required
from ..db import get_db, transaction, utcnow
from ..errors import ApiError
from ..services import serialize_user
from ..validators import STUDENT_ID_RE, Validator, json_body

bp = Blueprint("auth", __name__, url_prefix="/api/auth")

# Compared against when the email is unknown, so both paths take similar time.
_DUMMY_HASH = generate_password_hash("not-a-real-account")


@bp.post("/register")
def register():
    """Public sign-up always creates a student. Admins are created by init_db.py only."""
    v = Validator(json_body())
    name = v.text("name", "Full name", 2, 80)
    email = v.email()
    password = v.new_password()
    student_id = v.text("student_id", "Student ID", 4, 20).upper()
    department = v.text("department", "Department", 2, 80)
    if "student_id" not in v.errors and not STUDENT_ID_RE.match(student_id):
        v.errors["student_id"] = "Use letters, numbers, '-' or '/'."
    v.check()
    try:
        with transaction() as conn:
            cursor = conn.execute(
                "INSERT INTO Users (name, email, password_hash, role, student_id, "
                "department, created_at) VALUES (?, ?, ?, 'student', ?, ?, ?)",
                (name, email, generate_password_hash(password), student_id,
                 department, utcnow()))
    except sqlite3.IntegrityError as error:
        field = "student_id" if "student_id" in str(error) else "email"
        label = "student ID" if field == "student_id" else "email"
        raise ApiError(f"That {label} is already registered.", 409,
                       {field: "Already registered."})
    user = get_db().execute("SELECT * FROM Users WHERE id = ?", (cursor.lastrowid,)).fetchone()
    return jsonify(token=create_token(user["id"]), user=serialize_user(user)), 201

@bp.post("/admin-register")
def admin_register():
    """Create an admin account only with the configured invitation code."""
    v = Validator(json_body())

    name = v.text("name", "Full name", 2, 80)
    email = v.email()
    password = v.new_password()
    invitation_code = v.text(
        "invitation_code", "Invitation code", 8, 128
    )

    v.check()

    expected_code = os.environ.get("ADMIN_INVITE_CODE")

    if not expected_code:
        raise ApiError("Admin registration is not configured.", 503)

    throttle = current_app.extensions["login_throttle"]
    key = (request.remote_addr, "admin-registration")
    throttle.check(key)

    if not secrets.compare_digest(invitation_code, expected_code):
        throttle.fail(key)
        raise ApiError("Invalid invitation code.", 403)

    try:
        with transaction() as conn:
            cursor = conn.execute(
                "INSERT INTO Users "
                "(name, email, password_hash, role, created_at) "
                "VALUES (?, ?, ?, 'admin', ?)",
                (
                    name,
                    email,
                    generate_password_hash(password),
                    utcnow()
                )
            )
    except sqlite3.IntegrityError:
        raise ApiError(
            "That email is already registered.",
            409,
            {"email": "Already registered."}
        )

    throttle.reset(key)

    user = get_db().execute(
        "SELECT * FROM Users WHERE id = ?",
        (cursor.lastrowid,)
    ).fetchone()

    return jsonify(
        token=create_token(user["id"]),
        user=serialize_user(user)
    ), 201
@bp.post("/login")
def login():
    v = Validator(json_body())
    email = v.email()
    password = v.data.get("password")
    if not isinstance(password, str) or not 1 <= len(password) <= 128:
        v.errors["password"] = "Password is required."
    role = v.choice("role", "Account type", ["student", "admin"])
    v.check()

    throttle = current_app.extensions["login_throttle"]
    key = (request.remote_addr, email)
    throttle.check(key)
    user = get_db().execute("SELECT * FROM Users WHERE email = ?", (email,)).fetchone()
    stored = user["password_hash"] if user and user["password_hash"] else _DUMMY_HASH
    valid = check_password_hash(stored, password)
    if not (user and valid and user["role"] == role):
        throttle.fail(key)
        raise ApiError("Incorrect email, password or account type.", 401)
    throttle.reset(key)
    return jsonify(token=create_token(user["id"]), user=serialize_user(user))


@bp.get("/me")
@login_required()
def me():
    return jsonify(user=serialize_user(g.user))
