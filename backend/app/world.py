"""World Configuration Manager: validated, persisted config consumed by the 3D world."""
import asyncio
import logging
from datetime import timedelta

from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from .db import SessionLocal, as_utc, utcnow
from .models import SimulationPreset, WorldConfiguration
from .realtime import broadcaster

log = logging.getLogger("cw.world")


class SimulationParams(BaseModel):
    movement_speed: float = Field(1.0, ge=0.25, le=4.0)
    population_density: float = Field(0.6, ge=0.1, le=1.0)
    activity_frequency: float = Field(0.5, ge=0.0, le=1.0)
    mischief_level: float = Field(0.2, ge=0.0, le=1.0)
    idle_frequency: float = Field(0.4, ge=0.0, le=1.0)
    delivery_frequency: float = Field(0.4, ge=0.0, le=1.0)
    environmental_activity: float = Field(0.5, ge=0.0, le=1.0)


class AtmosphereParams(BaseModel):
    snowfall_intensity: float = Field(0.5, ge=0.0, le=1.0)
    snow_particle_size: float = Field(1.0, ge=0.3, le=3.0)
    wind_intensity: float = Field(0.2, ge=0.0, le=1.0)
    fog_density: float = Field(0.3, ge=0.0, le=1.0)
    lighting_intensity: float = Field(1.0, ge=0.2, le=2.0)
    time_of_day: float = Field(19.0, ge=0.0, le=24.0)
    northern_lights: bool = False
    christmas_lights: float = Field(1.0, ge=0.0, le=2.0)
    ambient_audio: bool = False
    background_music: bool = False


MODE_PRESETS: dict[str, tuple[str, bool, dict]] = {
    "cozy": ("Cozy Christmas", True, dict(movement_speed=0.8, activity_frequency=0.35, delivery_frequency=0.25, idle_frequency=0.6, mischief_level=0.15, environmental_activity=0.4)),
    "busy": ("Busy Season", True, dict(movement_speed=1.4, activity_frequency=0.75, delivery_frequency=0.7, idle_frequency=0.25, mischief_level=0.25, population_density=0.85, environmental_activity=0.7)),
    "panic": ("Panic Mode", True, dict(movement_speed=3.0, activity_frequency=1.0, delivery_frequency=1.0, idle_frequency=0.05, mischief_level=0.6, population_density=1.0, environmental_activity=1.0)),
    "silent": ("Silent Night", True, dict(movement_speed=0.5, activity_frequency=0.15, delivery_frequency=0.1, idle_frequency=0.8, mischief_level=0.05, population_density=0.35, environmental_activity=0.2)),
}

ATMOSPHERE_PRESETS: dict[str, tuple[str, bool, dict]] = {
    "blizzard": ("Blizzard", True, dict(snowfall_intensity=1.0, snow_particle_size=1.4, wind_intensity=0.9, fog_density=0.8, lighting_intensity=0.7, northern_lights=False)),
    "golden_hour": ("Golden Hour", True, dict(snowfall_intensity=0.15, wind_intensity=0.1, fog_density=0.2, lighting_intensity=1.3, time_of_day=16.5, northern_lights=False)),
    "northern_lights": ("Northern Lights", True, dict(snowfall_intensity=0.1, wind_intensity=0.05, fog_density=0.1, lighting_intensity=0.6, time_of_day=22.0, northern_lights=True)),
    "silent_night": ("Silent Night", True, dict(snowfall_intensity=0.3, wind_intensity=0.0, fog_density=0.35, lighting_intensity=0.5, time_of_day=23.5, christmas_lights=0.7)),
    "christmas_morning": ("Snowy Christmas Morning", True, dict(snowfall_intensity=0.4, wind_intensity=0.1, fog_density=0.25, lighting_intensity=1.2, time_of_day=8.0, northern_lights=False)),
}


