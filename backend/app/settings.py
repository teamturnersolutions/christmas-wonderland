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

if not settings.secret_key:
    log.warning("CW_SECRET_KEY not set; using a random key (admin sessions reset on restart).")
    settings.secret_key = secrets.token_urlsafe(32)
