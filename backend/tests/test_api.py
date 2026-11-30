import io
from pathlib import Path

import jwt
import pytest

from conftest import STUDENT_PW, bearer, create, png_bytes, sign_in

NEW_USER = {"name": "Test Student", "email": "new@student.campuspulse.edu",
            "password": "Passw0rd123", "student_id": "CS2025999",
            "department": "Computer Science"}


# ---------- authentication ----------
def test_health_and_meta(client):
    assert client.get("/api/health").get_json() == {"status": "ok"}
    assert "Pending" in client.get("/api/meta").get_json()["statuses"]


def test_register_then_login(client, app):
    response = client.post("/api/auth/register", json={**NEW_USER, "role": "admin"})
    assert response.status_code == 201
    assert response.get_json()["user"]["role"] == "student"  # role cannot be chosen
    assert "password_hash" not in response.get_json()["user"]
    sign_in(client, NEW_USER["email"], NEW_USER["password"], "student")
    assert client.post("/api/auth/register", json=NEW_USER).status_code == 409


def test_passwords_are_hashed(app):
    from campuspulse.db import get_db
    with app.app_context():
        rows = get_db().execute("SELECT password_hash FROM Users WHERE password_hash IS NOT NULL")
        for row in rows:
            assert STUDENT_PW not in row[0]
            assert row[0].startswith(("scrypt:", "pbkdf2:"))


@pytest.mark.parametrize("field,value", [
    ("email", "bad"), ("password", "short"), ("password", "lettersonly"),
    ("name", ""), ("student_id", "!!"), ("name", 123)])
def test_register_validation(client, field, value):
    response = client.post("/api/auth/register", json={**NEW_USER, field: value})
    assert response.status_code == 422
    assert field in response.get_json()["fields"]


def test_login_failures_and_throttle(client):
    body = {"email": "admin@campuspulse.edu", "password": "wrong-password", "role": "admin"}
    for _ in range(5):
        assert client.post("/api/auth/login", json=body).status_code == 401
    assert client.post("/api/auth/login", json=body).status_code == 429


def test_role_must_match_and_staff_cannot_sign_in(client):
    for email, role in [("aarav@student.campuspulse.edu", "admin"),
                        ("ramesh@staff.campuspulse.edu", "student")]:
        response = client.post("/api/auth/login",
                               json={"email": email, "password": STUDENT_PW, "role": role})
        assert response.status_code == 401


def test_bad_and_forged_tokens(client):
    forged = jwt.encode({"sub": "1", "exp": 9999999999}, "x" * 40, algorithm="HS256")
    for headers in ({}, bearer("garbage"), bearer(forged)):
        assert client.get("/api/auth/me", headers=headers).status_code == 401


# ---------- permissions ----------
@pytest.mark.parametrize("method,url", [
    ("get", "/api/admin/analytics"), ("get", "/api/admin/staff"),
    ("patch", "/api/admin/complaints/1")])
def test_admin_routes_are_protected(client, student_token, method, url):
    assert getattr(client, method)(url, json={}).status_code == 401
    response = getattr(client, method)(url, json={}, headers=bearer(student_token))
    assert response.status_code == 403


def test_admin_cannot_create_complaint(client, admin_token):
    assert create(client, admin_token).status_code == 403


def test_students_are_isolated(client, student_token, other_token):
    created = create(client, student_token)
    complaint_id = created.get_json()["complaint"]["id"]
    assert client.get(f"/api/complaints/{complaint_id}",
                      headers=bearer(other_token)).status_code == 404
    listing = client.get("/api/complaints?per_page=100", headers=bearer(other_token)).get_json()
    assert complaint_id not in [c["id"] for c in listing["items"]]
    mine = client.get("/api/notifications", headers=bearer(student_token)).get_json()["items"]
    assert client.post(f"/api/notifications/{mine[0]['id']}/read",
                       headers=bearer(other_token)).status_code == 404


