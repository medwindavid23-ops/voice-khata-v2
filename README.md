# Voice Khata

> AI-Powered Digital Voice Ledger for Local Kirana Stores

## Overview

Voice Khata converts the traditional handwritten *Khata* (credit ledger) used by Indian kirana store owners into an AI-powered voice-driven digital ledger. The shopkeeper simply speaks transactions in Hindi, English, code-mixed Hinglish, Telugu, Kannada, or Tamil, and the system records, calculates balances, answers queries, and corrects errors - all through voice. Spoken replies come back in the same language.

## Problem Statement

Traditional bookkeeping in small retail shops involves handwritten registers, manual balance calculations, searching for customer names, and correcting mistakes - all while serving customers. This becomes error-prone and time-consuming.

Voice Khata solves this by letting the shopkeeper speak naturally (for example: Ramesh ka 340 rupaye udhaar likho) and the AI handles transcription, understanding, validation, storage, and voice confirmation.

## Key Features

- Voice-based credit entry (udhaar)
- Payment recording
- Customer identification with disambiguation
- Outstanding balance calculation
- Voice queries (balance, daily summary)
- Spoken transaction correction with audit trail
- Multilingual / code-mixed support: Hindi, English, Telugu, Kannada, Tamil
- Mobile-first responsive UI (safe-area aware, scales from small phones up)
- Real-time voice responses (< 2s TTFA)
- Daily business summary
- SQLite stock / inventory with audit logs
- Passwordless shop email login
- Customer IDs from name + phone (seeded IDs for voice adds)

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Vite vanilla JS (+ optional React prototype) |
| Audio | MediaRecorder + Web Audio API, native WebSocket |
| Backend | Python 3.11 + FastAPI + Uvicorn (async) |
| ORM | SQLAlchemy 2.0 async |
| Database (dev) | SQLite (aiosqlite) |
| Validation | Pydantic v2 |
| Speech-to-Text | Gnani Prisma |
| Language Model | OpenAI-compatible LLM (structured JSON output) |
| Text-to-Speech | Gnani Timbre |
| Auth | JWT + passwordless shop email |
| Testing | pytest + pytest-asyncio + httpx |

## Getting Started

### Prerequisites

- Python 3.11+
- Node.js 20 LTS
- Git
- A microphone
- Gnani / LLM API keys as needed

### Backend Setup

```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env   # fill in your API keys
uvicorn app.main:app --reload --port 8000
```

### Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env   # optional Supabase / API base
npm run dev
```

Open http://localhost:5173 for the UI and http://127.0.0.1:8000/docs for the API.

## New UI / UX (v2)

The app now boots a redesigned, voice-first workspace:

```text
frontend/index.html          -> loads /src/v2/main.js
frontend/src/v2/main.js      -> views, actions, voice + API wiring
frontend/src/v2/registry.js  -> page system: groups, labels, icons, mobile tabs, roadmap
frontend/src/v2/styles.css   -> warm-paper / forest theme, desktop sidebar, mobile bottom nav
frontend/src/v2/README.md    -> how to add a new page
frontend/src/ui-switcher.js  -> shared old/new UI edge tab
frontend/index-legacy.html   -> previous UI, still switchable at runtime
frontend/mobile-preview.html -> optional 375px side-by-side dev preview
```

What changed:
- Brighter, higher-contrast palette: forest + saffron, mint for money in, coral for udhaar/due, violet for secondary actions.
- **Home** is a big voice card with example commands, typed-command fallback, today's hisaab, quick action cards and quick stats.
- **Khata** is a searchable ledger with due/clear filters and inline payment / reminder / archive actions.
- **Stock** shows low/out counts and inline restock/remove controls.
- **Reports** adds a 7-day credit-vs-payment chart.
- **Market** searches wholesale offers; **Profile** handles shop, language and voice replies.
- **More** is a page-system hub: ready tools plus a clearly marked roadmap for planned features.
- Desktop uses a grouped sidebar; phones get a sticky topbar plus a floating 5-tab bottom nav. Every page has a hash route (`#/customers`, `#/stock`, …).
- Both UIs now show the same small edge tab — **New UI** in the legacy app, **Old UI** in v2 — so you can flip between them without typing a URL. The tab lives in `src/ui-switcher.js`; edit that one file to change its destinations or label.

Adding a feature only requires a registry entry and a renderer — sidebar, mobile tab, URL and the More page update themselves. See `frontend/src/v2/README.md`.

The v2 UI talks only to the existing API layer (`frontend/src/services/api.js`) — no backend contract changes beyond `GET /health` now reporting `tts_available`. With no provider keys the app stays in demo mode: STT returns a mock transcript and spoken replies fall back to the browser's speech synthesis (no failed TTS request).

## Environment Variables

See `backend/.env.example` and `frontend/.env.example`. Real `.env` files are gitignored.

## Testing

```bash
cd backend
pytest tests/ -v
```

## Live Deployment

- **URL:** https://voice-khata-production.up.railway.app
- **Platform:** [Railway](https://railway.com) — one Docker service serves the FastAPI API and the built Vite SPA.
- **Database:** SQLite on a Railway volume mounted at `/data` (`DATABASE_URL=sqlite+aiosqlite:////data/voice_khata.db`), so ledger data survives restarts and redeploys.

### Deploy / update

```bash
# from the repo root, with the Railway CLI logged in
railway link          # select the voice-khata project
railway up --ci       # build the Dockerfile and deploy
```

The `Dockerfile` builds `frontend/` with Node, copies `dist/` into `backend/static`, and runs Uvicorn. FastAPI serves the SPA at `/` and the API at `/voice`, `/customers`, etc.

### Enable real voice (STT / LLM / TTS)

The deployed demo runs without provider keys, so the mic returns a canned transcript. Add any of these in **Railway → service → Variables** and redeploy:

| Variable | Purpose |
| --- | --- |
| `GNANI_API_KEY` | Gnani Prisma STT + Shivani TTS (all 10 Indian languages) |
| `LLM_API_KEY` | Groq Whisper STT fallback + LLM intent extraction |
| `LLM_BASE_URL` | Defaults to `https://api.groq.com/openai/v1` |

## License

MIT
