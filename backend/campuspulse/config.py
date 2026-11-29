import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


def _path(value: str) -> str:
    path = Path(value)
    return str(path if path.is_absolute() else BASE_DIR / path)


def load_config() -> dict:
    return {
        "SECRET_KEY": os.getenv("SECRET_KEY", ""),
        "HOST": os.getenv("HOST", "127.0.0.1"),
        "PORT": int(os.getenv("PORT", "5000")),
        "CORS_ORIGINS": [
            o.strip()
            for o in os.getenv(
                "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
            ).split(",")
            if o.strip()
        ],
        "DATABASE_PATH": _path(os.getenv("DATABASE_PATH", "instance/campuspulse.db")),
        "UPLOAD_FOLDER": _path(os.getenv("UPLOAD_FOLDER", "instance/uploads")),
        "TOKEN_HOURS": int(os.getenv("TOKEN_HOURS", "8")),
        # Whole-request cap: 3 images x 5 MB plus form fields.
        "MAX_CONTENT_LENGTH": 16 * 1024 * 1024,
    }
