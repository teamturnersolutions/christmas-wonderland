import io
import os
import tempfile
from datetime import timedelta

os.environ["CW_DATA_DIR"] = tempfile.mkdtemp()
os.environ["CW_ADMIN_PIN"] = "4321"
os.environ["CW_COOKIE_SECURE"] = "false"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from PIL import Image  # noqa: E402

from app import world  # noqa: E402
from app.db import Base, SessionLocal, engine, utcnow  # noqa: E402
from app.main import app  # noqa: E402
from app.models import WorldConfiguration  # noqa: E402

Base.metadata.create_all(engine)
SECRET = "Behind the cookie jar in the pantry"


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def jpeg() -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (64, 48), (200, 20, 40)).save(buf, "JPEG")
    return buf.getvalue()


def login(c):
    assert c.post("/api/v1/auth/login", json={"pin": "4321"}).status_code == 200


def test_season_dates(client):
    s = client.get("/api/v1/season/current").json()
    assert s["year"] == 2026
    assert s["christmas_at"] == "2026-12-25T00:00:00-05:00"
    assert s["elfis_arrival_at"] == "2026-12-01T00:00:00-05:00"


def test_admin_requires_pin(client):
    client.cookies.clear()
    assert client.get("/api/v1/admin/elfis/config").status_code == 401
    assert client.post("/api/v1/admin/world/mode", json={"mode": "panic"}).status_code == 401
    assert client.post("/api/v1/auth/login", json={"pin": "0000"}).status_code == 401


def test_hiding_location_never_public(client):
    login(client)
    r = client.put("/api/v1/admin/elfis/config", json={"hiding_location": SECRET, "hiding_status": "hidden", "difficulty": "easy"})
    assert r.status_code == 200
    today = client.get("/api/v1/season/current").json()["today"]
    client.post("/api/v1/admin/elfis/hints", json={"day": today, "order": 1, "type": "riddle", "text": "Where cookies sleep..."})
    client.cookies.clear()
    for path in ("/api/v1/elfis/today", "/api/v1/season/current", "/api/v1/memories", "/api/v1/world/config"):
        assert SECRET not in client.get(path).text
    assert client.get("/api/v1/elfis/today").json()["hints"][0]["text"] == "Where cookies sleep..."


def test_discovery_flow_and_duplicates(client):
    client.cookies.clear()
    files = {"photo": ("e.jpg", jpeg(), "image/jpeg")}
    r = client.post("/api/v1/elfis/discoveries", files=files, data={"caption": "On the bookshelf!", "discoverer_name": "Sam"}, headers={"Idempotency-Key": "k1"})
    assert r.status_code == 201, r.text
    disc = r.json()
    # retry with same key -> same record, not a duplicate
    r2 = client.post("/api/v1/elfis/discoveries", files={"photo": ("e.jpg", jpeg(), "image/jpeg")}, headers={"Idempotency-Key": "k1"})
    assert r2.status_code == 200 and r2.json()["id"] == disc["id"]
    # a second, different submission today is rejected
    assert client.post("/api/v1/elfis/discoveries", files={"photo": ("e.jpg", jpeg(), "image/jpeg")}).status_code == 409
    # appears in scrapbook, media served
    entries = client.get("/api/v1/memories").json()["entries"]
    assert any(e["id"] == disc["entry"]["id"] and e["caption"] == "On the bookshelf!" for e in entries)
    assert client.get(disc["entry"]["thumb_url"]).headers["content-type"] == "image/jpeg"
    # admin voids -> replacement allowed
    login(client)
    assert client.patch(f"/api/v1/admin/elfis/discoveries/{disc['id']}", json={"status": "void"}).status_code == 200
    client.cookies.clear()
    assert client.post("/api/v1/elfis/discoveries", files={"photo": ("e.jpg", jpeg(), "image/jpeg")}).status_code == 201


def test_rejects_non_images(client):
    r = client.post("/api/v1/memories", files={"photo": ("x.jpg", b"not an image", "image/jpeg")})
    assert r.status_code == 415


def test_panic_mode_expires_and_restores(client):
    login(client)
    client.post("/api/v1/admin/world/mode", json={"mode": "busy"})
    r = client.post("/api/v1/admin/world/mode", json={"mode": "panic", "duration_minutes": 5}).json()
    assert r["mode"] == "panic" and r["previous_mode"] == "busy"
    with SessionLocal() as db:
        cfg = db.query(WorldConfiguration).one()
        cfg.mode_expires_at = utcnow() - timedelta(seconds=1)
        db.commit()
        assert world.expire_if_due(db)
    assert client.get("/api/v1/world/config").json()["mode"] == "busy"
