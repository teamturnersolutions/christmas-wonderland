"""SQLAlchemy models. Large binaries (photos) live on disk; only metadata here."""
import uuid
from datetime import date, datetime

from sqlalchemy import JSON, Boolean, Date, DateTime, ForeignKey, Index, Integer, String, Text, text
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base, utcnow


def uid() -> str:
    return str(uuid.uuid4())


class Entity:
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uid)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class ChristmasSeason(Entity, Base):
    __tablename__ = "christmas_season"
    year: Mapped[int] = mapped_column(Integer, unique=True)
    timezone: Mapped[str] = mapped_column(String(64))
    christmas_date: Mapped[date] = mapped_column(Date)
    elfis_arrival_date: Mapped[date] = mapped_column(Date)
    is_active: Mapped[bool] = mapped_column(Boolean, default=False)


class FamilyMember(Entity, Base):
    __tablename__ = "family_member"
    name: Mapped[str] = mapped_column(String(80))
    color: Mapped[str] = mapped_column(String(16), default="#b3122e")


class ElfisConfiguration(Entity, Base):
    __tablename__ = "elfis_configuration"
    season_id: Mapped[str] = mapped_column(ForeignKey("christmas_season.id"), unique=True)
    hiding_status: Mapped[str] = mapped_column(String(16), default="hidden")  # hidden | found | resting
    hiding_location: Mapped[str] = mapped_column(Text, default="")  # ADMIN ONLY
    difficulty: Mapped[str] = mapped_column(String(16), default="medium")
    celebration_style: Mapped[str] = mapped_column(String(32), default="confetti")


class ElfisHint(Entity, Base):
    __tablename__ = "elfis_hint"
    config_id: Mapped[str] = mapped_column(ForeignKey("elfis_configuration.id"))
    day: Mapped[date] = mapped_column(Date, index=True)
    order: Mapped[int] = mapped_column(Integer, default=1)
    type: Mapped[str] = mapped_column(String(16), default="riddle")
    difficulty: Mapped[str] = mapped_column(String(16), default="medium")
    text: Mapped[str] = mapped_column(Text)
    release_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class ScrapbookEntry(Entity, Base):
    __tablename__ = "scrapbook_entry"
    season_id: Mapped[str] = mapped_column(ForeignKey("christmas_season.id"), index=True)
    kind: Mapped[str] = mapped_column(String(16), default="family")  # elfis | family
    media_path: Mapped[str] = mapped_column(String(255))
    thumb_path: Mapped[str] = mapped_column(String(255))
    mime: Mapped[str] = mapped_column(String(32), default="image/jpeg")
    width: Mapped[int] = mapped_column(Integer, default=0)
    height: Mapped[int] = mapped_column(Integer, default=0)
    sha256: Mapped[str] = mapped_column(String(64), index=True)
    caption: Mapped[str] = mapped_column(Text, default="")
    contributor_name: Mapped[str] = mapped_column(String(80), default="")
    taken_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    status: Mapped[str] = mapped_column(String(16), default="active")


class ElfisDiscovery(Entity, Base):
    __tablename__ = "elfis_discovery"
    season_id: Mapped[str] = mapped_column(ForeignKey("christmas_season.id"), index=True)
    discovery_date: Mapped[date] = mapped_column(Date)
    captured_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    entry_id: Mapped[str] = mapped_column(ForeignKey("scrapbook_entry.id"))
    member_id: Mapped[str | None] = mapped_column(ForeignKey("family_member.id"), nullable=True)
    discoverer_name: Mapped[str] = mapped_column(String(80), default="")
    caption: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[str] = mapped_column(String(16), default="active")  # active | void
    idempotency_key: Mapped[str | None] = mapped_column(String(64), unique=True, nullable=True)

    __table_args__ = (
        Index(
            "uq_discovery_active_day", "season_id", "discovery_date",
            unique=True, sqlite_where=text("status = 'active'"),
        ),
    )


class MemoryOrnament(Entity, Base):
    __tablename__ = "memory_ornament"
    entry_id: Mapped[str] = mapped_column(ForeignKey("scrapbook_entry.id"), unique=True)
    season_id: Mapped[str] = mapped_column(ForeignKey("christmas_season.id"), index=True)
    tree_slot: Mapped[int] = mapped_column(Integer, default=0)
    style: Mapped[str] = mapped_column(String(32), default="bauble")


class WishList(Entity, Base):
    __tablename__ = "wish_list"
    season_id: Mapped[str | None] = mapped_column(ForeignKey("christmas_season.id"), nullable=True)
    member_id: Mapped[str | None] = mapped_column(ForeignKey("family_member.id"), nullable=True)
    title: Mapped[str] = mapped_column(String(120))
    is_shared: Mapped[bool] = mapped_column(Boolean, default=False)


class WishListItem(Entity, Base):
    __tablename__ = "wish_list_item"
    list_id: Mapped[str] = mapped_column(ForeignKey("wish_list.id"), index=True)
    title: Mapped[str] = mapped_column(String(200))
    description: Mapped[str] = mapped_column(Text, default="")
    image_path: Mapped[str | None] = mapped_column(String(255), nullable=True)
    fulfilled: Mapped[bool] = mapped_column(Boolean, default=False)


class FamilyTradition(Entity, Base):
    __tablename__ = "family_tradition"
    season_id: Mapped[str | None] = mapped_column(ForeignKey("christmas_season.id"), nullable=True)
    name: Mapped[str] = mapped_column(String(120))
    category: Mapped[str] = mapped_column(String(32), default="general")
    notes: Mapped[str] = mapped_column(Text, default="")
    happened_on: Mapped[date | None] = mapped_column(Date, nullable=True)


class WorldConfiguration(Entity, Base):
    __tablename__ = "world_configuration"
    mode: Mapped[str] = mapped_column(String(32), default="cozy")
    previous_mode: Mapped[str | None] = mapped_column(String(32), nullable=True)
    mode_expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    simulation: Mapped[dict] = mapped_column(JSON, default=dict)
    atmosphere: Mapped[dict] = mapped_column(JSON, default=dict)
    version: Mapped[int] = mapped_column(Integer, default=1)


class SimulationPreset(Entity, Base):
    __tablename__ = "simulation_preset"
    key: Mapped[str] = mapped_column(String(32), unique=True)
    category: Mapped[str] = mapped_column(String(16))  # mode | atmosphere
    name: Mapped[str] = mapped_column(String(80))
    params: Mapped[dict] = mapped_column(JSON, default=dict)
    kid_allowed: Mapped[bool] = mapped_column(Boolean, default=False)


class SeasonalEvent(Entity, Base):
    __tablename__ = "seasonal_event"
    key: Mapped[str] = mapped_column(String(32))
    season_id: Mapped[str | None] = mapped_column(ForeignKey("christmas_season.id"), nullable=True)
    name: Mapped[str] = mapped_column(String(80))
    starts_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    ends_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    status: Mapped[str] = mapped_column(String(16), default="scheduled")
    params: Mapped[dict] = mapped_column(JSON, default=dict)
    kid_allowed: Mapped[bool] = mapped_column(Boolean, default=False)
