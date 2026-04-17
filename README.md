# HemaVault

Blood measurement webapp — รองรับการเก็บข้อมูล IV curve จากเครื่องวัดเลือดผ่าน REST API และแสดงผลเป็นกราฟ

## Stack

- **Backend**: Node.js + Express + TypeScript + Drizzle ORM + PostgreSQL (JSONB)
- **Frontend**: React + TypeScript + Vite + Recharts + TanStack Query
- **Auth**: JWT (user) + X-Device-Key (device)
- **Deploy**: Docker / Google Cloud Run (single container)
- **Database**: Cloud SQL หรือ Neon (serverless Postgres — free tier)

## Features

- 📊 **Measurements** — รับ IV curve data `[[I, V], ...]` จากเครื่องวัดผ่าน REST API
- 🔌 **Device Management** — Admin ลงทะเบียน device → ได้ API key สำหรับส่งข้อมูล
- 👥 **User Management** — Admin สร้าง user ใหม่ผ่าน UI (ปิด public registration)
- 🔢 **Running Number** — measurement number (เช่น `HV-001`) + prefix ตั้งค่าได้ระดับระบบ
- ⚙️ **System Settings** — admin ปรับ prefix ได้ใน `/settings`
- 📖 **Swagger UI** ที่ `/docs` — ทดสอบ API แบบ interactive
- 🌐 **Responsive** — รองรับมือถือ, tablet, desktop
- 🇹🇭 **Thai UI** — วันเวลารูปแบบ DD/MM/YYYY HH:MM

## Quick start (local dev)

```bash
# 1. Setup
npm run setup                # install deps + copy .env.example
# แก้ ADMIN_EMAILS ใน backend/.env

# 2. Start all services (Postgres in Docker + backend + frontend)
npm run dev

# Web UI    → http://localhost:5173
# API       → http://localhost:3000
# API docs  → http://localhost:3000/docs
```

## Seed demo data

```bash
npm run seed          # ถ้า DB ว่าง
npm run seed:force    # ถ้ามีข้อมูลอยู่ต้องล้างก่อน
```

จะสร้าง:
- 3 users (alice, bob, charlie) — password: `password`
- 6 devices (2 ต่อ user) + API keys (แสดงครั้งเดียว)
- ~30 measurements (inverted parabolic IV curves, 6 variants)

Admin bootstrap: ตั้ง `ADMIN_EMAILS=you@email.com` ใน `.env` → เข้า `/register` ครั้งเดียว

## Deploy to Cloud Run

ดู [`cloudrun/README.md`](cloudrun/README.md) — รองรับทั้ง Cloud SQL (production) และ Neon (free tier)

## API overview

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | /auth/register | — | Admin bootstrap (restricted to `ADMIN_EMAILS`) |
| POST | /auth/login | — | Login → JWT |
| GET | /users/me | JWT | Current user info |
| GET | /measurements | JWT | List all measurements (shared) |
| GET | /measurements/:id | JWT | Full measurement with data points |
| POST | /measurements | **X-Device-Key** | Device posts measurement |
| DELETE | /measurements/:id | JWT + admin | Delete measurement |
| GET/POST/PATCH/DELETE | /admin/devices | JWT + admin | Device CRUD + regenerate key |
| POST | /admin/devices/:id/regenerate-key | JWT + admin | Reset API key |
| GET/POST/DELETE | /admin/users | JWT + admin | User CRUD |
| GET/PATCH | /settings | JWT / admin | System settings (measurement prefix) |

## Project structure

```
.
├── backend/              # Node.js + Express API
│   ├── src/
│   │   ├── index.ts      # Express app + static frontend + migrations on startup
│   │   ├── config.ts
│   │   ├── db/           # Drizzle schema + client + migrate
│   │   ├── middleware/   # requireAuth, requireAdmin, requireDeviceKey
│   │   ├── routes/       # auth, users, measurements, admin/*, settings
│   │   ├── utils/        # crypto (API key gen/hash)
│   │   ├── seed.ts       # Demo data seeder
│   │   └── swagger.ts    # OpenAPI spec
│   ├── drizzle/          # SQL migrations + journal
│   └── Dockerfile        # Backend-only (docker-compose)
├── frontend/             # React + Vite
│   ├── src/
│   │   ├── pages/        # Login, Register, Dashboard, MeasurementDetail, admin/*, Settings
│   │   ├── components/   # Layout (sidebar), Logo, IVChart, ListToolbar, SortableTh
│   │   ├── api/          # axios clients
│   │   ├── contexts/     # AuthContext
│   │   ├── hooks/        # useListView
│   │   └── utils/        # date formatter
│   └── Dockerfile        # Frontend-only (docker-compose, nginx)
├── Dockerfile            # Single-container for Cloud Run
├── docker-compose.yml    # Production-like local (postgres + backend + frontend)
├── docker-compose.dev.yml # PostgreSQL only (dev mode)
├── cloudrun/             # Deploy script + docs
└── scripts/              # Setup helpers
```

## License

Demo project — no license specified.
