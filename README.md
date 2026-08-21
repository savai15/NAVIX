# NAVIX — Port AI Control Tower

> **An Agentic AI Control Tower that predicts port disruptions, coordinates specialized AI agents across vessels, cargo, customs and trucks, and recommends optimized actions before congestion becomes a bottleneck.**

**Challenge 17 — Intelligent Port Logistics & Cargo Coordination Platform**

---

## Live Preview

```
http://localhost:4000          → Landing page
http://localhost:4000/login    → Operator login
http://localhost:4000/dashboard → Control Tower dashboard
```

Default credentials: `operator@navix.gov` / `navix123`

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│  PORT OPERATORS                                     │
│  (Browser — Static HTML + Three.js + Tailwind)      │
└────────────────────────┬────────────────────────────┘
                         │  REST API + SSE
┌────────────────────────▼────────────────────────────┐
│  EXPRESS BACKEND (port 4000)                        │
│  ├── Static file server (frontend/public/)          │
│  ├── Auth (SQLite via sql.js WASM)                  │
│  ├── REST API + Server-Sent Events                  │
│  └── Agent Orchestrator                             │
│       ├── Vessel Agent                              │
│       ├── Cargo Agent                               │
│       ├── Customs Agent                             │
│       ├── Truck Agent                               │
│       └── Control Agent (coordinator)               │
└────────────────────────┬────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────┐
│  IBM GRANITE (watsonx.ai)                           │
│  meta-llama/llama-3-3-70b-instruct                  │
│  NL reasoning, explanations, assistant chat         │
└─────────────────────────────────────────────────────┘
```

---

## Quick Start

```bash
# 1. Clone and install
git clone https://github.com/savai15/NAVIX.git
cd NAVIX
cd backend && npm install

# 2. Start (Windows)
start.bat

# 3. Start (Mac/Linux)
cd backend && node src/server.js
```

Server runs at **http://localhost:4000** — open in browser.

No separate frontend build needed. Everything is served from `frontend/public/`.

---

## Pages

| Page | URL | Description |
|---|---|---|
| **Landing** | `/` | Hero page with Three.js sphere, feature grid, stats |
| **Login** | `/login.html` | Operator authentication with JWT |
| **Dashboard** | `/dashboard.html` | Main control tower — KPIs, alerts, AI chat, Three.js mesh |
| **Vessels & Berth** | `/vessels.html` | Vessel scheduling, berth allocation, port schematic SVG |
| **Cargo & Yard** | `/cargo.html` | Cargo tracking, yard zones, documentation status |
| **Truck & Gate** | `/trucks.html` | Truck routing, gate utilization, congestion forecast |
| **Customs & Docs** | `/customs.html` | Documentation audit, compliance status |
| **Alerts** | `/alerts.html` | Real-time alert feed with severity filtering |
| **AI Agents** | `/agents.html` | Agent status, individual agent execution |
| **What-if Simulator** | `/simulator.html` | Scenario library, before/after comparison |
| **Analytics** | `/analytics.html` | Historical charts, trend analysis |

---

## AI Agents

| Agent | Domain | What It Does |
|---|---|---|
| **Vessel Agent** | Scheduling | Berth conflict detection, ETA risk scoring, reallocation |
| **Cargo Agent** | Planning | Yard utilization, affected cargo identification, priority sequencing |
| **Customs Agent** | Documentation | Document readiness, missing items, resolution time estimates |
| **Truck Agent** | Routing | Gate congestion prediction, appointment rescheduling |
| **Control Agent** | Orchestrator | Cross-domain coordination, cascading impact chains, unified recommendations |

Each agent returns structured analysis + NL explanation powered by IBM Granite.

---

## Visual Design — Cybernetic Industrial Theme

Built with **21st.dev** component patterns:

| Component | Source | Used For |
|---|---|---|
| Glowing Card | #5328 | KPI cards with ray sweep + border pulse |
| HUD Status Badge | #2549 | LIVE indicators with scan line animation |
| Animated Counter | #1844 | KPI number count-up with flash |
| Liquid Progress | #20005 | Berth/gate utilization bars with shimmer |
| Proximity Hover Table | #10378 | Data table rows with radial glow tracking |
| Chat Enhancements | #9935 | Typing dots, message slide-in animations |
| Cybernetic Grid | #5983 | Background grid with mouse-reactive ripple |
| Geometric Orb | #18487 | Three.js wireframe sphere enhancement |

**Interactive effects** (via `enhancements.js`):
- Staggered entrance animations on page load
- Mouse-tracking glow on KPI cards
- Table row proximity hover with radial gradient
- Button click feedback + shimmer sweep
- Status badge pulse on CRITICAL/HIGH
- Custom scrollbars, focus states, tooltips
- Three.js 3D mesh sphere on dashboard

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Static HTML + Tailwind CDN + Three.js + Material Symbols |
| Backend | Express.js (Node.js) |
| Auth | SQLite via sql.js (WASM) + bcryptjs + JWT |
| AI | IBM watsonx.ai (Granite / Llama 3.3 70B) |
| Design | Cybernetic Industrial theme (custom CSS) |
| Components | 21st.dev community patterns |

---

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `PORT` | Backend port | `4000` |
| `AI_MODE` | `demo` or `live` | `live` |
| `IBM_WATSONX_API_KEY` | IBM Cloud API key | — |
| `IBM_WATSONX_PROJECT_ID` | watsonx.ai project ID | — |
| `IBM_WATSONX_URL` | watsonx.ai endpoint | `https://us-south.ml.cloud.ibm.com` |
| `IBM_GRANITE_MODEL_ID` | Model ID | `meta-llama/llama-3-3-70b-instruct` |

