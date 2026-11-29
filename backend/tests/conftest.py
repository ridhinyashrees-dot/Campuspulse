import io
import sys
from pathlib import Path

import pytest
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from campuspulse import create_app  # noqa: E402
from seed import seed_database  # noqa: E402

# Throwaway values for an isolated temporary database.
ADMIN_PW = "TestAdmin#12345"
STUDENT_PW = "TestStudent#12345"


@pytest.fixture
def app(tmp_path, monkeypatch):
    monkeypatch.setenv("DEMO_ADMIN_PASSWORD", ADMIN_PW)
    monkeypatch.setenv("DEMO_STUDENT_PASSWORD", STUDENT_PW)
    application = create_app({
        "TESTING": True,
        "SECRET_KEY": "test-only-secret-key-0123456789abcdef",
        "DATABASE_PATH": str(tmp_path / "test.db"),
        "UPLOAD_FOLDER": str(tmp_path / "uploads"),
    })
    with application.app_context():
        seed_database()
    return application


@pytest.fixture
def client(app):
    return app.test_client()


def sign_in(client, email, password, role):
    response = client.post("/api/auth/login",
                           json={"email": email, "password": password, "role": role})
    assert response.status_code == 200, response.get_json()
    return response.get_json()["token"]


def bearer(token):
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def admin_token(client):
    return sign_in(client, "admin@campuspulse.edu", ADMIN_PW, "admin")


@pytest.fixture
def student_token(client):
    return sign_in(client, "aarav@student.campuspulse.edu", STUDENT_PW, "student")


@pytest.fixture
def other_token(client):
    return sign_in(client, "priya@student.campuspulse.edu", STUDENT_PW, "student")


def png_bytes():
    buffer = io.BytesIO()
    Image.new("RGB", (40, 30), "navy").save(buffer, "PNG")
    return buffer.getvalue()


def complaint_form(**changes):
    form = {"title": "Broken light in corridor",
            "description": "The corridor light has not worked for three days.",
            "category": "Electrical", "location": "Academic Block B",
            "location_detail": "Corridor 2", "priority": "High"}
    form.update(changes)
    return form


def create(client, token, **changes):
    return client.post("/api/complaints", data=complaint_form(**changes),
                       headers=bearer(token), content_type="multipart/form-data")
