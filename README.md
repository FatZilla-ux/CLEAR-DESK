# Haq Finder

Mobile voice helper for checking government scheme eligibility and guiding users one step at a time in Bengali, Hindi, and English (Sarvam Year-End Hackathon).

> **Core rule:** The LLM never decides eligibility. It only extracts structured answers from speech and explains results computed by the deterministic JSON rule engine.

## Current Status (Day 1 — Dec 25, 2026)

- Git repository initialized with `.gitignore` (blocks `.env`, SQLite DBs, caches, uploads) and `.env.example`
- FastAPI backend skeleton in `backend/` with:
  - SQLite storage (`sessions`, `answers`, `audio_cache`, `usage_log`) with 24-hour TTL purge and cascading delete
  - Bearer token session authentication (SHA-256 hashed in DB, constant-time check)
  - Per-IP and per-session sliding-window rate limiting
  - Daily backend spend cap backed by `usage_log`
  - Upload MIME/size guards (audio & document images never saved to disk)
  - Approved-message-only `POST /v1/speak` (never accepts free text from clients)
  - Transcript/numeric confirmation gate before committing sensitive fields (`last_exam_percentage`, `annual_family_income_inr`)
  - Zero-credit `MockSarvamClient` (default `SARVAM_MODE=mock`)
- Deterministic rule engine (`backend/app/rule_engine.py`) enforcing source links, verification dates, effective date ranges, and Kleene 3-valued logic
- First scheme pack: `packs/wb_students/` with `wb_svmcm` (Swami Vivekananda Merit-cum-Means Scholarship, West Bengal, `bn`/`hi`/`en`)

## Quickstart (Local Development)

```powershell
# 1. Create and activate venv (already created as .venv/)
python -m venv .venv
.venv\Scripts\pip install -r backend\requirements.txt

# 2. Copy env template (keep SARVAM_MODE=mock during Day 1-2 development)
copy .env.example .env

# 3. Run backend tests (always mocked — 0 Sarvam credits spent)
.venv\Scripts\python -m pytest -c backend\pyproject.toml backend\tests

# 3b. Optional one-shot live smoke test (TTS -> STT -> sarvam-105b-conversations; ~₹0.08 first run, reuses WAV fixture after)
.venv\Scripts\python backend\scripts\smoke_sarvam.py

# 4. Run API server
.venv\Scripts\python -m uvicorn backend.app.main:app --reload

# 5. Run the web frontend (Pantone fluid glass + neo-brutalist mobile-first UI)
npm --prefix frontend install
npm --prefix frontend run dev
```

Open `http://127.0.0.1:5173` while the FastAPI backend is running on port `8000` (Vite proxies `/v1` and `/health` automatically).

## API Endpoints

| Endpoint | Purpose |
| --- | --- |
| `GET /health` | Health status, Sarvam mode, loaded packs, daily spend |
| `GET /v1/packs?language=en\|hi\|bn` | List available service packs |
| `POST /v1/sessions` | Create session (requires `consent_accepted: true`), returns token + first question |
| `POST /v1/sessions/{id}/answer` | Submit tap/text answer, confirm pending transcript, or upload audio (mocked in Day 1) |
| `POST /v1/speak` | Synthesize audio for approved `message_id` only |
| `POST /v1/sessions/{id}/document` | P2 document check stub (auth + upload guards; returns `501` until enabled) |
| `DELETE /v1/sessions/{id}` | Permanently delete session and answers |

## Security Notes

- Keep `SARVAM_API_KEY` only in backend environment variables (`.env`, gitignored). Never place it in Expo or any `EXPO_PUBLIC_` variable.
- Turn on GitHub secret scanning before pushing.
- Never enter or store Aadhaar numbers or real user recordings in demos.

## Rule Verification Note

`packs/wb_students/schemes/wb_svmcm.json` (`version: 2026-27.1`) was cross-checked on **25 December 2026** from `myScheme`, `Vikaspedia`, WB university/college guidelines, and `svmcm.wb.gov.in` / `svmcm.wbhed.gov.in` summaries. Before any public launch, re-verify the live 2026–27 official PDF notice on `svmcm.wb.gov.in` for exact open/close deadlines and eligible gap-year pass-out years.
