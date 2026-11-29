"""Runtime settings, read from CW_* environment variables."""
import logging
import secrets
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

log = logging.getLogger("cw")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="CW_")

    data_dir: Path = Path("/data")
    admin_pin: str = ""
    secret_key: str = ""
    household_tz: str = "America/New_York"
    initial_season: int = 2026
    max_upload_mb: int = 15
    session_hours: int = 12
    cookie_secure: bool = True

    @property
    def db_url(self) -> str:
        return f"sqlite:///{self.data_dir / 'wonderland.db'}"

    @property
    def media_dir(self) -> Path:
        return self.data_dir / "media"


settings = Settings()


def _persisted(filename: str, make) -> str:
    """Read a generated value from the data volume, creating it on first run (survives container rebuilds)."""
    path = settings.data_dir / filename
    try:
        if path.exists():
            return path.read_text(encoding="utf-8").strip()
        settings.data_dir.mkdir(parents=True, exist_ok=True)
        value = make()
        path.write_text(value, encoding="utf-8")
        path.chmod(0o600)
        return value
    except OSError:
        log.warning("Could not persist %s; using a temporary value.", filename)
        return make()


# Zero-config first run: generate secrets if .env doesn't provide them.
if not settings.secret_key:
    settings.secret_key = _persisted("secret_key.txt", lambda: secrets.token_urlsafe(48))
if not settings.admin_pin:
    settings.admin_pin = _persisted("admin_pin.txt", lambda: f"{secrets.randbelow(10**6):06d}")
    log.warning("CW_ADMIN_PIN not set; using the generated Studio PIN. Show it with: "
                "docker compose exec api cat /data/admin_pin.txt")
