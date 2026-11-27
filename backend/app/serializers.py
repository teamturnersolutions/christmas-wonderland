"""Public-safe output shapes. Never include ElfisConfiguration.hiding_location here."""
from .db import as_utc
from .models import ElfisDiscovery, ElfisHint, ScrapbookEntry


def entry_out(e: ScrapbookEntry) -> dict:
    return {
        "id": e.id,
        "kind": e.kind,
        "caption": e.caption,
        "contributor_name": e.contributor_name,
        "taken_at": as_utc(e.taken_at).isoformat(),
        "width": e.width,
        "height": e.height,
        "status": e.status,
        "image_url": f"/api/v1/media/{e.id}/full",
        "thumb_url": f"/api/v1/media/{e.id}/thumb",
    }


def discovery_out(d: ElfisDiscovery, e: ScrapbookEntry | None) -> dict:
    return {
        "id": d.id,
        "discovery_date": d.discovery_date.isoformat(),
        "captured_at": as_utc(d.captured_at).isoformat(),
        "discoverer_name": d.discoverer_name,
        "caption": d.caption,
        "status": d.status,
        "entry": entry_out(e) if e else None,
    }


def hint_public(h: ElfisHint) -> dict:
    return {"id": h.id, "order": h.order, "type": h.type, "text": h.text}


def hint_admin(h: ElfisHint) -> dict:
    rel = as_utc(h.release_at)
    return {**hint_public(h), "day": h.day.isoformat(), "difficulty": h.difficulty, "release_at": rel.isoformat() if rel else None}
