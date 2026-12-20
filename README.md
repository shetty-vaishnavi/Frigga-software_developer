# CloudPulse — Incident & Postmortem Tracker

A full-stack **MERN** web application designed for small engineering and DevOps teams to log cloud incidents, manage status lifecycles, track follow-up action items, measure Mean Time to Resolve (MTTR), and export clean Markdown postmortems.

---

## Problem Statement

Early-stage and small engineering teams often coordinate production outages in scattered chat threads. Once a service recovers, critical details—severity, timeline updates, root cause analysis, resolution time, and follow-up tasks—are frequently lost, making postmortems slow and preventing teams from spotting repeat failures.

**CloudPulse** solves this with a focused, zero-clutter incident workspace backed by MongoDB aggregations and a clean React dashboard.

---

## Features & Functionality

- **Incident CRUD & Lifecycle Management** — Report, inspect, edit, and delete incidents across `production`, `staging`, and `development` environments with `SEV-1` through `SEV-4` severities.
- **Automatic Timeline Audit Trail** — Status changes (`Open` → `Investigating` → `Mitigated` → `Resolved`), severity updates, creation events, and action item additions are automatically logged with timestamps.
- **Automatic MTTR Tracking** — Resolving an incident records `resolvedAt` and computes `durationMinutes`. Reopening clears `resolvedAt` and resumes active tracking.
- **Follow-up Action Items** — Add, toggle complete/incomplete, and remove remediation tasks per incident to track postmortem accountability.
- **Live Operational Metrics (MongoDB Aggregation)** — Real-time KPI cards (Active Incidents, Critical `SEV-1` Active, Average MTTR, Resolution Rate), severity distribution bars, and most affected services powered by a single `$facet` aggregation pipeline.
- **Server-Side Filtering, Search & Pagination** — Filter by status, severity, or environment; sort by newest, oldest, recently updated, or severity rank; search safely across titles, services, descriptions, owners, and root causes (regex-escaped against ReDoS).
- **One-Click Postmortem Markdown Export** — Copy or download a structured `.md` postmortem report straight from any incident drawer.
- **Live API & Database Health Indicator** — Header status pill polls `/api/health` to surface real-time Express and MongoDB connectivity.
- **Validation & Error Handling** — Client-side inline validation paired with server-side request validation middleware, ObjectId checks, Helmet security headers, and centralized error normalization.
- **Sample Seed Data & Instant Demo Mode** — Includes a realistic DevOps seed script (`npm run seed`) and an optional in-memory MongoDB mode for zero-setup demos.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Database** | MongoDB, Mongoose 8 (schema validation, virtuals, indexes, `$facet` aggregation) |
| **Backend** | Node.js, Express.js 4, Helmet, CORS, Morgan, dotenv |
| **Frontend** | React 18, Vite 6, Lucide Icons, custom responsive CSS |
| **Testing** | Node.js built-in test runner (`node:test`), Supertest, `mongodb-memory-server` |

---

## Application Architecture

```mermaid
flowchart LR
    UI["React + Vite Frontend<br/>(Port 5173)"] -->|"/api/* (Vite Proxy / Fetch)"| API["Express.js REST API<br/>(Port 5000)"]
    API --> MW["Middleware<br/>(Helmet, CORS, Validate, ErrorHandler)"]
    MW --> CTRL["Incident Controller<br/>(CRUD, Timeline, Actions, $facet Stats)"]
    CTRL --> MODEL["Mongoose Incident Model<br/>(Embedded Timeline & Action Items)"]
    MODEL --> DB[("MongoDB<br/>(Local / Atlas / In-Memory Demo)")]
```

### Project Structure

