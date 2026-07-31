# AI-Powered Customer Complaint Management System (Pharma QMS)

An AI-assisted Customer Complaint Management module for a pharmaceutical (API/FDF) manufacturer.
A QA reviewer chats with an **AI Copilot**: paste a raw complaint email or attach a PDF/DOCX/EML,
and a LangGraph agent pipeline backed by Groq extracts the QMS-relevant fields, writes a summary,
and runs an AI risk assessment — auto-populating a "Log Customer Complaint" form. Follow-up chat
messages can either ask questions about the complaint or **correct specific fields** (e.g. "actually
the batch number is X"), which the AI Copilot patches directly into the form. Once committed, the
complaint is persisted and visible to reviewers ("the people on the other side") in a complaints
list with a detail/status-management view.

## Contents

- [Features checklist](#features-checklist)
- [Tech stack](#tech-stack)
- [Architecture / how it works](#architecture--how-it-works)
- [Getting started](#getting-started)
- [Demo walkthrough](#demo-walkthrough)
- [Project structure](#project-structure)
- [API reference](#api-reference)
- [Troubleshooting](#troubleshooting)
- [Notes / known limitations](#notes--known-limitations)

## Features checklist

Mandatory stack:
- [x] React + Redux Toolkit frontend
- [x] FastAPI backend
- [x] LangGraph AI agent framework (3-node `StateGraph`)
- [x] Groq LLM (`gemma2-9b-it` requested — decommissioned by Groq, see note below)
- [x] PostgreSQL database
- [x] Google Inter font

Bonus features implemented:
- [x] **Complaint Summary** — AI-generated summary of every complaint
- [x] **AI Risk Classification** — severity (Critical/Major/Minor), priority, and a suggested next action
- [x] **CAPA recommendation** — AI flags whether a formal CAPA investigation is warranted
- [x] Conversational field correction — chat-driven patch of specific form fields, beyond the base assignment scope
- [x] Reviewer/back-office view — a second surface (complaint list + detail page) for QA staff to review and update status

## Tech stack

| Layer            | Choice                                                                 |
|-------------------|--------------------------------------------------------------------------|
| Frontend          | React + Redux Toolkit (Vite)                                             |
| Backend           | FastAPI (Python)                                                          |
| AI orchestration  | LangGraph (`extract_fields -> summarize -> classify_risk`)                |
| LLM               | Groq `llama-3.3-70b-versatile` (see note below)                          |
| Database          | PostgreSQL                                                                |
| Font              | Google Inter                                                              |
| Runtime           | Docker Compose (postgres + backend + frontend), fully containerized      |

> **Note on model choice:** the assignment names Groq's `gemma2-9b-it`. As of this build, Groq has
> fully decommissioned that model (confirmed via `GET /openai/v1/models` — it no longer appears in
> the account's model list at all, not just flagged deprecated). The assignment explicitly allows
> `llama-3.3-70b-versatile` as an alternative, so that's the default here
> (`backend/app/config.py`, overridable via the `GROQ_EXTRACTION_MODEL` env var if Groq's catalog
> changes again).

## Architecture / how it works

```
 ┌─────────────────────────────┐        ┌──────────────────────────────────────┐
 │   React + Redux frontend    │        │              FastAPI backend           │
 │                             │        │                                        │
 │  ComplaintForm  ◄───────────┼────────┼── AnalysisResult JSON                  │
 │  (Log Customer Complaint)   │        │                                        │
 │                             │  HTTP  │   /api/complaints/analyze              │
 │  AIAssistantPanel  ─────────┼───────►│     1. document_parser.py              │
 │  (AI Copilot chat)          │        │        (pdf / docx / eml / txt → text) │
 │   - paste text / attach file│        │     2. LangGraph StateGraph:           │
 │   - follow-up corrections   │        │        extract_fields                  │
 │   - follow-up questions     │  HTTP  │           ↓                            │
 │                             │───────►│        summarize                       │
 │                             │        │           ↓                            │
 │                             │        │        classify_risk                   │
 │                             │        │        (each node = 1 Groq call)        │
 │  ComplaintList / Detail  ◄──┼────────┼── /api/complaints (CRUD)               │
 │  (reviewer view)            │        │── /api/complaints/{id} (PATCH)         │
 └─────────────────────────────┘        └──────────────┬───────────────────────┘
                                                          │
                                                    PostgreSQL
                                                    (complaints table)
```

**Step by step, from the user's first message to the populated form:**

1. A QA reviewer pastes a raw complaint (email text) or attaches a file into the **AI Copilot** chat
   box (`frontend/src/components/AIAssistantPanel.jsx`).
2. The frontend dispatches an `analyzeComplaint` Redux thunk (`complaintsSlice.js`), which calls
   `POST /api/complaints/analyze` (multipart file or form-encoded text).
3. The FastAPI route (`backend/app/routers/complaints.py`) extracts plain text from the upload via
   `document_parser.py` (PDF via `pypdf`, DOCX via `python-docx`, `.eml` via Python's `email`
   module, `.txt`/pasted text passed straight through).
4. That raw text is handed to `run_complaint_analysis()` (`backend/app/agents/graph.py`), a
   **LangGraph `StateGraph`** with three sequential nodes, each making one Groq chat-completion call:
   - `extract_fields` — pulls out customer/product/batch/facility/complaint fields as structured JSON.
   - `summarize` — writes a 2–3 sentence complaint summary.
   - `classify_risk` — assigns severity, priority, a suggested next action, and a CAPA recommendation.
5. The combined result comes back as JSON and populates Redux state; the **Log Customer Complaint**
   form (`ComplaintForm.jsx`) re-renders with every field filled in, the status badge flips from
   "Pending Triage" to "Ready to Commit", and the **AI Copilot Risk Assessment** panel shows the
   summary, severity/priority, rationale, and CAPA recommendation.
6. The reviewer can send further chat messages — each goes to `POST /api/complaints/chat`, which
   makes one more Groq call to classify intent as a **correction** (patches only the named fields,
   briefly highlighted green in the form) or a **question** (answered grounded in the current record).
7. Clicking **Commit to QMS Ledger** posts the (possibly hand-edited) record to `POST /api/complaints`,
   which persists it via SQLAlchemy to the `complaints` table in Postgres.
8. Saved complaints are visible to reviewers under **All Complaints** (`GET /api/complaints`);
   clicking a row opens a detail page (`GET /api/complaints/{id}`) where **Status** and **CAPA** can
   be updated via `PATCH /api/complaints/{id}`.

## Getting started

### Prerequisites
- Docker Desktop (or another Docker + Docker Compose runtime) — this is the *only* requirement.
  No local Node.js or Python install is needed; everything builds inside containers.
- A free Groq API key from https://console.groq.com (Settings → API Keys).

### Run it

1. From the project root, copy the env template:
   ```bash
   cp .env.example .env
   ```
2. Open `.env` and set your key:
   ```
   GROQ_API_KEY=gsk_your_key_here
   ```
3. Build and start everything:
   ```bash
   docker-compose up --build
   ```
   This builds and starts three containers: `postgres`, `backend` (FastAPI + LangGraph), and
   `frontend` (the React app, built and served by nginx).
4. Open the app: **http://localhost:3100**
   Backend interactive API docs (Swagger UI): **http://localhost:8000/docs**
5. When you're done:
   ```bash
   docker-compose down       # stop containers, keep data
   docker-compose down -v    # stop containers AND wipe the Postgres volume
   ```

### Local dev mode (optional, for active development only)

```bash
docker-compose up postgres backend   # keep Postgres + API in Docker
cd frontend && npm install && npm run dev   # Vite dev server on :5173, proxies /api to :8000
```

## Demo walkthrough

Use the sample complaints in [`sample_data/`](sample_data) (an adverse-event email, a
packaging/labeling email, and a quality-defect PDF) to exercise every intake path, or paste your own
text. See [`sample_data`](sample_data) and try:

1. Open http://localhost:3100 (defaults to the **Log Complaint** page).
2. In the **AI Copilot** panel (right side), either:
   - paste raw complaint text/email into the chat box and hit send, or
   - click the 📎 icon and attach one of the sample files.
3. Watch the form on the left auto-fill and the AI Copilot post a confirmation message with the
   extracted severity/priority.
4. Try a follow-up correction, e.g. `actually the batch number is XYZ-999`, and watch that one field
   update (briefly highlighted green) without disturbing anything else.
5. Try a follow-up question, e.g. `should this be escalated for a recall assessment?` — answered
   using only the complaint's own data.
6. Click **Commit to QMS Ledger** — you're redirected to **All Complaints**, where the new row appears.
7. Click that row to open the reviewer detail page, change **Status** to "Under Review", and **Save
   Changes** — go back to the list to confirm it stuck.

## Project structure

```
testProject/
├── docker-compose.yml       # postgres + backend + frontend
├── .env.example
├── sample_data/             # sample pharma complaints (txt/email + pdf) for demoing all intake paths
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   └── app/
│       ├── main.py          # FastAPI app, CORS, table creation
│       ├── config.py        # env-driven settings (DATABASE_URL, GROQ_API_KEY, GROQ_EXTRACTION_MODEL)
│       ├── database.py      # SQLAlchemy engine/session
│       ├── models.py        # Complaint table
│       ├── schemas.py       # Pydantic request/response models
│       ├── routers/complaints.py   # /analyze, /chat, /complaints CRUD, PATCH status/CAPA
│       ├── services/document_parser.py  # pdf/docx/eml/txt -> plain text
│       └── agents/          # LangGraph pipeline + Groq prompts/client
│           ├── state.py     # ComplaintState TypedDict
│           ├── prompts.py   # extraction / summary / risk / chat-router prompts
│           ├── groq_client.py
│           └── graph.py     # the StateGraph itself
└── frontend/
    ├── Dockerfile           # multi-stage: npm build -> nginx
    ├── nginx.conf           # proxies /api/* to the backend container
    └── src/
        ├── app/store.js
        ├── api/client.js                            # axios wrapper
        ├── features/complaints/complaintsSlice.js   # Redux Toolkit slice + thunks
        ├── pages/            # ComplaintIntake, ComplaintForm, ComplaintList, ComplaintDetail
        └── components/       # Navbar, AIAssistantPanel (chat-first intake), RiskBadge
```

## API reference

| Method | Path                        | Purpose                                                                 |
|--------|------------------------------|----------------------------------------------------------------------------|
| POST   | `/api/complaints/analyze`   | Upload a file or pasted text; runs the LangGraph/Groq pipeline; returns structured JSON (not persisted). |
| POST   | `/api/complaints/chat`      | Follow-up chat message; classifies intent (correction/question) and returns field updates and/or a reply. |
| POST   | `/api/complaints`            | Persist a (possibly edited) complaint.                                     |
| GET    | `/api/complaints`             | List all saved complaints.                                                 |
| GET    | `/api/complaints/{id}`       | Fetch one complaint.                                                        |
| PATCH  | `/api/complaints/{id}`       | Update a complaint's `status` and/or `capa_recommended` (reviewer actions). |

Full interactive docs (try requests directly) are at `http://localhost:8000/docs` once running.

## Troubleshooting

- **"port is already allocated" on `docker-compose up`** — something else on your machine is already
  using port `5433` (Postgres), `8000` (backend), or `3100` (frontend). Either stop the conflicting
  process or edit the port mappings on the left-hand side of the `ports:` entries in
  `docker-compose.yml` (e.g. change `"3100:80"` to `"3101:80"`).
- **Docker Desktop not running / `docker info` fails** — start Docker Desktop and wait ~30s for the
  engine to come up before retrying `docker-compose up`.
- **Analyze requests fail with a Groq error about a decommissioned/invalid model** — Groq's model
  catalog changes over time; set `GROQ_EXTRACTION_MODEL` in `.env` to a currently-supported model
  (check `https://console.groq.com/docs/models` or `GET https://api.groq.com/openai/v1/models`).
- **Changed `models.py` and now the app errors on startup** — the app only auto-creates tables that
  don't exist yet (no migrations). After a schema change, reset the database with
  `docker-compose down -v && docker-compose up --build`.

## Notes / known limitations

- No OCR/production-grade document parsing is implemented — text extraction is limited to
  text-based PDFs, DOCX, `.eml`, and `.txt`/pasted text, which is sufficient for the provided samples.
- There is no authentication/roles — the "reviewer" detail view is a single shared page, consistent
  with the rest of this demo-scale build.
- This project ships with a manual end-to-end smoke test (see the demo walkthrough above) rather than
  an automated test suite, given the assignment's time constraints.
