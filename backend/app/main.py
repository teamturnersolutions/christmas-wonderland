import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI

from . import api_admin, api_public, seasons, world
from .db import SessionLocal
from .realtime import broadcaster
from .settings import settings

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")


@asynccontextmanager
async def lifespan(_: FastAPI):
    broadcaster.bind(asyncio.get_running_loop())
    settings.media_dir.mkdir(parents=True, exist_ok=True)
    with SessionLocal() as db:
        seasons.ensure_active(db)
        world.ensure_seeded(db)
    task = asyncio.create_task(world.expiry_loop())
    yield
    task.cancel()


app = FastAPI(title="Christmas Wonderland API", lifespan=lifespan, docs_url="/api/docs", openapi_url="/api/openapi.json", redoc_url=None)
app.include_router(api_public.router, prefix="/api/v1")
app.include_router(api_admin.router, prefix="/api/v1")
