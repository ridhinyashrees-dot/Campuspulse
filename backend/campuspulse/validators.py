import re

from flask import request

from .errors import ApiError

EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")
STUDENT_ID_RE = re.compile(r"^[A-Za-z0-9/-]{4,20}$")
CONTROL_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def json_body() -> dict:
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        raise ApiError("Request body must be a JSON object.")
    return data


class Validator:
    """Collects one error message per field, then raises them together."""

    def __init__(self, data):
        self.data = data
        self.errors: dict[str, str] = {}

    def _raw(self, field):
        value = self.data.get(field, "")
        if value is None:
            return ""
        if not isinstance(value, str):
            self.errors[field] = "Must be text."
            return ""
        return value

    def text(self, field, label, min_len=0, max_len=255):
        value = CONTROL_RE.sub("", self._raw(field).replace("\r\n", "\n")).strip()
        if field not in self.errors:
            if min_len and not value:
                self.errors[field] = f"{label} is required."
            elif len(value) < min_len:
                self.errors[field] = f"{label} must be at least {min_len} characters."
            elif len(value) > max_len:
                self.errors[field] = f"{label} must be at most {max_len} characters."
        return value

    def choice(self, field, label, options):
        value = self._raw(field).strip()
        if field not in self.errors and value not in options:
            self.errors[field] = f"Select a valid {label.lower()}."
        return value

    def email(self, field="email"):
        value = self.text(field, "Email", 5, 120).lower()
        if field not in self.errors and not EMAIL_RE.match(value):
            self.errors[field] = "Enter a valid email address."
        return value

    def new_password(self, field="password"):
        value = self._raw(field)
        if field not in self.errors:
            if not 8 <= len(value) <= 128:
                self.errors[field] = "Password must be 8-128 characters."
            elif not (re.search(r"[A-Za-z]", value) and re.search(r"\d", value)):
                self.errors[field] = "Password needs at least one letter and one number."
        return value

    def check(self):
        if self.errors:
            raise ApiError("Please fix the highlighted fields.", 422, self.errors)