```text
.
├── backend/
│   ├── scripts/
│   │   └── seed.js                   # Realistic DevOps incident seed script
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js                 # MongoDB & optional in-memory connection manager
│   │   │   └── env.js                # Centralized environment configuration
│   │   ├── controllers/
│   │   │   └── incidentController.js # Business logic & aggregation pipeline
│   │   ├── middleware/
│   │   │   ├── errorHandler.js       # 404 & centralized error normalization
│   │   │   └── validate.js           # ObjectId & payload validation middleware
│   │   ├── models/
│   │   │   └── Incident.js           # Mongoose schema, hooks, virtuals & indexes
│   │   ├── routes/
│   │   │   ├── healthRoutes.js       # GET /api/health
│   │   │   └── incidentRoutes.js     # Incident REST endpoints
│   │   ├── utils/
│   │   │   ├── ApiError.js           # Operational HTTP error class
│   │   │   ├── asyncHandler.js       # Async Express wrapper
│   │   │   └── sanitize.js           # Safe regex escape & trimming helpers
│   │   ├── app.js                    # Express app factory (exported for tests)
│   │   └── server.js                 # HTTP bootstrap & graceful shutdown
│   ├── tests/
│   │   └── incident.api.test.js      # API & database integration tests
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── incidentApi.js        # Centralized fetch client
│   │   ├── components/
│   │   │   ├── ConfirmDialog.jsx     # Accessible delete confirmation dialog
│   │   │   ├── FilterBar.jsx         # Search, filter & sort controls
│   │   │   ├── Header.jsx            # Brand bar, live DB pill & CTA
│   │   │   ├── IncidentDetail.jsx    # Side drawer: status, timeline, tasks, MD export
│   │   │   ├── IncidentList.jsx      # Incident queue table & pagination
│   │   │   ├── IncidentModal.jsx     # Create / edit form with inline validation
│   │   │   ├── StatsOverview.jsx     # KPI cards & breakdowns
│   │   │   └── Toast.jsx             # Toast notifications
│   │   ├── utils/
│   │   │   ├── formatters.js         # Duration, dates & badge helpers
│   │   │   └── postmortem.js         # Markdown postmortem builder & download
│   │   ├── App.jsx                   # Root state & workflow orchestration
│   │   ├── index.css                 # Responsive design system styles
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── .gitignore
├── package.json                      # Root convenience scripts
└── README.md
```

---

## API Reference

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service health and live MongoDB connection state |
| `GET` | `/api/incidents` | List incidents (`search`, `status` incl. `active`, `severity`, `environment`, `service`, `sort`, `page`, `limit`) |
| `GET` | `/api/incidents/stats` | Aggregated KPIs, severity/status counts, avg MTTR, top services, open tasks |
| `GET` | `/api/incidents/:id` | Fetch a single incident with timeline and action items |
| `POST` | `/api/incidents` | Create a new incident (auto-adds `created` timeline entry) |
| `PATCH` | `/api/incidents/:id` | Update incident fields or status (auto-manages `resolvedAt` & timeline logs) |
| `DELETE` | `/api/incidents/:id` | Delete an incident permanently |
| `POST` | `/api/incidents/:id/timeline` | Append an investigation note to the timeline |
| `POST` | `/api/incidents/:id/action-items` | Add a follow-up action item |
| `PATCH` | `/api/incidents/:id/action-items/:itemId` | Toggle action item completion |
| `DELETE` | `/api/incidents/:id/action-items/:itemId` | Remove an action item |

---

## Setup & Installation

### Prerequisites

- **Node.js** `>= 20.0.0` (tested on Node `v24.15.0`)
- **npm** `>= 10`
- **MongoDB** — Local MongoDB Community Server **or** a free MongoDB Atlas cluster *(optional if using the built-in in-memory demo mode below)*

### 1. Clone the Repository

```bash
git clone https://github.com/shetty-vaishnavi/Frigga-software_developer.git
cd Frigga-software_developer
```

### 2. Install Dependencies

```bash
npm run install:all
```

Or install each package manually:

```bash
npm install --prefix backend
npm install --prefix frontend
```

### 3. Configure Environment Variables

Copy the example environment files:

```bash
# Windows PowerShell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

Update `backend/.env` with your MongoDB URI (local or Atlas):

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/cloudpulse
CLIENT_ORIGIN=http://localhost:5173
```

---

## Running the Application

### Option A: With MongoDB (Local or Atlas)

1. Load sample DevOps incidents (optional, idempotent):
   ```bash
   npm run seed
   ```
   *(Pass `-- --reset` to wipe existing incidents and re-seed: `npm run seed --prefix backend -- --reset`)*

2. Start the backend API (Terminal 1):
   ```bash
   npm run dev:backend
   ```

3. Start the React frontend (Terminal 2):
   ```bash
   npm run dev:frontend
   ```

4. Open **http://localhost:5173** in your browser. The API runs at **http://localhost:5000**.