def _cfg(db: Session) -> WorldConfiguration:
    cfg = db.scalar(select(WorldConfiguration))
    if not cfg:
        cfg = WorldConfiguration(
            mode="cozy",
            simulation=SimulationParams(**MODE_PRESETS["cozy"][2]).model_dump(),
            atmosphere=AtmosphereParams().model_dump(),
        )
        db.add(cfg)
        db.commit()
    return cfg


def ensure_seeded(db: Session) -> None:
    existing = set(db.scalars(select(SimulationPreset.key)))
    for cat, presets in (("mode", MODE_PRESETS), ("atmosphere", ATMOSPHERE_PRESETS)):
        for key, (name, kid, params) in presets.items():
            if key not in existing:
                db.add(SimulationPreset(key=key, category=cat, name=name, params=params, kid_allowed=kid))
    db.commit()
    _cfg(db)


def to_dict(cfg: WorldConfiguration) -> dict:
    exp = as_utc(cfg.mode_expires_at)
    return {
        "mode": cfg.mode,
        "previous_mode": cfg.previous_mode,
        "mode_expires_at": exp.isoformat() if exp else None,
        "simulation": SimulationParams(**(cfg.simulation or {})).model_dump(),
        "atmosphere": AtmosphereParams(**(cfg.atmosphere or {})).model_dump(),
        "version": cfg.version,
    }


def get(db: Session) -> dict:
    expire_if_due(db)
    return to_dict(_cfg(db))


def _commit_and_broadcast(db: Session, cfg: WorldConfiguration) -> dict:
    cfg.version += 1
    db.commit()
    data = to_dict(cfg)
    broadcaster.publish("world", data)
    return data


def set_mode(db: Session, mode: str, duration_minutes: int | None = None) -> dict:
    if mode not in MODE_PRESETS:
        raise ValueError("unknown mode")
    cfg = _cfg(db)
    if duration_minutes:
        if not cfg.mode_expires_at:  # don't overwrite the true previous mode when stacking
            cfg.previous_mode = cfg.mode
        cfg.mode_expires_at = utcnow() + timedelta(minutes=duration_minutes)
    else:
        cfg.previous_mode, cfg.mode_expires_at = None, None
    cfg.mode = mode
    cfg.simulation = SimulationParams(**{**(cfg.simulation or {}), **MODE_PRESETS[mode][2]}).model_dump()
    return _commit_and_broadcast(db, cfg)


def apply_atmosphere_preset(db: Session, key: str) -> dict:
    if key not in ATMOSPHERE_PRESETS:
        raise ValueError("unknown preset")
    cfg = _cfg(db)
    cfg.atmosphere = AtmosphereParams(**{**(cfg.atmosphere or {}), **ATMOSPHERE_PRESETS[key][2]}).model_dump()
    return _commit_and_broadcast(db, cfg)


def update(db: Session, simulation: SimulationParams | None, atmosphere: AtmosphereParams | None) -> dict:
    cfg = _cfg(db)
    if simulation:
        cfg.simulation = simulation.model_dump()
    if atmosphere:
        cfg.atmosphere = atmosphere.model_dump()
    return _commit_and_broadcast(db, cfg)


def expire_if_due(db: Session) -> bool:
    cfg = _cfg(db)
    exp = as_utc(cfg.mode_expires_at)
    if not exp or exp > utcnow():
        return False
    restore = cfg.previous_mode or "cozy"
    cfg.mode, cfg.previous_mode, cfg.mode_expires_at = restore, None, None
    cfg.simulation = SimulationParams(**{**(cfg.simulation or {}), **MODE_PRESETS[restore][2]}).model_dump()
    _commit_and_broadcast(db, cfg)
    log.info("Mode expired; restored %s", restore)
    return True


async def expiry_loop() -> None:
    while True:
        await asyncio.sleep(10)
        try:
            with SessionLocal() as db:
                expire_if_due(db)
        except Exception:  # keep the loop alive
            log.exception("expiry loop error")