# ---------- complaints and uploads ----------
def test_create_with_image_and_protected_download(client, app, student_token,
                                                  other_token, admin_token):
    response = create(client, student_token,
                      images=(io.BytesIO(png_bytes()), "../../evil name.png"))
    assert response.status_code == 201, response.get_json()
    complaint = response.get_json()["complaint"]
    assert complaint["status"] == "Pending"
    assert complaint["history"][0]["new_status"] == "Pending"
    image = complaint["images"][0]
    assert "/" not in image["original_name"] and "\\" not in image["original_name"]
    url = f"/api/images/{image['id']}"
    assert client.get(url).status_code == 401
    assert client.get(url, headers=bearer(other_token)).status_code == 404
    for token in (student_token, admin_token):
        download = client.get(url, headers=bearer(token))
        assert download.status_code == 200 and download.mimetype == "image/png"
        download.close()


@pytest.mark.parametrize("files", [
    [(b"<script>alert(1)</script>", "fake.png")],
    [(b"GIF89a\x01\x00\x01\x00\x00\x00\x00;", "a.gif")],
    [(b"x" * (5 * 1024 * 1024 + 1), "huge.jpg")],
    [(png_bytes(), f"{n}.png") for n in range(4)]])
def test_bad_uploads_leave_nothing_behind(client, app, student_token, files):
    before = client.get("/api/stats", headers=bearer(student_token)).get_json()["total"]
    on_disk = len(list(Path(app.config["UPLOAD_FOLDER"]).iterdir()))
    response = create(client, student_token,
                      images=[(io.BytesIO(data), name) for data, name in files])
    assert response.status_code == 422
    assert client.get("/api/stats", headers=bearer(student_token)).get_json()["total"] == before
    assert len(list(Path(app.config["UPLOAD_FOLDER"]).iterdir())) == on_disk


def test_complaint_validation(client, student_token):
    response = create(client, student_token, title="x", category="Nope",
                      location="Moon", priority="Urgent", description="short")
    assert response.status_code == 422
    assert set(response.get_json()["fields"]) == {
        "title", "description", "category", "location", "priority"}


def test_search_filters_sort_and_pagination(client, admin_token):
    def get(query):
        return client.get(f"/api/complaints?{query}", headers=bearer(admin_token))
    wifi = get("q=wi-fi").get_json()
    assert wifi["total"] >= 1
    assert get("q=CP-0001").get_json()["total"] == 1
    assert get("q=%25").get_json()["total"] == 0        # % is literal
    assert get("q=' OR 1=1 --").get_json()["total"] == 0
    both = get("status=Pending&location=Boys Hostel&category=Plumbing&priority=High").get_json()
    assert both["total"] == 1
    page = get("per_page=5&page=2&sort=priority").get_json()
    assert len(page["items"]) == 5 and page["pages"] > 1
    for bad in ("status=Done", "sort=id;drop", "page=abc"):
        assert get(bad).status_code == 400


def test_unknown_resources_are_json_404(client, admin_token):
    for url in ("/api/complaints/9999", "/api/images/9999", "/api/nope",
                f"/api/complaints/{10**30}"):
        response = client.get(url, headers=bearer(admin_token))
        assert response.status_code == 404 and response.is_json, url