Set `AI_MODE=demo` to run fully offline with deterministic responses.

---

## API Reference

### Data Endpoints
| Endpoint | Method | Description |
|---|---|---|
| `/api/kpis` | GET | Port KPI summary |
| `/api/congestion` | GET | Congestion score with breakdown |
| `/api/vessels` | GET | All vessels |
| `/api/berths` | GET | All berths |
| `/api/cargo` | GET | All cargo |
| `/api/trucks` | GET | All trucks |
| `/api/gates` | GET | Gate status |
| `/api/alerts` | GET | Active alerts |
| `/api/recommendations` | GET | AI recommendations |

### Agent Endpoints
| Endpoint | Method | Description |
|---|---|---|
| `/api/agent/vessel` | POST | Run Vessel Agent |
| `/api/agent/cargo` | POST | Run Cargo Agent |
| `/api/agent/customs` | POST | Run Customs Agent |
| `/api/agent/truck` | POST | Run Truck Agent |
| `/api/orchestrate` | POST | Run full orchestration |
| `/api/chat` | POST | Natural language assistant |

### Control Endpoints
| Endpoint | Method | Description |
|---|---|---|
| `/api/recommendations/:id/approve` | POST | Approve recommendation |
| `/api/recommendations/:id/reject` | POST | Reject recommendation |
| `/api/simulation` | POST | Run what-if simulation |
| `/api/acknowledge/:id` | POST | Acknowledge alert |
| `/api/stream` | GET | SSE live event stream |

---

## Project Structure

```
NAVIX/
├── backend/
│   ├── src/
│   │   ├── agents/           # AI agent implementations
│   │   │   ├── vesselAgent.js
│   │   │   ├── cargoAgent.js
│   │   │   ├── customsAgent.js
│   │   │   ├── truckAgent.js
│   │   │   └── controlAgent.js
│   │   ├── routes/
│   │   │   └── api.js        # All REST endpoints
│   │   ├── services/
│   │   │   ├── granite.js    # IBM Granite integration + fallback
│   │   │   └── simulation.js # What-if engine
│   │   ├── data/
│   │   │   └── seedData.js   # Synthetic port data
│   │   ├── auth.js           # SQLite auth (sql.js WASM)
│   │   ├── events.js         # EventEmitter bus
│   │   ├── persistence.js    # JSON file persistence
│   │   ├── store.js          # In-memory state
│   │   └── server.js         # Express entry point
│   ├── data/                 # SQLite DB + state JSON
│   ├── .env                  # IBM credentials
│   └── package.json
├── frontend/
│   └── public/               # Static HTML served by Express
│       ├── theme.css         # Cybernetic Industrial theme (840+ lines)
│       ├── enhancements.js   # Shared interactive effects
│       ├── dashboard.html    # Main control tower
│       ├── landing.html      # Hero page
│       ├── login.html        # Operator auth
│       ├── vessels.html      # Vessel scheduling
│       ├── cargo.html        # Cargo tracking
│       ├── trucks.html       # Truck routing
│       ├── customs.html      # Documentation
│       ├── alerts.html       # Alert center
│       ├── agents.html       # AI agent panel
│       ├── simulator.html    # What-if scenarios
│       └── analytics.html    # Historical charts
├── pull_components.py        # 21st.dev component fetcher
├── NAVIX_Project.pptx        # Project presentation
├── problem_statement.pdf     # Hackathon problem statement
├── start.bat                 # One-click start (Windows)
└── README.md
```

---

## Demo Flow (5 minutes)

1. **Show landing page** — Hero with Three.js sphere, live stats
2. **Login** — Authenticate as operator
3. **Dashboard** — Live KPIs, alerts, port status
4. **Trigger incident** — Click "Run Orchestration" on any agent page
5. **Watch cascade** — Agent results show cross-domain impact
6. **AI Chat** — Ask "What cargo is affected by V-101 delay?"
7. **Simulator** — Run before/after scenario comparison
8. **Approve recommendation** — Human-in-the-loop decision

---

## Hackathon Submission

- **Challenge**: 17 — Intelligent Port Logistics & Cargo Coordination Platform
- **Team**: NAVIX
- **Presentation**: `NAVIX_Project.pptx`
- **Problem Statement**: `problem_statement.pdf`

---

## License

Built for IBM Hackathon. All rights reserved.
