import time
from collections import defaultdict
from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware


class RateLimitMiddleware(BaseHTTPMiddleware):
    def __init__(self, app, default_limit: int = 60, default_window: int = 60):
        super().__init__(app)
        self.default_limit = default_limit
        self.default_window = default_window
        self._requests: dict[str, list[float]] = defaultdict(list)
        self._path_limits: dict[str, tuple[int, int]] = {
            "/api/v1/auth/login": (5, 60),
            "/api/v1/auth/admin-login": (5, 60),
            "/api/v1/auth/register": (3, 60),
            "/api/v1/auth/refresh-token": (10, 60),
        }
        self._last_cleanup = time.time()

    def _cleanup(self, key: str, window: int):
        now = time.time()
        cutoff = now - window
        self._requests[key] = [t for t in self._requests[key] if t > cutoff]

    def _global_cleanup(self):
        now = time.time()
        if now - self._last_cleanup < 60:
            return
        self._last_cleanup = now
        max_window = max(w for _, w in self._path_limits.values()) if self._path_limits else self.default_window
        cutoff = now - max_window - 10
        empty_keys = []
        for key, timestamps in self._requests.items():
            self._requests[key] = [t for t in timestamps if t > cutoff]
            if not self._requests[key]:
                empty_keys.append(key)
        for key in empty_keys:
            del self._requests[key]

    async def dispatch(self, request: Request, call_next):
        if request.method == "OPTIONS":
            return await call_next(request)

        path = request.url.path
        # 优先使用 X-Forwarded-For（反向代理场景），取第一个 IP
        forwarded = request.headers.get("x-forwarded-for", "")
        if forwarded:
            client_ip = forwarded.split(",")[0].strip()
        elif request.client:
            client_ip = request.client.host
        else:
            client_ip = "unknown"

        limit, window = self._path_limits.get(path, (self.default_limit, self.default_window))

        key = f"{client_ip}:{path}"
        self._cleanup(key, window)
        self._global_cleanup()

        if len(self._requests[key]) >= limit:
            return JSONResponse(
                status_code=429,
                content={"detail": "请求过于频繁，请稍后再试"},
            )

        self._requests[key].append(time.time())
        return await call_next(request)
