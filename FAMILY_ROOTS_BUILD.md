# Family Roots — Production Build Spec (for Claude Code)

> **You are building the production application for "Family Roots", a family-tree
> management web app for the Metro family.** A complete, working **UI/UX prototype**
> already exists in `Family Roots.dc.html` (a single self-contained HTML file). Treat
> that prototype as the **source of truth for layout, interactions, copy, colours,
> states, and business logic**. Your job is to turn it into a real, deployable
> full-stack app using the stack and structure below. Reproduce the look and feel
> faithfully (dark luxury theme, gold accents, Playfair Display + Inter).

---

## 0. Product summary

A family tree manager with **public read access** for everyone and **admin-only editing**
(single shared admin account for the demo). Seven routes:

| Route | Page | Public sees | Admin can also |
|---|---|---|---|
| `/` | Family Tree | Interactive node tree, member drawer, attendance overlay, birthday widget | Add/edit/delete members, upload member photos |
| `/functions` | Functions (events) | Event cards · Attendance / Billing / Media tabs | Create events, toggle attendance, configure splits, upload media |
| `/lucky-draw` | Lucky Draw | Slot-machine draw + history | (same — draw is open) |
| `/gallery` | Gallery | Albums → photos, lightbox; **anyone can upload into an album** | Create/delete albums |
| `/announcements` | Announcements | Pinnable news cards | Create/edit/pin/delete |
| `/members` | Members table | Members table + family settings (read-only) | Full CRUD, family settings, code regeneration |
| `/admin/login` | Admin login | Login form | — |

**Access model:** everyone views all pages without login. Admin logs in at
`/admin/login` (demo password `metro`) → receives a JWT in an **HTTP-only cookie** →
gets CRUD controls everywhere. Album creation is admin-only; **photo upload inside an
album is public**.

---

## 1. Tech stack (chosen for Cloudflare Pages + Render)

### Frontend → **Cloudflare Pages**
- **React 18 + TypeScript + Vite**
- **TailwindCSS** (design tokens below)
- **ReactFlow** (`@xyflow/react`) — the family tree canvas
- **TanStack Query** (server state / caching) + **Axios** (with `withCredentials: true`)
- **Zustand** (local UI state — drawer, modals, admin flag)
- **Framer Motion** (slot machine, drawer slide, transitions)
- **React Router v6** (the 7 routes)

Cloudflare Pages serves the static Vite `dist/` build. No SSR needed.

### Backend → **Render** (Docker web service)
- **Python 3.12 + FastAPI**
- **SQLAlchemy 2.0** + **Alembic** (migrations)
- **Pydantic v2** (schemas/validation)
- **Uvicorn** workers under **Gunicorn**
- **python-jose** (JWT) + **passlib[bcrypt]** (password hashing)
- **boto3** (S3-compatible media via Cloudflare R2)

