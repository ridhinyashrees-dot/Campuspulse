import time
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from functools import wraps

import jwt
from flask import current_app, g, request

from .db import get_db
from .errors import ApiError


def create_token(user_id: int) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "iat": now,
        "exp": now + timedelta(hours=current_app.config["TOKEN_HOURS"]),
    }
    return jwt.encode(payload, current_app.config["SECRET_KEY"], algorithm="HS256")


def user_from_token(token: str):
    """Return the user row for a valid token, else None. Role always comes from the DB."""
    try:
        payload = jwt.decode(
            token, current_app.config["SECRET_KEY"], algorithms=["HS256"],
            options={"require": ["exp", "sub"]},
        )
        user_id = int(payload["sub"])
    except (jwt.PyJWTError, ValueError, TypeError):
        return None
    return get_db().execute(
        "SELECT * FROM Users WHERE id = ? AND role IN ('student','admin')", (user_id,)
    ).fetchone()


def login_required(*roles):
    def decorator(view):
        @wraps(view)
        def wrapper(*args, **kwargs):
            header = request.headers.get("Authorization", "")
            user = user_from_token(header[7:]) if header.startswith("Bearer ") else None
            if user is None:
                raise ApiError("Please sign in to continue.", 401)
            if roles and user["role"] not in roles:
                raise ApiError("You do not have permission to do that.", 403)
            g.user = user
            return view(*args, **kwargs)
        return wrapper
    return decorator


class LoginThrottle:
    """In-memory brute-force guard: 5 failures per (ip, email) in 5 minutes."""
    LIMIT, WINDOW = 5, 300

    def __init__(self):
        self.failures = defaultdict(list)

    def _recent(self, key):
        cutoff = time.monotonic() - self.WINDOW
        self.failures[key] = [t for t in self.failures[key] if t > cutoff]
        return self.failures[key]

    def check(self, key):
        if len(self._recent(key)) >= self.LIMIT:
            raise ApiError("Too many failed attempts. Try again in a few minutes.", 429)

    def fail(self, key):
        self.failures[key].append(time.monotonic())

    def reset(self, key):
        self.failures.pop(key, None)
