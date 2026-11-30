"""Image uploads: trust nothing from the client, decode and re-encode every file."""
import io
import uuid
import warnings
from pathlib import Path

from flask import current_app
from PIL import Image, ImageOps
from werkzeug.utils import secure_filename

from .errors import ApiError

MAX_FILES = 3
MAX_BYTES = 5 * 1024 * 1024
MAX_PIXELS = 40_000_000
MAX_SIDE = 1600
FORMATS = {"JPEG": ("jpg", "image/jpeg"), "PNG": ("png", "image/png"),
           "WEBP": ("webp", "image/webp")}


def _fail(message):
    raise ApiError(message, 422, {"images": message})


def _process(storage):
    raw = storage.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES:
        _fail("Each image must be 5 MB or smaller.")
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            image = Image.open(io.BytesIO(raw))
            fmt = image.format
            if fmt not in FORMATS:
                _fail("Only JPG, PNG and WEBP images are allowed.")
            if image.width * image.height > MAX_PIXELS:
                _fail("Image dimensions are too large.")
            image = ImageOps.exif_transpose(image)
            image.thumbnail((MAX_SIDE, MAX_SIDE))
            if fmt == "JPEG":
                image = image.convert("RGB")
            elif image.mode not in ("RGB", "RGBA"):
                image = image.convert("RGBA")
            out = io.BytesIO()
            # Saving a freshly decoded image drops EXIF (including GPS) data.
            clean = Image.new(image.mode, image.size)
            clean.paste(image)
            clean.save(out, format=fmt)
    except ApiError:
        raise
    except Exception:
        _fail("One of the files is not a valid image.")
    extension, mime = FORMATS[fmt]
    original = secure_filename(storage.filename or "")[:100] or f"image.{extension}"
    return {"filename": f"{uuid.uuid4().hex}.{extension}", "original_name": original,
            "mime_type": mime, "data": out.getvalue()}


def process_images(files):
    """Validate all files in memory before anything touches the disk."""
    files = [f for f in files if f and f.filename]
    if len(files) > MAX_FILES:
        _fail(f"You can upload up to {MAX_FILES} images.")
    return [_process(f) for f in files]


def save_image(item) -> Path:
    folder = Path(current_app.config["UPLOAD_FOLDER"])
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / item["filename"]
    path.write_bytes(item["data"])
    return path