### Database → free, persistent Postgres
- **PostgreSQL 16.**
- **Recommended: [Neon](https://neon.tech) free tier** — persistent, generous, never auto-deleted. Give the backend `DATABASE_URL`.
- **Alternative: Render PostgreSQL free tier** — works and lives in the same dashboard as the backend, **but a free Render Postgres instance is deleted ~30 days after creation** (their current free policy) and sleeps when idle. Fine for a short-lived demo; use Neon (or Supabase) if you want it to last.
- **Render can absolutely run the backend container + a managed Postgres together** — pick this if you prefer one dashboard and accept the free-tier expiry.

### Media storage → **Cloudflare R2** (S3-compatible, free tier, zero egress)
- Bucket for member photos, event media, gallery photos.
- Backend signs uploads / proxies; store object keys in the DB.
- Locally, use **MinIO** (in docker-compose) so dev matches prod (both S3 API).

> Enforce **5 MB max** on gallery uploads (the prototype already shows the error state).

---

## 2. Monorepo structure

```
family-roots/
├── README.md
├── docker-compose.yml            # local: db + api + minio (+ adminer)
├── render.yaml                   # Render blueprint: api web service + postgres
├── .env.example                  # shared example env
│
├── frontend/                     # → Cloudflare Pages
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.ts
│   ├── postcss.config.js
│   ├── tsconfig.json
│   ├── .env.example              # VITE_API_URL=...
│   ├── public/
│   │   └── _redirects            # /*  /index.html  200   (SPA fallback)
│   └── src/
│       ├── main.tsx
│       ├── App.tsx               # router + QueryClientProvider
│       ├── routes/               # FamilyTree, Functions, LuckyDraw, Gallery, Announcements, Members, AdminLogin
│       ├── components/
│       │   ├── layout/Sidebar.tsx
│       │   ├── tree/             # MemberNode, TreeCanvas (ReactFlow), MemberDrawer
│       │   ├── functions/        # EventCard, AttendanceTab, BillingTab, MediaTab, AddFunctionModal
│       │   ├── draw/             # SlotMachine, DrawHistory
│       │   ├── gallery/          # AlbumGrid, AlbumDetail, Lightbox, NewAlbumModal
│       │   ├── announcements/
│       │   └── members/          # MembersTable, FamilySettings
│       ├── lib/
│       │   ├── api.ts            # axios instance (withCredentials)
│       │   ├── queries.ts        # TanStack Query hooks
│       │   └── tokens.ts         # design tokens (mirror Tailwind)
│       ├── store/                # zustand stores (ui, auth)
│       └── types/                # shared TS types matching API schemas
│
└── backend/                      # → Render (Docker)
    ├── Dockerfile
    ├── pyproject.toml            # or requirements.txt
    ├── alembic.ini
    ├── .env.example
    ├── gunicorn_conf.py
    ├── migrations/               # alembic versions
    └── app/
        ├── main.py               # FastAPI app, CORS, cookie config, router includes
        ├── config.py             # pydantic-settings
        ├── db.py                 # engine, session
        ├── security.py           # JWT issue/verify, cookie helpers, admin dependency
        ├── deps.py               # get_db, get_current_admin
        ├── models/               # SQLAlchemy: member, event, attendance, bill_item, sponsor, age_band, draw, album, photo, announcement, settings, user
        ├── schemas/              # Pydantic request/response
        ├── routers/              # members, events, attendance, billing, draws, gallery, announcements, settings, auth
        ├── services/             # codes.py, billing.py, draw.py  (pure business logic, unit-tested)
        └── seed.py               # seeds the Metro family from the prototype data
```

---

## 3. Data model (Postgres)

Mirror the prototype data. Suggested tables:

- **users** — `id`, `username`, `password_hash`, `role` (`admin`). Seed one admin (`admin` / `metro`).
- **family_settings** — `id`, `family_name` (“The Metro Family”), `code_prefix` (“METRO”), `created_at`.
- **members** — `id`, `name`, `generation` (int), `gender` (`M`|`F`), `born` (int year), `died` (int year, nullable), `deceased` (bool), `spouse_id` (FK nullable), `married_in` (bool), `code` (e.g. `METRO-G3-004`), `photo_key` (R2 object key, nullable), `x`/`y` (tree layout, nullable — or compute on FE), `created_at`.
  - `parent_links`: model parent→child either via a `member_parents` join (child_id, parent_id) or a `families`/`unions` table (couple → children). The prototype uses couple→children links — replicate that.
- **events** (functions) — `id`, `name`, `date_display` (string, supports single or range), `date_from`, `date_to` (nullable dates), `location`, `cost` (net to split, integer minor units or whole €), `share_type` (`age`|`equal`|`family`), `created_at`.
- **age_bands** — `id`, `event_id` (FK), `label`, `min_age` (int), `share` (float; 0 / 0.5 / 1 / custom). Only for `share_type='age'`. (Could also be a JSON column on the event.)
- **bill_items** — `id`, `event_id`, `category` (Venue/Food/Travel/…), `amount`.
- **sponsors** — `id`, `event_id`, `name`, `amount` (deducted from total).
- **attendance** — `id`, `event_id`, `member_id`, `present` (bool). Unique (event_id, member_id).
- **media** — `id`, `event_id`, `object_key`, `kind` (`photo`|`video`), `created_at`.
- **albums** — `id`, `name`, `type` (Wedding/Gathering/Holiday/Birthday/Anniversary/Album), `date_display`, `created_at`.
- **photos** — `id`, `album_id`, `object_key`, `caption`, `kind`, `created_at`.
- **photo_tags** — `id`, `photo_id`, `member_id`.
- **draws** — `id`, `draw_type` (`individual`|`couple`|`branch`), `pool` (`all` or event_id), `winner_label`, `created_at`.
- **announcements** — `id`, `title`, `body`, `author`, `pinned` (bool), `created_at`.

---

## 4. API contract

Base path `/api`. JSON. Auth via JWT in HTTP-only cookie `fr_token`.
**Preserve any existing contract/route names if one is already defined** — otherwise use:

```
POST   /api/auth/login            { username, password } → set-cookie fr_token; { admin: true }
POST   /api/auth/logout           → clears cookie
GET    /api/auth/me               → { authenticated, role }

GET    /api/members               → list (public)
POST   /api/members               (admin) → create (auto-generate code)
GET    /api/members/{id}          → detail + event attendance
PATCH  /api/members/{id}          (admin)
DELETE /api/members/{id}          (admin)
POST   /api/members/{id}/photo    (admin) → upload (multipart) → photo_key
DELETE /api/members/{id}/photo    (admin)

GET    /api/events                → list
POST   /api/events                (admin) → create with share_type, age_bands, bill_items, sponsors
GET    /api/events/{id}
PATCH  /api/events/{id}           (admin)
DELETE /api/events/{id}           (admin)
PUT    /api/events/{id}/attendance (admin) → { member_id: present }
GET    /api/events/{id}/billing   → computed split (see §5)
POST   /api/events/{id}/media     (admin) → upload
GET    /api/events/{id}/export    → PDF / WhatsApp text (optional, can be FE-side)

GET    /api/draws                 → history
POST   /api/draws                 → run a draw (server picks, enforces rules in §5)

GET    /api/albums                → list
POST   /api/albums                (admin) → create
GET    /api/albums/{id}           → album + photos
POST   /api/albums/{id}/photos    (PUBLIC) → upload, 5 MB max, returns photo
DELETE /api/albums/{id}           (admin)

GET    /api/announcements
POST   /api/announcements         (admin)
PATCH  /api/announcements/{id}    (admin)   # pin/unpin/edit
DELETE /api/announcements/{id}    (admin)

GET    /api/settings              → family settings
PATCH  /api/settings              (admin)   # name, prefix
POST   /api/settings/regenerate-codes (admin)
```

---

## 5. Key business logic (port exactly from the prototype)

**Member codes** — `{PREFIX}-G{generation}-{NNN}`, NNN = zero-padded per-generation index
(e.g. `METRO-G3-004`). Regenerate deterministically from generation + ordering.

**Generation tree layout** — parents above children; couples linked by a marriage line;
parent-couple midpoint connects down to each child. ReactFlow with a generation-based
layout (y = generation, x spread per generation). Gender-coloured node ring
(male steel-blue, female rose), **deceased → greyscale + ✝ badge** and **excluded from draws**.

**Billing split** (the important one — fully configurable):
- Only **present** members are charged; deceased and absent are excluded.
- `share_type = 'age'`: each member falls into the **age band** whose `min_age` is the
  greatest value ≤ their age. Each band has a `share` weight (0 = free, 0.5 = half,
  1 = full). `total_shares = Σ present member shares`; `per_full_share = cost / total_shares`;
  a member pays `per_full_share × band.share`. **Bands are user-defined per event** (label,
  from-age, % of a full share).
- `share_type = 'equal'`: every present member pays `cost / present_count`.
- `share_type = 'family'`: split equally per household — a present couple (both spouses
  present) counts as one unit; a present unmarried adult (age ≥ 13) counts as one unit;
  children attach to a household free. `per_family = cost / units`.
- **Net to split = Σ bill_items − Σ sponsors** (sponsors are deducted from the total).

**Lucky draw rules** — pool = all members **or** a chosen event's attendees; deceased
excluded. `individual` → 1 member; `couple` → a married pair where **both** are in the
pool; `branch` → a family branch (a parent + their children). Persist each draw to history.

**Auth/cookies** — JWT in HTTP-only, `Secure`, `SameSite=None` cookie (cross-site: FE on
`*.pages.dev`, API on `*.onrender.com`). An `get_current_admin` dependency guards all
write endpoints.

---

## 6. Design tokens (match the prototype)

```
Background      #0B0D14   (near-black)
Surface         #141722   /  elevated #1A1E2C  /  input #0E1119
Border          #1F2433 / #232838 / #2A3043
Gold (primary)  #C8A951
Light gold      #E8D48B
Text primary    #EFECE2   secondary #8A8F9E   muted #5A5E6B
Living (green)   #5BB98C
Male ring        #5B8FB1   Female ring #C77B8B   Deceased #565A68
Fonts: 'Playfair Display' (headings, 600), 'Inter' (body)
Sidebar 248px · gold diamond bullet for active nav · 5 MB upload cap
```

Add these to `tailwind.config.ts` as theme colors and load both fonts in `index.html`.

---

## 7. Environment variables

**backend/.env**
```
DATABASE_URL=postgresql+psycopg://USER:PASS@HOST/DB
JWT_SECRET=change-me-long-random
JWT_EXPIRES_MIN=10080
ADMIN_USERNAME=admin
ADMIN_PASSWORD=metro
CORS_ORIGINS=https://family-roots.pages.dev,http://localhost:5173
COOKIE_DOMAIN=                # leave blank for host-only
COOKIE_SECURE=true
COOKIE_SAMESITE=none
# Cloudflare R2 (S3-compatible)
S3_ENDPOINT=https://<accountid>.r2.cloudflarestorage.com
S3_BUCKET=family-roots-media
S3_ACCESS_KEY=...
S3_SECRET_KEY=...
S3_PUBLIC_BASE=https://media.yourdomain.com   # or R2 public bucket URL
MAX_UPLOAD_MB=5
```

**frontend/.env**
```
VITE_API_URL=https://family-roots-api.onrender.com/api
```

---

## 8. Docker (keep ready — used locally now, optionally on Render later)

**backend/Dockerfile**
```dockerfile
FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends build-essential libpq-dev \
    && rm -rf /var/lib/apt/lists/*
COPY pyproject.toml ./
RUN pip install --no-cache-dir -e . || (pip install --no-cache-dir -r requirements.txt)
COPY . .
EXPOSE 8000
# run migrations then serve
CMD ["sh","-c","alembic upgrade head && gunicorn app.main:app -c gunicorn_conf.py"]
```

**backend/gunicorn_conf.py**
```python
import os
bind = f"0.0.0.0:{os.getenv('PORT','8000')}"
workers = 2
worker_class = "uvicorn.workers.UvicornWorker"
timeout = 60
```

**docker-compose.yml** (local dev: db + api + minio + adminer)
```yaml
services:
  db:
    image: postgres:16
    environment:
      POSTGRES_USER: fr
      POSTGRES_PASSWORD: fr
      POSTGRES_DB: familyroots
    ports: ["5432:5432"]
    volumes: ["pgdata:/var/lib/postgresql/data"]
    healthcheck:
      test: ["CMD-SHELL","pg_isready -U fr"]
      interval: 5s
      timeout: 5s
      retries: 10

  api:
    build: ./backend
    env_file: ./backend/.env
    environment:
      DATABASE_URL: postgresql+psycopg://fr:fr@db:5432/familyroots
      S3_ENDPOINT: http://minio:9000
      S3_BUCKET: family-roots-media
      S3_ACCESS_KEY: minioadmin
      S3_SECRET_KEY: minioadmin
      COOKIE_SECURE: "false"
      COOKIE_SAMESITE: lax
      CORS_ORIGINS: http://localhost:5173
    ports: ["8000:8000"]
    depends_on:
      db: { condition: service_healthy }

  minio:
    image: minio/minio
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER: minioadmin
      MINIO_ROOT_PASSWORD: minioadmin
    ports: ["9000:9000","9001:9001"]
    volumes: ["miniodata:/data"]

  adminer:
    image: adminer
    ports: ["8080:8080"]

volumes:
  pgdata:
  miniodata:
```

> Frontend runs locally with Vite (`npm run dev`), not in compose, for fast HMR.
> A `frontend/Dockerfile` (node build → nginx static) is optional and only needed if
> you ever containerize the FE instead of using Cloudflare Pages.

**render.yaml** (Render blueprint — backend + managed Postgres)
```yaml
databases:
  - name: family-roots-db
    plan: free            # NOTE: free Postgres is deleted ~30 days after creation
    postgresMajorVersion: "16"

services:
  - type: web
    name: family-roots-api
    runtime: docker
    rootDir: backend
    plan: free
    healthCheckPath: /api/health
    envVars:
      - key: DATABASE_URL
        fromDatabase: { name: family-roots-db, property: connectionString }
      - key: JWT_SECRET
        generateValue: true
      - key: ADMIN_USERNAME
        value: admin
      - key: ADMIN_PASSWORD
        value: metro
      - key: CORS_ORIGINS
        value: https://family-roots.pages.dev
      - key: COOKIE_SECURE
        value: "true"
      - key: COOKIE_SAMESITE
        value: none
      # add S3_* (R2) vars in the dashboard
```

---

## 9. Local dev commands

```bash
# clone, then:
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# bring up db + api + minio
docker compose up --build           # api on :8000, minio console :9001, adminer :8080

# one-time: create the R2/MinIO bucket (mc or console), then seed
docker compose exec api python -m app.seed

# frontend (separate terminal)
cd frontend && npm install && npm run dev   # http://localhost:5173

# migrations
docker compose exec api alembic revision --autogenerate -m "msg"
docker compose exec api alembic upgrade head
```

---

## 10. Deployment

### A) Database — Neon (recommended, persistent free) **or** Render Postgres
- **Neon:** create project → copy the pooled `DATABASE_URL` → put it in the Render API
  service env (overrides the blueprint DB). Durable, no auto-expiry.
- **Render Postgres:** created by `render.yaml`. Free, lives with the API, but is
  **deleted ~30 days after creation** and sleeps when idle — use only for a short demo.

### B) Media — Cloudflare R2
1. Create R2 bucket `family-roots-media`; create an R2 API token (access key/secret).
2. (Optional) enable a public bucket / custom domain for read URLs → `S3_PUBLIC_BASE`.
3. Put `S3_*` vars into the Render API service.

### C) Backend — Render
1. Push the repo to GitHub.
2. Render → **New → Blueprint** → select the repo → it reads `render.yaml`
   (creates the Docker web service; and the DB if you kept it).
3. Set/confirm env vars (DATABASE_URL, JWT_SECRET, ADMIN_*, CORS_ORIGINS, S3_*).
4. Deploy. Container runs `alembic upgrade head` then Gunicorn. Add a `/api/health` route.
5. (First deploy) run the seed once: Render Shell → `python -m app.seed`.
6. Note the API URL, e.g. `https://family-roots-api.onrender.com`.
   > Free Render web services **sleep after ~15 min idle** (cold starts ~30–60 s).

### D) Frontend — Cloudflare Pages
1. Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git**.
2. Build settings: **Framework: Vite**, **Build command: `npm run build`**,
   **Output dir: `dist`**, **Root dir: `frontend`**.
3. Env var: `VITE_API_URL=https://family-roots-api.onrender.com/api`.
4. Add `frontend/public/_redirects` with `/*  /index.html  200` for SPA routing.
5. Deploy → you get `https://family-roots.pages.dev` (add to backend `CORS_ORIGINS`).

### E) Cross-site cookies (critical)
FE and API are on different domains, so the JWT cookie must be:
`Secure; HttpOnly; SameSite=None` and CORS must set `allow_credentials=True` with the
**exact** FE origin (not `*`). Axios uses `withCredentials: true`. Verify login persists
across reloads before calling it done.

---

## 11. Testing & contract
- **Preserve all `data-testid` attributes** from the prototype on the equivalent React
  elements (nav items `nav-*`, `member-node-*`, `member-drawer`, `event-card-*`,
  `event-tab-*`, `attendance-toggle-*`, `draw-button`, `gallery-upload`, `album-card-*`,
  `create-function`, `create-album`, `login-*`, etc.) — E2E tests depend on them.
- Unit-test the pure services: `services/codes.py`, `services/billing.py` (all three
  share modes + configurable age bands + sponsor deduction), `services/draw.py`.
- Add a `GET /api/health` returning `{status:"ok"}`.

---

## 12. How to proceed (instructions to Claude Code)
1. Read `Family Roots.dc.html` end-to-end; extract the Metro family data, events,
   albums, announcements, colours, copy, and the exact billing/draw/code logic into
   `backend/app/seed.py` and the frontend components.
2. Scaffold the monorepo in §2. Backend first (models → migrations → schemas → routers →
   services → seed → health), then frontend (router → layout → pages → components → API hooks).
3. Recreate each page to match the prototype 1:1 (including admin vs public states,
   modals, drawer, slot-machine animation, album/lightbox, 5 MB upload error).
4. Wire auth (cookie JWT) and the admin guard; gate write endpoints + admin-only UI.
5. Get `docker compose up` working locally with seeded data, then deploy per §10.
6. Keep the Dockerfile, docker-compose, and render.yaml in the repo even though FE goes
   to Cloudflare Pages — they're the local-dev environment and a fallback for hosting the
   backend elsewhere later.

**Deliver:** a running monorepo, green local `docker compose up`, and live URLs
(Cloudflare Pages FE + Render API + Neon/Render Postgres + R2 media).
