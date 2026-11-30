"""Create the database and load demo data.

    python init_db.py            create tables; seed only if the database is empty
    python init_db.py --reset    DELETE the database and uploads, then reseed
    python init_db.py --no-seed  create empty tables only
"""
import argparse
from pathlib import Path

from campuspulse import create_app
from campuspulse.config import load_config
from campuspulse.db import get_db
from seed import seed_database


def main():
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--reset", action="store_true")
    parser.add_argument("--no-seed", action="store_true")
    args = parser.parse_args()

    if args.reset:
        config = load_config()
        for suffix in ("", "-wal", "-shm"):
            Path(config["DATABASE_PATH"] + suffix).unlink(missing_ok=True)
        # Only remove files this app creates, in case UPLOAD_FOLDER is misconfigured.
        folder = Path(config["UPLOAD_FOLDER"])
        if folder.is_dir():
            for path in folder.iterdir():
                if path.is_file() and path.suffix in {".jpg", ".png", ".webp"}:
                    path.unlink()

    app = create_app()
    with app.app_context():
        users = get_db().execute("SELECT COUNT(*) FROM Users").fetchone()[0]
        if args.no_seed:
            print("Database tables are ready (no demo data).")
        elif users:
            print("Database already has data - nothing changed. Use --reset to start over.")
        else:
            seed_database()
            print("Database created with demo data. See README.md for demo logins.")


if __name__ == "__main__":
    main()
