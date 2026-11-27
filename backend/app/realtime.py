"""Minimal server-sent-events broadcaster (server -> all connected clients)."""
import asyncio
import json


class Broadcaster:
    def __init__(self) -> None:
        self._queues: set[asyncio.Queue] = set()
        self._loop: asyncio.AbstractEventLoop | None = None

    def bind(self, loop: asyncio.AbstractEventLoop) -> None:
        self._loop = loop

    def publish(self, event: str, data: dict) -> None:
        """Thread-safe: may be called from sync route handlers."""
        if not self._loop:
            return
        msg = f"event: {event}\ndata: {json.dumps(data, default=str)}\n\n"
        self._loop.call_soon_threadsafe(self._fanout, msg)

    def _fanout(self, msg: str) -> None:
        for q in list(self._queues):
            try:
                q.put_nowait(msg)
            except asyncio.QueueFull:
                pass

    async def stream(self):
        q: asyncio.Queue = asyncio.Queue(maxsize=20)
        self._queues.add(q)
        try:
            yield "retry: 3000\n\n"
            while True:
                try:
                    yield await asyncio.wait_for(q.get(), timeout=20)
                except asyncio.TimeoutError:
                    yield ": ping\n\n"
        finally:
            self._queues.discard(q)


broadcaster = Broadcaster()
