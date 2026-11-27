"""Photo validation and storage. Images are decoded, re-encoded (strips EXIF/GPS), and saved with random names."""
import hashlib
import io
import uuid
from dataclasses import dataclass
from pathlib import Path

from fastapi import HTTPException
from PIL import Image, ImageOps, UnidentifiedImageError

from .settings import settings

Image.MAX_IMAGE_PIXELS = 60_000_000
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}
MAX_EDGE = 2560
THUMB_EDGE = 480


@dataclass
class StoredImage:
    media_path: str
    thumb_path: str
    width: int
    height: int
    sha256: str


def store_image(data: bytes, year: int) -> StoredImage:
    if len(data) > settings.max_upload_mb * 1024 * 1024:
        raise HTTPException(413, "Photo is too large.")
    if not data:
        raise HTTPException(400, "No photo received.")
    try:
        probe = Image.open(io.BytesIO(data))
        fmt = probe.format
        probe.verify()
        img = Image.open(io.BytesIO(data))
        img.load()
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
        raise HTTPException(415, "That file isn't a supported photo.")
    if fmt not in ALLOWED_FORMATS:
        raise HTTPException(415, "Please use a JPEG, PNG or WebP photo.")

    img = ImageOps.exif_transpose(img).convert("RGB")
    img.thumbnail((MAX_EDGE, MAX_EDGE))
    thumb = img.copy()
    thumb.thumbnail((THUMB_EDGE, THUMB_EDGE))

    rel_dir = Path(str(year))
    abs_dir = settings.media_dir / rel_dir
    abs_dir.mkdir(parents=True, exist_ok=True)
    name = uuid.uuid4().hex
    full_rel, thumb_rel = rel_dir / f"{name}.jpg", rel_dir / f"{name}_t.jpg"
    img.save(settings.media_dir / full_rel, "JPEG", quality=88, optimize=True)
    thumb.save(settings.media_dir / thumb_rel, "JPEG", quality=80, optimize=True)
    return StoredImage(full_rel.as_posix(), thumb_rel.as_posix(), img.width, img.height, hashlib.sha256(data).hexdigest())


def delete_image(*rel_paths: str) -> None:
    for rel in rel_paths:
        (settings.media_dir / rel).unlink(missing_ok=True)


def resolve(rel: str) -> Path:
    path = (settings.media_dir / rel).resolve()
    if settings.media_dir.resolve() not in path.parents:
        raise HTTPException(404)
    return path
