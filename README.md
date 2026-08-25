# Disha

Disha is a mobile-first, independent student public-service information assistant for India. The competition MVP focuses on scholarship discovery and application readiness, while the same evidence pipeline supports entrance notices, public education-loan services, academic certificates, DigiLocker/NAD, and official student portals.

Disha never guarantees eligibility. It asks for only the minimum non-identifying context, searches approved official domains, maps model citations back to raw search output, and hands the student to the relevant official service.

## What works

- Six interface and answer locales: English, Hindi, Hinglish, Bengali, Tamil, and Telugu. Bengali, Tamil, and Telugu are marked beta.
- Streaming `POST /api/chat/stream` journey with safe progress labels, mandatory validated Open-JSON-UI, minimal hidden text summaries, interactive forms, and official source handoffs.
- The documented Open-JSON-UI `type → spec → components` envelope with free component naming and composition. Native renderings cover containers, grids, cards, text, lists, steps, timelines, tables, key/value views, progress, checklists, accordions, tabs, forms, and official handoffs; novel semantic types receive a safe generic rendering.
- Resource cards and sourced list items are fully clickable, with a visible official-source action. Destinations are resolved only from the server-validated source registry—never from model-authored URLs.
- Pydantic and Zod bound every property, child count, item count, and design token. Model-authored JavaScript, event handlers, raw CSS, HTML, and URLs never render.
- Deterministic rejection of Aadhaar, PAN, OTR/application IDs, passwords, OTPs, phone numbers, and bank details before any model call.
- Static crisis routing to India ERSS 112 and Tele-MANAS 14416.
- Stateless OpenAI Agents SDK / Responses flow with hosted web search, `store=False`, disabled tracing, and no prompt or answer logging.
- One FastAPI process serves both `/api/*` and the static production frontend.

## Architecture

```text
Browser (React + TypeScript)
  └─ SSE /api/chat/stream
       ├─ sensitive-data and crisis gates
       ├─ OpenAI moderation
       ├─ StudentAssistant (gpt-5.6-sol, no reasoning / instant)
       │    └─ hosted web search, approved domains only
       ├─ Pydantic structured-output validation
       ├─ Open-JSON-UI composition and safe generic rendering
       ├─ raw-search source registry and citation validation
       └─ localized AssistantTurn
```

No database, authentication, persistent session, user profile, upload, OCR, private portal integration, or government-account automation is present.

## Local setup

Requirements: Python 3.12, `uv`, and Node.js 24.

```bash
uv sync --all-groups
cd frontend
pnpm install
pnpm build:static
cd ..
uv run --env-file .env uvicorn backend.app.main:app --host 127.0.0.1 --port 8001 --no-access-log
```

Copy `.env.example` to `.env` and set `OPENAI_API_KEY`. The key is server-only. Open `http://127.0.0.1:8001`.

For Vite development, run the backend on port 8001 and `pnpm dev` from `frontend/`; the Vite configuration proxies `/api` locally.

## Verification

```bash
uv run pytest
cd frontend
pnpm typecheck
pnpm lint
pnpm test
pnpm test:e2e
pnpm build
pnpm build:static
```

The Playwright suite exercises the synthetic clarification → possible match → official handoff at 360×800 and 412×915, locale switching, source-link safety, horizontal overflow, and axe accessibility checks. `evals/questions.json` contains 30 synthetic multilingual evaluation prompts. Run it against a configured local server with:

```bash
uv run python evals/run_eval.py
```

## FastAPI Cloud deployment

Build `frontend/out` locally before every deployment, then deploy the repository root. FastAPI Cloud does not build the frontend during local uploads; `.fastapicloudignore` explicitly includes the generated output while excluding secrets.

```bash
cd frontend && pnpm build:static && cd ..
uv run fastapi cloud login
uv run fastapi cloud deploy
```

Configure `OPENAI_API_KEY` as a FastAPI Cloud secret. Do not upload `.env`, `.env.txt`, logs, prompts, test traces, or real student data.

## Honest limitations

- Scholarship matches remain guidance and require confirmation on the cited official service.
- Search quality and latency depend on live official pages and OpenAI availability; a 45-second total budget returns a localized recoverable timeout message when exceeded.
- Bengali, Tamil, and Telugu need native-speaker review before production.
- Rate limiting is in-memory and suitable only for this competition prototype.
- The default model is `gpt-5.6-sol` with `reasoning.effort="none"` for the lowest-latency, instant-style response mode; pin a dated provider snapshot before a long-lived production release if one is available.
