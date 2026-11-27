"""Admin API (Candy Cane Studio). Every route except login/status requires the admin session."""
from datetime import date, datetime

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from . import auth, seasons, world
from .db import get_db
from .models import ElfisDiscovery, ElfisHint, ScrapbookEntry
from .serializers import discovery_out, hint_admin

router = APIRouter()
admin = APIRouter(prefix="/admin", dependencies=[Depends(auth.require_admin)])

HINT_TYPES = "^(riddle|poem|funny|directional|age)$"
LEVELS = "^(easy|medium|hard)$"


class PinIn(BaseModel):
    pin: str = Field(min_length=4, max_length=12)


@router.post("/auth/login")
def login(body: PinIn, request: Request, response: Response):
    auth.login(request, response, body.pin)
    return {"admin": True}


@router.post("/auth/logout")
def logout(response: Response):
    auth.logout(response)
    return {"admin": False}


@router.get("/auth/status")
def status(request: Request):
    return {"admin": auth.is_admin(request)}


# ---------- Elfis control ----------

class ElfisConfigIn(BaseModel):
    hiding_location: str = Field("", max_length=1000)
    hiding_status: str = Field("hidden", pattern="^(hidden|found|resting)$")
    difficulty: str = Field("medium", pattern=LEVELS)
    celebration_style: str = Field("confetti", max_length=32)


@admin.get("/elfis/config")
def get_elfis_config(db: Session = Depends(get_db)):
    cfg = seasons.elfis_config(db, seasons.ensure_active(db))
    db.commit()
    return ElfisConfigIn.model_validate(cfg, from_attributes=True).model_dump()


@admin.put("/elfis/config")
def put_elfis_config(body: ElfisConfigIn, db: Session = Depends(get_db)):
    cfg = seasons.elfis_config(db, seasons.ensure_active(db))
    for k, v in body.model_dump().items():
        setattr(cfg, k, v)
    db.commit()
    return body.model_dump()


class HintIn(BaseModel):
    day: date
    order: int = Field(1, ge=1, le=20)
    type: str = Field("riddle", pattern=HINT_TYPES)
    difficulty: str = Field("medium", pattern=LEVELS)
    text: str = Field(min_length=1, max_length=1000)
    release_at: datetime | None = None


@admin.get("/elfis/hints")
def list_hints(db: Session = Depends(get_db)):
    cfg = seasons.elfis_config(db, seasons.ensure_active(db))
    rows = db.scalars(select(ElfisHint).where(ElfisHint.config_id == cfg.id).order_by(ElfisHint.day, ElfisHint.order))
    return [hint_admin(h) for h in rows]


@admin.post("/elfis/hints", status_code=201)
def create_hint(body: HintIn, db: Session = Depends(get_db)):
    cfg = seasons.elfis_config(db, seasons.ensure_active(db))
    h = ElfisHint(config_id=cfg.id, **body.model_dump())
    db.add(h)
    db.commit()
    return hint_admin(h)


@admin.put("/elfis/hints/{hint_id}")
def update_hint(hint_id: str, body: HintIn, db: Session = Depends(get_db)):
    h = db.get(ElfisHint, hint_id) or _404()
    for k, v in body.model_dump().items():
        setattr(h, k, v)
    db.commit()
    return hint_admin(h)


@admin.delete("/elfis/hints/{hint_id}", status_code=204)
def delete_hint(hint_id: str, db: Session = Depends(get_db)):
    db.delete(db.get(ElfisHint, hint_id) or _404())
    db.commit()


@admin.get("/elfis/discoveries")
def list_discoveries(db: Session = Depends(get_db)):
    season = seasons.ensure_active(db)
    rows = db.scalars(select(ElfisDiscovery).where(ElfisDiscovery.season_id == season.id).order_by(ElfisDiscovery.discovery_date.desc()))
    return [discovery_out(d, db.get(ScrapbookEntry, d.entry_id)) for d in rows]


class DiscoveryPatch(BaseModel):
    status: str | None = Field(None, pattern="^(active|void)$")
    caption: str | None = Field(None, max_length=500)
    discoverer_name: str | None = Field(None, max_length=80)


@admin.patch("/elfis/discoveries/{disc_id}")
def patch_discovery(disc_id: str, body: DiscoveryPatch, db: Session = Depends(get_db)):
    """Correct or void a discovery. Voiding frees the day for a replacement photo; the photo is kept."""
    d = db.get(ElfisDiscovery, disc_id) or _404()
    entry = db.get(ScrapbookEntry, d.entry_id)
    for k, v in body.model_dump(exclude_none=True).items():
        setattr(d, k, v)
        if entry and k == "status":
            entry.status = v
        elif entry and k == "caption":
            entry.caption = v
        elif entry and k == "discoverer_name":
            entry.contributor_name = v
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Another discovery is already active for that day.")
    return discovery_out(d, entry)


# ---------- Village / atmosphere ----------

class ModeIn(BaseModel):
    mode: str
    duration_minutes: int | None = Field(None, ge=1, le=24 * 60)


class WorldIn(BaseModel):
    simulation: world.SimulationParams | None = None
    atmosphere: world.AtmosphereParams | None = None


@admin.post("/world/mode")
def set_mode(body: ModeIn, db: Session = Depends(get_db)):
    try:
        return world.set_mode(db, body.mode, body.duration_minutes)
    except ValueError as e:
        raise HTTPException(422, str(e))


@admin.post("/world/atmosphere/{preset}")
def set_atmosphere(preset: str, db: Session = Depends(get_db)):
    try:
        return world.apply_atmosphere_preset(db, preset)
    except ValueError as e:
        raise HTTPException(422, str(e))


@admin.put("/world/config")
def put_world(body: WorldIn, db: Session = Depends(get_db)):
    return world.update(db, body.simulation, body.atmosphere)


def _404():
    raise HTTPException(404)


router.include_router(admin)
