"""Create backend/.env from .env.example with a freshly generated SECRET_KEY."""
import secrets
from pathlib import Path

here = Path(__file__).resolve().parent
target = here / ".env"

if target.exists():
    print(".env already exists - left unchanged.")
else:
    text = (here / ".env.example").read_text(encoding="utf-8")
    text = text.replace("SECRET_KEY=\n", f"SECRET_KEY={secrets.token_hex(32)}\n", 1)
    target.write_text(text, encoding="utf-8")
    print("Created .env with a new random SECRET_KEY.")
