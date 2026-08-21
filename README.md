# Port AI Control Tower

## AI-Powered Port Operations Command Center
**Challenge 17 — Intelligent Port Logistics & Cargo Coordination Platform**

> *"An Agentic AI Control Tower that predicts port disruptions, coordinates specialized AI agents across vessels, cargo, customs and trucks, and recommends optimized actions before congestion becomes a bottleneck."*

---

## Architecture





```
PORT OPERATORS
      │
      ▼
AI CONTROL TOWER UI (React)
      │
      ▼
AGENT ORCHESTRATOR (Express API)
      │
 ┌────┼────┬────────────┐
 ▼    ▼    ▼            ▼
VESSEL  CARGO  CUSTOMS  TRUCK
AGENT   AGENT  AGENT    AGENT
 └────┬────┴────────────┘
      ▼
CONTROL AGENT → HUMAN APPROVAL → SIMULATION → UPDATED PORT STATE
      │
      ▼
 IBM GRANITE (watsonx.ai)
```

**AI Mode:** `demo` (default) uses deterministic responses. Set `AI_MODE=live` with IBM credentials to use real IBM Granite.

---

## Quick Start

### Prerequisites
- Node.js 18+
- npm 9+

### 1. Install dependencies

```bash
cd port-ai-control-tower/backend
npm install

cd ../frontend
npm install
```

### 2. Configure environment

```bash
cd backend
cp .env.example .env
# Edit .env — for demo mode, no IBM credentials needed
# Set AI_MODE=demo to run fully offline
```

### 3. Start backend

```bash
cd backend
npm start
# Server: http://localhost:4000
# Health: http://localhost:4000/health
```

### 4. Start frontend

```bash
cd frontend
npm start
# App: http://localhost:3000
```

---

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `PORT` | Backend port | `4000` |
| `AI_MODE` | `demo` or `live` | `demo` |
| `IBM_WATSONX_API_KEY` | IBM Cloud API key | — |
| `IBM_WATSONX_PROJECT_ID` | watsonx.ai project ID | — |
| `IBM_WATSONX_URL` | watsonx.ai endpoint | `https://us-south.ml.cloud.ibm.com` |
| `IBM_GRANITE_MODEL_ID` | Granite model ID | `ibm/granite-13b-chat-v2` |

---

## IBM Technology Integration

| IBM Technology | Where Used |
|---|---|
| **IBM Granite 13B** | Agent reasoning, NL explanations, operational summaries, assistant chat |
| **IBM watsonx.ai** | LLM inference endpoint |
| **IBM Cloud** | Deployment target (see deployment section) |
| **IBM Bob** | Development environment |

### Granite Integration Points
1. **Vessel Agent** — reasoning about berth conflicts and vessel priorities
2. **Cargo Agent** — cargo flow analysis and yard congestion explanation
3. **Customs Agent** — document readiness analysis
4. **Truck Agent** — gate congestion reasoning and rescheduling
5. **Control Agent** — cross-domain coordination and incident summaries
6. **Natural Language Assistant** — free-form operational queries

---

## AI Agents

### Agent 1: Vessel Scheduling Agent
- Monitors vessel ETAs and detects delays
- Analyzes berth conflicts
- Generates berth reallocation recommendations
- Explains reasoning in human-readable language

### Agent 2: Cargo Planning Agent
- Analyzes yard utilization by zone
- Identifies cargo affected by vessel delays
- Recommends priority handling sequences
- Flags blocked and partial-readiness cargo

### Agent 3: Customs Documentation Agent
- Tracks documentation status per cargo
- Identifies missing/incomplete documents
- Calculates estimated resolution time
- Recommends corrective actions

### Agent 4: Truck Routing Agent
- Analyzes gate utilization per gate
- Identifies trucks with cargo readiness conflicts
- Recommends appointment rescheduling
- Predicts gate congestion peaks

### Agent 5: Control Agent (Orchestrator)
- Coordinates all 4 agents on a single incident
- Builds cascading impact chain
- Computes port-wide congestion score
- Generates unified human-approval recommendation

---

## Hackathon Demo Flow (5-7 minutes)

### Step 1: Show Normal Operations
Navigate to **Control Tower** — show live KPI cards, berth status, port flow.

### Step 2: Trigger the Demo Event
Click **"▶ Trigger Delay Event"** on the Control Tower dashboard.
This simulates: **MV Gujarat Star ETA delayed by +2 hours.**

### Step 3: Watch Agents React
The system automatically:
1. Detects schedule disruption
2. Vessel Agent identifies berth conflict at Berth Alpha
3. Cargo Agent identifies 4 affected cargo units
4. Customs Agent checks documentation readiness
5. Truck Agent identifies 6 appointment conflicts
6. Control Agent generates coordinated recommendation

### Step 4: Show Cascading Impact
Scroll to the **Cascading Impact Chain** — shows vessel delay → berth conflict → cargo delay → truck conflict → gate congestion.

### Step 5: Review AI Recommendation
Expand the recommendation card — show "Why?" with confidence score, agent contributions, expected impact.

### Step 6: Run What-if Simulation
Navigate to **⚡ What-if Simulator** — run the +120 min delay scenario with interventions. Show Before vs After chart.

### Step 7: Approve Recommendation
Return to Control Tower. Click **✓ Approve** on the recommendation. KPIs update.

