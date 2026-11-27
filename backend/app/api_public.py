"""Household (unauthenticated, LAN) API. Must never expose admin-only data."""
from datetime import datetime

from fastapi import APIRouter, Depends, File, Form, Header, HTTPException, UploadFile
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from . import media, seasons, world
from .db import as_utc, get_db, utcnow
from .models import ChristmasSeason, ElfisDiscovery, ElfisHint, MemoryOrnament, ScrapbookEntry
from .realtime import broadcaster
from .serializers import discovery_out, entry_out, hint_public
from .settings import settings

router = APIRouter()


@router.get("/health")
def health(db: Session = Depends(get_db)):
    db.execute(select(1))
    return {"status": "ok"}


@router.get("/season/current")
def current_season(db: Session = Depends(get_db)):
    return seasons.season_info(seasons.ensure_active(db))


@router.get("/seasons")
def list_seasons(db: Session = Depends(get_db)):
    counts = dict(db.execute(
        select(ScrapbookEntry.season_id, func.count()).where(ScrapbookEntry.status == "active").group_by(ScrapbookEntry.season_id)
    ).all())
    rows = db.scalars(select(ChristmasSeason).order_by(ChristmasSeason.year.desc()))
    return [{"year": s.year, "is_active": s.is_active, "entry_count": counts.get(s.id, 0)} for s in rows]


# ---------- Where's Elfis? ----------

def _active_discovery(db: Session, season_id: str, day) -> ElfisDiscovery | None:
    return db.scalar(select(ElfisDiscovery).where(
        ElfisDiscovery.season_id == season_id, ElfisDiscovery.discovery_date == day, ElfisDiscovery.status == "active"))


@router.get("/elfis/today")
def elfis_today(db: Session = Depends(get_db)):
    season = seasons.ensure_active(db)
    cfg = seasons.elfis_config(db, season)
    today, now = seasons.local_today(season), utcnow()
    hints = db.scalars(select(ElfisHint).where(ElfisHint.config_id == cfg.id, ElfisHint.day == today).order_by(ElfisHint.order)).all()
    released = [h for h in hints if not h.release_at or as_utc(h.release_at) <= now]
    upcoming = sorted(as_utc(h.release_at) for h in hints if h.release_at and as_utc(h.release_at) > now)
    disc = _active_discovery(db, season.id, today)
    found_count = db.scalar(select(func.count()).select_from(ElfisDiscovery).where(
        ElfisDiscovery.season_id == season.id, ElfisDiscovery.status == "active"))
    return {
        "date": today.isoformat(),
        "arrived": today >= season.elfis_arrival_date,
        "hints": [hint_public(h) for h in released],
        "hints_remaining": len(hints) - len(released),
        "next_hint_at": upcoming[0].isoformat() if upcoming else None,
        "discovery": discovery_out(disc, db.get(ScrapbookEntry, disc.entry_id)) if disc else None,
        "found_this_season": found_count,
    }


@router.post("/elfis/discoveries", status_code=201)
async def create_discovery(
    photo: UploadFile = File(...),
    caption: str = Form("", max_length=500),
    discoverer_name: str = Form("", max_length=80),
    idempotency_key: str | None = Header(None, max_length=64),
    db: Session = Depends(get_db),
):
    season = seasons.ensure_active(db)
    if idempotency_key:
        prior = db.scalar(select(ElfisDiscovery).where(ElfisDiscovery.idempotency_key == idempotency_key))
        if prior:
            return JSONResponse(discovery_out(prior, db.get(ScrapbookEntry, prior.entry_id)), status_code=200)
    today = seasons.local_today(season)
    existing = _active_discovery(db, season.id, today)
    if existing:
        raise HTTPException(409, {"message": "Elfis has already been found today!",
                                  "discovery": discovery_out(existing, db.get(ScrapbookEntry, existing.entry_id))})

    data = await photo.read(settings.max_upload_mb * 1024 * 1024 + 1)
    stored = media.store_image(data, season.year)
    now = utcnow()
    entry = ScrapbookEntry(
        season_id=season.id, kind="elfis", media_path=stored.media_path, thumb_path=stored.thumb_path,
        width=stored.width, height=stored.height, sha256=stored.sha256,
        caption=caption.strip(), contributor_name=discoverer_name.strip(), taken_at=now,
    )
    db.add(entry)
    db.flush()
    disc = ElfisDiscovery(
        season_id=season.id, discovery_date=today, captured_at=now, entry_id=entry.id,
        discoverer_name=discoverer_name.strip(), caption=caption.strip(), idempotency_key=idempotency_key,
    )
    slot = db.scalar(select(func.count()).select_from(MemoryOrnament).where(MemoryOrnament.season_id == season.id))
    db.add_all([disc, MemoryOrnament(entry_id=entry.id, season_id=season.id, tree_slot=slot)])
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        media.delete_image(stored.media_path, stored.thumb_path)
        raise HTTPException(409, {"message": "Elfis has already been found today!"})
    broadcaster.publish("elfis", {"found": True, "date": today.isoformat()})
    return discovery_out(disc, entry)


# ---------- Christmas Memories ----------

@router.get("/memories")
def list_memories(season: int | None = None, db: Session = Depends(get_db)):
    s = db.scalar(select(ChristmasSeason).where(ChristmasSeason.year == season)) if season else seasons.ensure_active(db)
    if not s:
        raise HTTPException(404, "No such season.")
    rows = db.scalars(select(ScrapbookEntry).where(
        ScrapbookEntry.season_id == s.id, ScrapbookEntry.status == "active").order_by(ScrapbookEntry.taken_at))
    return {"year": s.year, "entries": [entry_out(e) for e in rows]}


@router.post("/memories", status_code=201)
async def add_memory(
    photo: UploadFile = File(...),
    caption: str = Form("", max_length=500),
    contributor_name: str = Form("", max_length=80),
    db: Session = Depends(get_db),
):
    season = seasons.ensure_active(db)
    data = await photo.read(settings.max_upload_mb * 1024 * 1024 + 1)
    stored = media.store_image(data, season.year)
    entry = ScrapbookEntry(
        season_id=season.id, kind="family", media_path=stored.media_path, thumb_path=stored.thumb_path,
        width=stored.width, height=stored.height, sha256=stored.sha256,
        caption=caption.strip(), contributor_name=contributor_name.strip(), taken_at=utcnow(),
    )
    db.add(entry)
    db.flush()
    slot = db.scalar(select(func.count()).select_from(MemoryOrnament).where(MemoryOrnament.season_id == season.id))
    db.add(MemoryOrnament(entry_id=entry.id, season_id=season.id, tree_slot=slot))
    db.commit()
    return entry_out(entry)


@router.get("/media/{entry_id}/{variant}")
def get_media(entry_id: str, variant: str, db: Session = Depends(get_db)):
    entry = db.get(ScrapbookEntry, entry_id)
    if not entry or variant not in ("full", "thumb"):
        raise HTTPException(404)
    path = media.resolve(entry.media_path if variant == "full" else entry.thumb_path)
    if not path.exists():
        raise HTTPException(404)
    return FileResponse(path, media_type="image/jpeg", headers={"Cache-Control": "private, max-age=31536000, immutable"})


# ---------- World configuration ----------

@router.get("/world/config")
def world_config(db: Session = Depends(get_db)):
    return world.get(db)


@router.get("/stream")
async def stream():
    return StreamingResponse(broadcaster.stream(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})