# ---------- admin workflow ----------
def test_full_status_workflow(client, student_token, admin_token):
    cid = create(client, student_token).get_json()["complaint"]["id"]
    url, admin = f"/api/admin/complaints/{cid}", bearer(admin_token)
    staff = client.get("/api/admin/staff", headers=admin).get_json()["items"]

    updated = client.patch(url, headers=admin, json={
        "status": "In Progress", "staff_id": staff[0]["id"], "priority": "Critical",
        "comment": "Electrician on the way."}).get_json()["complaint"]
    assert (updated["status"], updated["staff_id"], updated["priority"]) == (
        "In Progress", staff[0]["id"], "Critical")

    reassigned = client.patch(url, headers=admin, json={"staff_id": staff[1]["id"]})
    assert reassigned.get_json()["complaint"]["staff_id"] == staff[1]["id"]

    assert client.patch(url, headers=admin, json={"status": "Resolved"}).status_code == 422
    done = client.patch(url, headers=admin, json={
        "status": "Resolved", "resolution_note": "Replaced the tube light."}).get_json()["complaint"]
    assert done["resolved_at"] and done["resolution_note"] == "Replaced the tube light."
    assert [h["new_status"] for h in done["history"]] == ["Pending", "In Progress", "Resolved"]

    reopened = client.patch(url, headers=admin, json={"status": "Pending"}).get_json()["complaint"]
    assert reopened["resolved_at"] is None and reopened["resolution_note"] == ""

    cleared = client.patch(url, headers=admin, json={"staff_id": None}).get_json()["complaint"]
    assert cleared["staff_id"] is None
    notes = client.get("/api/notifications", headers=bearer(student_token)).get_json()
    assert any(n["title"] == "Status updated: Resolved" for n in notes["items"])


@pytest.mark.parametrize("body", [
    {}, {"status": "Done"}, {"staff_id": 1}, {"staff_id": True}, {"staff_id": 10**30},
    {"status": "Rejected"}, {"role": "admin"}, {"priority": None}])
def test_invalid_admin_updates(client, admin_token, body):
    response = client.patch("/api/admin/complaints/1", json=body, headers=bearer(admin_token))
    assert response.status_code == 422


def test_failed_update_changes_nothing(client, admin_token):
    admin = bearer(admin_token)
    before = client.get("/api/complaints/1", headers=admin).get_json()
    client.patch("/api/admin/complaints/1", headers=admin,
                 json={"priority": "Critical", "staff_id": 999999})
    assert client.get("/api/complaints/1", headers=admin).get_json() == before


def test_mark_notifications_read(client, student_token):
    headers = bearer(student_token)
    assert client.post("/api/notifications/read-all", headers=headers).status_code == 200
    assert client.get("/api/notifications", headers=headers).get_json()["unread"] == 0


def test_analytics_is_consistent(client, admin_token):
    data = client.get("/api/admin/analytics", headers=bearer(admin_token)).get_json()
    total = data["summary"]["total"]
    for key in ("by_status", "by_category", "by_priority", "by_location"):
        assert sum(r["total"] for r in data["summary"][key]) == total
    assert sum(h["total"] for h in data["hotspots"]) == total
    assert all(h["frequent"] == (h["total"] >= 3) for h in data["hotspots"])
    assert len(data["trend"]) == 30
    assert sum(d["reported"] for d in data["trend"]) == total


# ---------- Socket.IO ----------
def socket_for(app, token=None):
    from campuspulse.realtime import socketio
    return socketio.test_client(app, auth={"token": token} if token else None)


def names(events):
    return [e["name"] for e in events]


def test_socket_rejects_unauthenticated(app):
    assert not socket_for(app).is_connected()
    assert not socket_for(app, "garbage").is_connected()


def test_socket_events_reach_only_the_right_users(app, client, student_token,
                                                  other_token, admin_token):
    owner = socket_for(app, student_token)
    other = socket_for(app, other_token)
    admin = socket_for(app, admin_token)
    assert owner.is_connected() and other.is_connected() and admin.is_connected()

    cid = create(client, student_token).get_json()["complaint"]["id"]
    assert {"complaint:changed", "notification:new"} <= set(names(admin.get_received()))
    assert names(owner.get_received()) == ["complaint:changed"]
    assert other.get_received() == []

    client.patch(f"/api/admin/complaints/{cid}", json={"status": "In Progress"},
                 headers=bearer(admin_token))
    events = {e["name"]: e["args"][0] for e in owner.get_received()}
    assert events["complaint:changed"]["status"] == "In Progress"
    assert events["notification:new"]["complaint_id"] == cid
    assert "complaint:changed" in names(admin.get_received())
    assert other.get_received() == []
    for sock in (owner, other, admin):
        sock.disconnect()
