# AGENTS.md

This file provides guidance to Codex (Codex.ai/code) when working with code in this repository.

## Project Overview

AI Creative Platform (AI 创作平台) — an online AI image/video generation platform with credit-based billing, user-facing and admin frontends, workflow orchestration, and multi-model AI provider support.

## Development Commands

### Backend (from `backend/` directory)
```bash
pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### Frontend (from `frontend/` directory)
```bash
npm install
npm run dev            # User frontend, port 3000
npm run dev:admin      # Admin frontend, port 3001
npm run dev:all        # Both simultaneously
npm run build          # Build user frontend
npm run build:admin    # Build admin frontend
npm run build:all      # Build both
```

### Docker (Production)
```bash
docker compose up -d --build    # Build and start all services
docker compose logs -f          # Follow logs
docker compose down             # Stop all services
```
- User frontend: port `4000` → nginx port 80
- Admin frontend: port `4001` → nginx port 81
- Backend: internal only (port 8000), accessed via nginx reverse proxy
- Env config: `backend/env.production` (loaded via `env_file` in docker-compose.yml, NOT `.env.production` to avoid hidden file issues on NAS)
- Data persisted in Docker named volumes: `ai-creative-data`, `ai-creative-uploads`, `ai-creative-results`

### Access Points (dev)
- User frontend: http://localhost:3000
- Admin frontend: http://localhost:3001
- Backend API: http://127.0.0.1:8000
- Swagger docs: http://127.0.0.1:8000/docs (dev only)

## Architecture

### Dual Frontend, Single Backend
- **User frontend** (`frontend/src/main.tsx` → `index.html`): port 3000, vite.config.ts
- **Admin frontend** (`frontend/src/admin/main.tsx` → `admin-index.html`): port 3001, vite.admin.config.ts
- Both share `src/api/`, `src/store/`, `src/types/`, `src/utils/`
- Both `.js` and `.ts` Vite config files exist — Vite loads `.js` first, so keep both in sync (proxy to port 8000)

### Backend Stack
- **FastAPI** with async SQLAlchemy (aiosqlite for SQLite)
- No Redis/Celery — async tasks via `asyncio.create_task()`
- All AI model calls go through NewAPI gateway (configurable via admin UI or `settings.AI_API_BASE_URL`)
- SQLite WAL mode for concurrent reads
- API Key encryption: AES-GCM via `MASTER_KEY`

### Key Backend Patterns
- `get_db()` dependency auto-commits on success, rolls back on exception
- Background tasks use independent `async_session()` — never the request-scoped session
- Background tasks are tracked in `_background_tasks` set with `done_callback` auto-cleanup to prevent silent GC cancellation
- All write operations must `await db.commit()` explicitly
- Credit deduction uses atomic SQL: `UPDATE users SET credits = credits - amount WHERE id = ? AND credits >= amount` — never read-then-deduct
- Credit cost calculation in `CreditService.calculate_cost` uses `max(base_cost, each_selected_option_cost)` — option `cost` is the **total** price for that parameter selection, NOT an incremental surcharge
- JWT tokens carry `jti` (UUID) for revocation tracking (in-memory dict with periodic TTL cleanup)
- When deleting a pending/processing generation, mark as `cancelled` first to prevent double refund from background task
- Admin endpoints that accept body should use Pydantic schemas (e.g., `WorkflowStatusUpdate`, `GrantWorkflowRequest`), not raw `dict` — access fields via attributes (`request.status`), not `.get()`
- Pydantic schemas should enforce constraints at schema level (use `Literal` for enums, `Field(pattern=...)` for UUIDs) instead of manual checks in route handlers
- `_background_tasks` set is defined only in `generate.py`; `main.py` lifespan imports it from there for shutdown cleanup
- Rate limiter reads `X-Forwarded-For` header for correct client IP behind reverse proxies
- Seed data in `lifespan()` auto-updates existing model configs on restart (description, base_cost, config, sort_order)
- Model config `supported_modes` controls frontend upload UI: `img2video` → reference image upload, `video2video` → reference video upload; `max_images` / `max_videos` set upload limits
- Video models accept `images`, `videos`, `audios` arrays; backend `resolve_upload_urls()` converts local paths to full URLs, providers convert to base64 data URI for API calls
- Upload limits: images 30MB (`/upload/image`), videos 100MB (`/upload/video`); no audio upload endpoint — audio uses URL input only

### AI Provider Factory (`backend/app/services/ai_provider/factory.py`)
All image/video providers unified through NewAPI gateway:
- `*_image` providers → `NewAPIImageProvider` (all use `POST {base_url}/v1/images/generations`)
- `*_video` providers → `NewAPIVideoProvider` (submit + query via same endpoint, query uses `{model}-query` suffix)
- `*_chat` providers → `ChatProvider`

### NewAPI Configuration (Admin UI)
- **API Base URL**: stored in `SystemConfig` table key `ai_api_base_url`, fallback to `settings.AI_API_BASE_URL` env var
- **Global API Key**: stored in `SystemConfig` table key `ai_api_key`, AES-GCM encrypted (format: `encrypted:iv`), displayed as masked value
- **Priority**: Global API Key > per-model API Key; DB config > env var
- **Admin UI**: System Settings page → "NewAPI 服务配置" card
- **Whitelist**: `ALLOWED_CONFIG_KEYS = {"comfyui_url", "ai_api_base_url", "ai_api_key"}` in admin.py
- **Sensitive keys**: `SENSITIVE_CONFIG_KEYS = {"ai_api_key"}` — GET returns masked, PUT encrypts before storage

### Model Credit Configuration (Admin UI)
- **Admin UI**: Models page → "积分" button per model → edit modal
- **Base cost**: `AIModel.base_cost` (起步价)
- **Per-option cost**: `AIModel.config.supported_params.{param}.options[].cost`
- **Formula**: `final_cost = max(base_cost, max(selected_option_costs))`
- **Backend API**: `PUT /admin/models/{id}` with `{ base_cost, config }` body
- **`ModelListItem` schema** includes `config` field for admin list endpoint

### Upload File Serving
- Image/video file serving endpoints (`/api/v1/upload/files/images/{filename}`, `/api/v1/upload/files/videos/{filename}`) do NOT require authentication — `<img>` tags cannot send Authorization headers
- Filename validation: must match `^[a-f0-9]{32}$` (UUID hex format only) — prevents path traversal
- Upload endpoints still require authentication
- Files served with `Cache-Control: public, max-age=86400` and `X-Content-Type-Options: nosniff`

### Database Backup & Restore
- Export: ZIP archive containing SQLite `conn.backup()` dump + all uploaded files from `uploads/images/` and `uploads/videos/`
- Import: supports both `.zip` (new format, restores DB + files) and `.db` (legacy, DB only); validates required tables before overwrite
- Admin UI: System Settings page → "数据库备份与恢复" card

### Frontend State Management
- **Zustand** stores: `authStore.ts` (JWT + user), `generateStore.ts` (task polling), `workflowStore.ts`
- **Axios** client (`src/api/client.ts`): baseURL `/api/v1`, auto-refresh on 401 via refresh token
- API functions should NOT add `/api/v1` prefix — it's in the baseURL

### Workflow System
- Node graph editor using `@xyflow/react`
- Workflow execution: `workflow_runner.py` orchestrates nodes
- ComfyUI integration via WebSocket (`comfyui_client.py`)
- SSE ticket mechanism for real-time run status (one-time use, 5-min TTL)

## Critical Constraints

- **Use `127.0.0.1`**, not `localhost` — Windows IPv6 resolution causes connection failures
- **bcrypt <= 4.0.1** — 5.x is incompatible with passlib 1.7.4
- **antd <= 5.24.8** — 5.29.3 breaks Vite 6 pre-bundling
- **Vite optimizeDeps** must include `['antd', '@ant-design/icons', '@rc-component/trigger']`
- **Video API path**: `/v2/videos/generations` (not `/v1/`)
- **httpx multipart**: text fields must be UTF-8 encoded into `files`, not `data={}`
- **User homepage** is `/` (LoginPage), not `/login`
- **Admin login** uses separate `/auth/admin-login` endpoint; `/auth/login` rejects admin role
- **Registration** requires invite code; new users get 100 credits
- **Token expiry**: dev mode uses 1440min access / 30-day refresh (overrides from config)
- **Frontend polling**: `updateTaskInList` must merge (not replace) to avoid losing fields like `prompt`
- **File cleanup**: deleting generation records or exceeding 100 must also delete local files
- **Admin/frontend detection**: uses `window.__ADMIN_APP__` flag set in `admin-index.html`, not pathname checking
- **Image generation quantity**: fixed to 1 image per request (no "n" parameter exposed to users)
- **threading.Lock in async**: do NOT use `threading.Lock` in hot-path async code (e.g., `decode_token`). Only use locks for write operations; reads on `dict` are safe under CPython GIL
- **Pydantic model attribute access**: always use dot notation (`request.status`), never `.get()` — Pydantic v2 models don't have `.get()` and will raise `AttributeError`
- **No BOM in Python files**: never write Python files with UTF-8 BOM (U+FEFF / bytes `EF BB BF`) — causes `SyntaxError: invalid non-printable character U+FEFF` in Python. Always save as UTF-8 without BOM.
- **Image URL handling in frontend**: params may contain full URLs like `http://127.0.0.1:8000/api/v1/upload/files/...` — use `toRelativeUrl()` to convert to `/api/v1/upload/files/...` for Vite proxy compatibility. Use `shouldRenderAsImage(key, val)` to determine if a param value should render as `<Image>` instead of text.

## Configuration

Backend settings via `backend/.env` (dev) or `backend/env.production` (Docker), loaded by Pydantic Settings. Key variables:
- `DATABASE_URL` — SQLite default, supports PostgreSQL
- `JWT_SECRET_KEY`, `MASTER_KEY` — must be set in production
- `AI_API_BASE_URL` — AI API gateway endpoint (can be overridden via admin UI SystemConfig)
- `ADMIN_USERNAME/EMAIL/PASSWORD` — admin seed credentials (configured via environment variables)
- `COMFYUI_URL` — ComfyUI server for workflows
- `CORS_ORIGINS` — set to `*` in Docker for NAS deployment
- Dev mode auto-fills missing secrets with warning logs

## Database

- SQLAlchemy ORM models in `backend/app/models/__init__.py`
- Pydantic schemas in `backend/app/schemas/`
- Auto-migration: `init_db()` creates tables + handles schema additions (e.g., `generations.metadata`)
- Seed data in `lifespan()`: admin user + AI model configs
- Primary keys: UUID strings (36 chars)
- `SystemConfig` table stores runtime-configurable settings (key-value pairs), used by admin UI for NewAPI URL/Key, ComfyUI URL, etc.
