"""Shared-household admin auth: one PIN -> signed, HttpOnly session cookie."""
import hmac
import time
from collections import defaultdict

from fastapi import HTTPException, Request, Response
from itsdangerous import BadSignature, URLSafeTimedSerializer

from .settings import settings

COOKIE = "cw_admin"
_serializer = URLSafeTimedSerializer(settings.secret_key, salt="cw-admin-session")
_attempts: dict[str, list[float]] = defaultdict(list)
MAX_ATTEMPTS, WINDOW = 5, 300


def _client(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def login(request: Request, response: Response, pin: str) -> None:
    if not settings.admin_pin:
        raise HTTPException(503, "Admin PIN is not configured on the server.")
    key, now = _client(request), time.time()
    _attempts[key] = [t for t in _attempts[key] if now - t < WINDOW]
    if len(_attempts[key]) >= MAX_ATTEMPTS:
        raise HTTPException(429, "Too many attempts. Please wait a few minutes.")
    if not hmac.compare_digest(pin.encode(), settings.admin_pin.encode()):
        _attempts[key].append(now)
        raise HTTPException(401, "That PIN isn't right.")
    _attempts.pop(key, None)
    response.set_cookie(
        COOKIE, _serializer.dumps({"role": "admin"}),
        max_age=settings.session_hours * 3600, httponly=True,
        secure=settings.cookie_secure, samesite="strict", path="/api",
    )


def logout(response: Response) -> None:
    response.delete_cookie(COOKIE, path="/api")


def is_admin(request: Request) -> bool:
    token = request.cookies.get(COOKIE)
    if not token:
        return False
    try:
        return _serializer.loads(token, max_age=settings.session_hours * 3600).get("role") == "admin"
    except BadSignature:
        return False


def require_admin(request: Request) -> None:
    if not is_admin(request):
        raise HTTPException(401, "Admin PIN required.")
