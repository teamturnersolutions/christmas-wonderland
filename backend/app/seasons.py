"""Christmas season logic. Dates are evaluated in the household timezone."""
from datetime import date, datetime, time, timezone
from zoneinfo import ZoneInfo

from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import ChristmasSeason, ElfisConfiguration
from .settings import settings


def ensure_active(db: Session) -> ChristmasSeason:
    season = db.scalar(select(ChristmasSeason).where(ChristmasSeason.is_active.is_(True)))
    if season:
        return season
    year = settings.initial_season
    season = db.scalar(select(ChristmasSeason).where(ChristmasSeason.year == year)) or ChristmasSeason(
        year=year,
        timezone=settings.household_tz,
        christmas_date=date(year, 12, 25),
        elfis_arrival_date=date(year, 12, 1),
    )
    season.is_active = True
    db.add(season)
    db.flush()
    elfis_config(db, season)
    db.commit()
    return season


def elfis_config(db: Session, season: ChristmasSeason) -> ElfisConfiguration:
    cfg = db.scalar(select(ElfisConfiguration).where(ElfisConfiguration.season_id == season.id))
    if not cfg:
        cfg = ElfisConfiguration(season_id=season.id)
        db.add(cfg)
        db.flush()
    return cfg


def local_now(season: ChristmasSeason) -> datetime:
    return datetime.now(ZoneInfo(season.timezone))


def local_today(season: ChristmasSeason) -> date:
    return local_now(season).date()


def local_midnight(season: ChristmasSeason, d: date) -> datetime:
    return datetime.combine(d, time.min, tzinfo=ZoneInfo(season.timezone))


def season_info(season: ChristmasSeason) -> dict:
    return {
        "year": season.year,
        "timezone": season.timezone,
        "christmas_at": local_midnight(season, season.christmas_date).isoformat(),
        "elfis_arrival_at": local_midnight(season, season.elfis_arrival_date).isoformat(),
        "today": local_today(season).isoformat(),
        "server_now": datetime.now(timezone.utc).isoformat(),
    }