### Step 8: Show AI Assistant
Open **🤖 AI Assistant** — ask: *"What cargo will be affected if V-101 is delayed by 2 hours?"*

---

## API Reference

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
| `/api/recommendations/:id/approve` | POST | Approve recommendation |
| `/api/recommendations/:id/reject` | POST | Reject recommendation |
| `/api/agents/run/vessel` | POST | Run Vessel Agent |
| `/api/agents/run/cargo` | POST | Run Cargo Agent |
| `/api/agents/run/customs` | POST | Run Customs Agent |
| `/api/agents/run/truck` | POST | Run Truck Agent |
| `/api/agents/run/orchestrate` | POST | Run full orchestration |
| `/api/simulate` | POST | Run what-if simulation |
| `/api/assistant/chat` | POST | Natural language query |
| `/api/demo/trigger-delay` | POST | Trigger demo scenario |
| `/api/reset` | POST | Reset to seed data |

---

## IBM Cloud Deployment

### Option A: IBM Code Engine (Recommended)

```bash
# Build Docker images
docker build -t port-ai-backend ./backend
docker build -t port-ai-frontend ./frontend

# Push to IBM Container Registry
ibmcloud cr push us.icr.io/<namespace>/port-ai-backend
ibmcloud cr push us.icr.io/<namespace>/port-ai-frontend

# Deploy on Code Engine
ibmcloud ce application create --name port-ai-backend --image us.icr.io/<namespace>/port-ai-backend --env AI_MODE=live --env IBM_WATSONX_API_KEY=... --env IBM_WATSONX_PROJECT_ID=...
ibmcloud ce application create --name port-ai-frontend --image us.icr.io/<namespace>/port-ai-frontend
```

### Option B: IBM Kubernetes Service
Standard Kubernetes deployment — create Deployment and Service manifests using the Docker images above.

---

## Project Structure

```
port-ai-control-tower/
├── backend/
│   ├── src/
│   │   ├── agents/
│   │   │   ├── vesselAgent.js      # Agent 1: Vessel Scheduling
│   │   │   ├── cargoAgent.js       # Agent 2: Cargo Planning
│   │   │   ├── customsAgent.js     # Agent 3: Customs Documentation
│   │   │   ├── truckAgent.js       # Agent 4: Truck Routing
│   │   │   └── controlAgent.js     # Agent 5: Orchestrator/Control
│   │   ├── data/
│   │   │   └── seedData.js         # Deterministic synthetic data
│   │   ├── routes/
│   │   │   └── api.js              # All REST endpoints
│   │   ├── services/
│   │   │   ├── granite.js          # IBM Granite integration + demo fallback
│   │   │   └── simulation.js       # What-if simulation engine
│   │   ├── store.js                # In-memory state
│   │   └── server.js               # Express entry point
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── UI.js               # Shared design components
│   │   │   └── Assistant.js        # IBM Granite NL Assistant
│   │   ├── pages/
│   │   │   ├── ControlTower.js     # Main dashboard
│   │   │   ├── VesselsBerths.js    # Vessel & berth management
│   │   │   ├── CargoYard.js        # Cargo & yard management
│   │   │   ├── TrucksGates.js      # Truck & gate management
│   │   │   ├── CustomsDocs.js      # Customs documentation
│   │   │   ├── AIAgents.js         # Agent control panel
│   │   │   ├── WhatIfSimulator.js  # Scenario simulation
│   │   │   ├── AlertsPage.js       # Alert center
│   │   │   └── Analytics.js        # Historical analytics
│   │   ├── services/
│   │   │   └── api.js              # API client
│   │   ├── App.js                  # Router + layout
│   │   └── index.js
│   └── package.json
└── README.md
```

---

## Known Limitations (MVP Scope)

1. **In-memory state** — resets on server restart. For production, replace with PostgreSQL or MongoDB.
2. **Synthetic data** — all port data is deterministic demo data. Real port integration requires AIS feeds, TOS (Terminal Operating System) APIs.
3. **Mock AI fallback** — `AI_MODE=demo` uses hardcoded responses. Live IBM Granite is available with valid credentials.
4. **No real-time AIS** — vessel ETAs are static in demo mode. Production would integrate with maritime AIS APIs.
5. **Single user** — no session management or concurrent user conflict resolution.
6. **No persistent audit log** — logs are in-memory only.

---

## Future Improvements

- PostgreSQL integration for persistent state
- Real-time AIS vessel tracking integration
- IBM Event Streams (Kafka) for event-driven agent triggers
- Role-based access control with IBM Security Verify
- IBM Watson OpenScale for AI model monitoring
- Historical ML model for congestion prediction
- Document OCR using IBM Watson Discovery
- Slack/email notifications for critical alerts
- Mobile-responsive design

---

## Key Differentiators

✅ **True multi-agent coordination** — agents share context through orchestrator, not independent chatbots  
✅ **Predictive congestion scoring** — weighted factor model, not reactive-only  
✅ **Cascading impact visualization** — shows cross-domain disruption propagation  
✅ **Human-in-the-loop** — every recommendation requires operator approval  
✅ **Explainable AI** — every recommendation shows Why?, confidence, and expected impact  
✅ **What-if simulation** — Before vs After optimization comparison  
✅ **IBM Granite integration** — NL reasoning, not just UI over static data  
✅ **Demo-first** — single button triggers complete 7-step demo scenario  
✅ **Fallback mode** — fully demonstrable without IBM credentials  