### Option B: Zero-Setup Demo Mode (In-Memory MongoDB)

If MongoDB is not installed locally, you can boot the API with an ephemeral MongoDB instance pre-loaded with realistic sample incidents:

```bash
# Terminal 1
npm run dev:backend:memory

# Terminal 2
npm run dev:frontend
```

*(Note: Data created in in-memory mode resets whenever the backend restarts.)*

---

## Testing & Verification

### Automated API & Database Integration Tests

The test suite runs against an isolated `mongodb-memory-server` database via Node's built-in test runner and Supertest:

```bash
npm test
```

Test coverage includes:
- `/api/health` readiness check
- Incident creation, `severityRank` computation, and initial timeline generation
- Validation errors (short fields, invalid enums, malformed ObjectIds, unknown routes)
- Filtering, regex-safe search (special characters like parentheses), sorting by severity, and pagination
- Status lifecycle transitions (`Open` → `Resolved` sets `resolvedAt` & `durationMinutes`; reopening clears `resolvedAt`)
- Timeline note creation and full action-item CRUD (add, toggle, delete)
- MongoDB `$facet` stats aggregation accuracy (open count, `SEV-1` active, MTTR, top services, pending action items)

### Production Build Check

```bash
npm run build
```

---

## Screenshots & Demo

> **Before submitting:** Start the app in demo mode, capture 2–3 screenshots into `docs/screenshots/`, and embed them below (or add a Loom/YouTube walkthrough link).

- Dashboard Overview: `docs/screenshots/dashboard.png` *(add screenshot)*
- Incident Detail Drawer & Timeline: `docs/screenshots/detail-drawer.png` *(add screenshot)*
- Report New Incident Modal: `docs/screenshots/report-modal.png` *(add screenshot)*
- Live Demo / Walkthrough Video: `<add link if deployed or recorded>`

---

## AI Development Experience (Code0 VS Code Extension)

> **Action required before submission:** Install [Code0 on the VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=frigga.code0) and use it directly on **3–5 real tasks** in this repository. Replace the placeholders below with your **actual** observations, prompts, independent checks, and final outcomes.

Suggested tasks to inspect, improve, or test using Code0 in VS Code:

| # | Development Task | How Code0 Helped | What I Independently Verified | Final Outcome |
| --- | --- | --- | --- | --- |
| 1 | *[e.g., Codebase walkthrough & architecture review of `backend/src/controllers/incidentController.js`]* | *[Document what Code0 explained or suggested]* | *[Document how you checked the `$facet` pipeline / route order / query behavior]* | *[Document final change or takeaway]* |
| 2 | *[e.g., Input validation & edge-case review in `backend/src/middleware/validate.js`]* | *[Document Code0 suggestion]* | *[Document test cases you ran via `npm test` or curl]* | *[Document final outcome]* |
| 3 | *[e.g., React component refactor or accessibility review of `IncidentDetail.jsx`]* | *[Document Code0 suggestion]* | *[Document browser checks you performed]* | *[Document final outcome]* |
| 4 | *[e.g., Writing an additional test case in `backend/tests/incident.api.test.js`]* | *[Document Code0 assistance]* | *[Document test output you observed]* | *[Document final outcome]* |

---

## Known Limitations & Future Improvements

- **No Authentication / RBAC:** Intentionally scoped out so evaluators can inspect all workflows immediately. Next step: JWT authentication with role-based access (`admin`, `on-call`, `viewer`).
- **Real-Time Updates:** Currently refreshes on user actions and manual refresh; adding WebSockets (`socket.io`) or Server-Sent Events (SSE) would push live updates across concurrent responders.
- **No Alert Webhook Ingestion:** Incidents are created manually via the UI/API; a future endpoint could ingest webhooks from Prometheus Alertmanager, Grafana, or GitHub Actions.
- **No Frontend Component Tests Yet:** Automated tests currently cover the backend API and MongoDB layer; adding Vitest + React Testing Library tests for modal validation and drawer flows is the next testing milestone.
- **Single-Collection Embedding:** Timeline events and action items are embedded inside each `Incident` document for fast atomic reads/writes. For very large enterprise incidents with thousands of log entries, moving timeline entries to a dedicated collection would be preferable.

---

## Author

**Sagala Shree Vaishnavi** — Software Developer Intern Assessment Submission for **Frigga Cloud Labs**
