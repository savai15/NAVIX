const express = require('express');
const router = express.Router();
const { register, login, authMiddleware } = require('../auth');
const { state, reset, markDirty } = require('../store');
const { orchestrateIncident, computeCongestionScore, getPortKPIs } = require('../agents/controlAgent');
const { analyzeVesselSchedule } = require('../agents/vesselAgent');
const { analyzeCargoPlanning } = require('../agents/cargoAgent');
const { analyzeDocumentation } = require('../agents/customsAgent');
const { analyzeTruckRouting } = require('../agents/truckAgent');
const { runSimulation } = require('../services/simulation');
const { callGranite, getCallLog, getGraniteMeta } = require('../services/granite');
const { emitEvent } = require('../events');
const { v4: uuidv4 } = require('uuid');

// ─── Auth Enforcement ─────────────────────────────────────────────────────────
// All routes require a valid Bearer token EXCEPT the public allow-list below.
const PUBLIC_PATHS = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/me',          // protected again by its own authMiddleware
  '/stream',           // SSE live feed (EventSource cannot send auth headers)
  '/export/agent-logs',// read-only CSV downloads (navigated to directly)
  '/export/audit',
  '/export/state',
  '/incident-report',  // read-only printable report
]);
router.use((req, res, next) => {
  if (PUBLIC_PATHS.has(req.path)) return next();
  return authMiddleware(req, res, next);
});

// ─── Auth Routes ─────────────────────────────────────────────────────────────
router.post('/auth/register', (req, res) => {
  try {
    const { email, password, name } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    const result = register(email, password, name);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/auth/login', (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    const result = login(email, password);
    res.json(result);
  } catch (err) {
    res.status(401).json({ error: err.message });
  }
});

router.get('/auth/me', authMiddleware, (req, res) => {
  const user = state.users?.find(u => u.id === req.user.id) || { id: req.user.id, email: req.user.email, role: req.user.role };
  res.json({ user });
});

// ─── SSE Live Stream ─────────────────────────────────────────────────────────
router.get('/stream', (req, res) => {
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.flushHeaders();
  const send = (e) => { try { res.write(`data: ${JSON.stringify(e)}\n\n`); } catch (_) { /* client gone */ } };
  // Initial snapshot
  send({ type: 'snapshot', data: { kpis: getPortKPIs(), alerts: state.alerts, recommendations: state.recommendations } });
  const unsub = emitEvent.__bus ? null : null; // placeholder
  const handler = (e) => send(e);
  const { bus } = require('../events');
  bus.on('event', handler);
  req.on('close', () => bus.off('event', handler));
});

// ─── KPIs ────────────────────────────────────────────────────────────────────
router.get('/kpis', (req, res) => res.json(getPortKPIs()));
router.get('/congestion', (req, res) => res.json(computeCongestionScore()));
router.get('/kpi-history', (req, res) => res.json(state.kpiHistory));

// ─── Vessels ─────────────────────────────────────────────────────────────────
router.get('/vessels', (req, res) => res.json(state.vessels));
router.get('/vessels/:id', (req, res) => {
  const v = state.vessels.find(v => v.vessel_id === req.params.id);
  if (!v) return res.status(404).json({ error: 'Vessel not found' });
  res.json(v);
});
router.patch('/vessels/:id', (req, res) => {
  const idx = state.vessels.findIndex(v => v.vessel_id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Vessel not found' });
  Object.assign(state.vessels[idx], req.body);
  state.auditLog.push({ action: 'VESSEL_UPDATE', id: req.params.id, changes: req.body, timestamp: new Date().toISOString() });
  markDirty(); emitEvent('state_change', { entity: 'vessel', id: req.params.id });
  res.json(state.vessels[idx]);
});

// ─── Berths ───────────────────────────────────────────────────────────────────
router.get('/berths', (req, res) => res.json(state.berths));

// ─── Cargo ────────────────────────────────────────────────────────────────────
router.get('/cargo', (req, res) => res.json(state.cargo));
router.patch('/cargo/:id', (req, res) => {
  const idx = state.cargo.findIndex(c => c.cargo_id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Cargo not found' });
  Object.assign(state.cargo[idx], req.body);
  markDirty(); emitEvent('state_change', { entity: 'cargo', id: req.params.id });
  res.json(state.cargo[idx]);
});

// ─── Trucks ───────────────────────────────────────────────────────────────────
router.get('/trucks', (req, res) => res.json(state.trucks));
router.patch('/trucks/:id', (req, res) => {
  const idx = state.trucks.findIndex(t => t.truck_id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Truck not found' });
  Object.assign(state.trucks[idx], req.body);
  markDirty(); emitEvent('state_change', { entity: 'truck', id: req.params.id });
  res.json(state.trucks[idx]);
});

// ─── Gates ────────────────────────────────────────────────────────────────────
router.get('/gates', (req, res) => res.json(state.gates));

// ─── Documents ────────────────────────────────────────────────────────────────
router.get('/documents', (req, res) => res.json(state.documents));
router.post('/documents/upload', (req, res) => {
  const { cargo_id, doc_type, content } = req.body;
  const existing = state.documents.find(d => d.cargo_id === cargo_id && d.doc_type === doc_type);
  if (existing) {
    existing.status = 'VERIFIED';
    existing.missing_fields = [];
    existing.verified_at = new Date().toISOString();
  } else {
    state.documents.push({ doc_id: `D-${uuidv4().slice(0, 4).toUpperCase()}`, cargo_id, doc_type, status: 'VERIFIED', missing_fields: [], verified_at: new Date().toISOString() });
  }
  const c = state.cargo.find(c => c.cargo_id === cargo_id);
  if (c) { c.customs_status = 'CLEARED'; c.readiness = 'READY'; }
  state.auditLog.push({ action: 'DOCUMENT_UPLOADED', id: cargo_id, doc_type, timestamp: new Date().toISOString() });
  markDirty(); emitEvent('document_verified', { cargo_id, doc_type });
  res.json({ success: true, message: `Document ${doc_type} for ${cargo_id} uploaded and verified.` });
});

// ─── Alerts ───────────────────────────────────────────────────────────────────
router.get('/alerts', (req, res) => res.json(state.alerts));
router.patch('/alerts/:id/acknowledge', (req, res) => {
  const alert = state.alerts.find(a => a.alert_id === req.params.id);
  if (!alert) return res.status(404).json({ error: 'Alert not found' });
  alert.acknowledged = true;
  emitEvent('alert_acknowledged', { alert_id: req.params.id });
  res.json(alert);
});

// ─── Recommendations ─────────────────────────────────────────────────────────
router.get('/recommendations', (req, res) => res.json(state.recommendations));
router.post('/recommendations/:id/approve', (req, res) => {
  const rec = state.recommendations.find(r => r.rec_id === req.params.id);
  if (!rec) return res.status(404).json({ error: 'Recommendation not found' });
  rec.status = 'APPROVED';
  rec.approved_at = new Date().toISOString();
  rec.approved_by = req.body.user || 'Port Manager';
  applyRecommendation(rec);
  state.auditLog.push({ action: 'RECOMMENDATION_APPROVED', id: rec.rec_id, approved_by: rec.approved_by, timestamp: rec.approved_at });
  markDirty(); emitEvent('recommendation', { action: 'approved', rec_id: rec.rec_id });
  res.json({ success: true, recommendation: rec, updated_kpis: getPortKPIs() });
});
router.post('/recommendations/:id/reject', (req, res) => {
  const rec = state.recommendations.find(r => r.rec_id === req.params.id);
  if (!rec) return res.status(404).json({ error: 'Recommendation not found' });
  rec.status = 'REJECTED';
  rec.rejected_at = new Date().toISOString();
  rec.rejected_by = req.body.user || 'Port Manager';
  state.auditLog.push({ action: 'RECOMMENDATION_REJECTED', id: rec.rec_id, timestamp: rec.rejected_at });
  markDirty(); emitEvent('recommendation', { action: 'rejected', rec_id: rec.rec_id });
  res.json({ success: true, recommendation: rec });
});

function applyRecommendation(rec) {
  if (rec.type === 'BERTH_REALLOCATION') {
    const vessel = state.vessels.find(v => v.vessel_id === rec.affected_entities.vessels[0]);
    const oldBerth = state.berths.find(b => b.berth_id === rec.affected_entities.berths[0]);
    const newBerth = state.berths.find(b => b.berth_id === rec.affected_entities.berths[1]);
    if (vessel && newBerth) {
      vessel.berth = newBerth.berth_id;
      if (oldBerth) { oldBerth.current_vessel = null; oldBerth.occupancy = Math.max(0, oldBerth.occupancy - 0.3); oldBerth.status = 'AVAILABLE'; }
      newBerth.current_vessel = vessel.vessel_id; newBerth.occupancy = Math.min(0.95, newBerth.occupancy + 0.3); newBerth.status = 'OCCUPIED';
    }
    // Update related alerts
    state.alerts.filter(a => a.type === 'BERTH_CONFLICT').forEach(a => { a.acknowledged = true; });
  }
}

// ─── Agent Endpoints ──────────────────────────────────────────────────────────
router.get('/agents/logs', (req, res) => res.json(state.agentLogs.slice(-50)));
router.post('/agents/run/vessel', (req, res) => { const r = analyzeVesselSchedule(req.body?.vessel_id); emitEvent('agent_log', { agent: 'VESSEL_AGENT' }); res.json(r); });
router.post('/agents/run/cargo', (req, res) => { const r = analyzeCargoPlanning(req.body?.vessel_ids || []); emitEvent('agent_log', { agent: 'CARGO_AGENT' }); res.json(r); });
router.post('/agents/run/customs', (req, res) => { const r = analyzeDocumentation(req.body?.cargo_ids); emitEvent('agent_log', { agent: 'CUSTOMS_AGENT' }); res.json(r); });
router.post('/agents/run/truck', (req, res) => { const r = analyzeTruckRouting(req.body?.cargo_ids || []); emitEvent('agent_log', { agent: 'TRUCK_AGENT' }); res.json(r); });
router.post('/agents/run/orchestrate', (req, res) => { const r = orchestrateIncident(req.body?.vessel_id || 'V-101'); emitEvent('agent_log', { agent: 'CONTROL_AGENT' }); res.json(r); });

// ─── Simulation ────────────────────────────────────────────────────────────────
router.post('/simulate', (req, res) => {
  const { vessel_id, delay_minutes, intervention } = req.body;
  if (!vessel_id || delay_minutes === undefined) return res.status(400).json({ error: 'vessel_id and delay_minutes required' });
  res.json(runSimulation({ vessel_id, delay_minutes, intervention: intervention || [] }));
});

// ─── Natural Language Assistant ───────────────────────────────────────────────
router.post('/assistant/chat', async (req, res) => {
  const { message, agent } = req.body;
  if (!message) return res.status(400).json({ error: 'message required' });
  const systemPrompt = buildAssistantSystemPrompt(agent);
  const response = await callGranite(systemPrompt, message);
  state.agentLogs.push({ agent: 'GRANITE_ASSISTANT', timestamp: new Date().toISOString(), query: message.slice(0, 80), status: 'RESPONDED' });
  res.json({ response, agent: agent || 'CONTROL_AGENT', mode: process.env.AI_MODE || 'demo' });
});

function buildAssistantSystemPrompt(agent) {
  const kpis = getPortKPIs();
  const activeAlerts = state.alerts.filter(a => !a.acknowledged).length;
  const base = `You are the AI Port Operations Control Tower assistant powered by IBM Granite. You have real-time access to port operational data. Current port status: ${JSON.stringify(kpis)}. Active alerts: ${activeAlerts}. Pending recommendations: ${state.recommendations.filter(r => r.status === 'PENDING').length}.`;
  return base;
}

// ─── Scenario Library ─────────────────────────────────────────────────────────
const SCENARIOS = {
  vessel_delay: { name: 'Vessel Delay', icon: '⚓', description: 'MV Gujarat Star ETA delayed by +2 hours', color: '#f87171',
    apply: () => {
      const v = state.vessels.find(v => v.vessel_id === 'V-101'); if (v) v.delay_minutes = 120;
      const b = state.berths.find(b => b.berth_id === 'B-02'); if (b) { b.status = 'AVAILABLE'; b.current_vessel = null; }
      return orchestrateIncident('V-101');
    }},
  customs_hold: { name: 'Customs HOLD', icon: '📋', description: '3 cargo units placed on customs HOLD — missing packing lists', color: '#facc15',
    apply: () => {
      ['C-203','C-206','C-211'].forEach(id => { const c = state.cargo.find(c => c.cargo_id === id); if (c) { c.customs_status = 'HOLD'; c.readiness = 'BLOCKED'; } });
      state.alerts.push({ alert_id: `A-${Date.now().toString(36)}`, severity: 'HIGH', type: 'DOCUMENTATION_MISSING', title: 'Customs HOLD: 3 cargo units blocked', message: 'Packing lists and declarations missing for C-203, C-206, C-211', affected: ['C-203','C-206','C-211'], timestamp: new Date().toISOString(), acknowledged: false, agent: 'CUSTOMS_AGENT' });
      return { trigger: { name: 'Customs HOLD', delay: 0 }, cargo_agent: { affected: 3, blocked: 3 }, customs_agent: { blocked: 3, partial: 0 } };
    }},
  gate_surge: { name: 'Gate Surge', icon: '🚛', description: 'Gate Beta overload — 45 trucks arriving in 30 min window', color: '#fb923c',
    apply: () => {
      const g = state.gates.find(g => g.gate_id === 'G-2'); if (g) { g.utilization_pct = 96; g.current_queue = 14; g.avg_processing_min = 14; }
      state.trucks.filter(t => t.gate === 'G-2').forEach(t => { t.waiting_time = (t.waiting_time || 0) + 25; });
      state.alerts.push({ alert_id: `A-${Date.now().toString(36)}`, severity: 'CRITICAL', type: 'GATE_CONGESTION', title: 'Gate Beta overloaded at 96%', message: '45 trucks scheduled in 30 min window — critical congestion', affected: ['G-2'], timestamp: new Date().toISOString(), acknowledged: false, agent: 'TRUCK_AGENT' });
      return { trigger: { name: 'Gate Surge', delay: 0 }, truck_agent: { rescheduling_needed: 6, gate_congestion_count: 1 } };
    }},
  peak_season: { name: 'Peak Season', icon: '📈', description: 'Simulate peak season — all berths and yards at high utilization', color: '#a78bfa',
    apply: () => {
      state.berths.forEach(b => { b.occupancy = Math.min(0.97, b.occupancy + 0.15); if (b.occupancy > 0.9) b.status = 'OCCUPIED'; });
      state.cargo.forEach(c => { if (c.readiness === 'READY') c.readiness = Math.random() > 0.6 ? 'PARTIAL' : 'READY'; });
      const g2 = state.gates.find(g => g.gate_id === 'G-2'); if (g2) g2.utilization_pct = 94;
      state.alerts.push({ alert_id: `A-${Date.now().toString(36)}`, severity: 'HIGH', type: 'YARD_PRESSURE', title: 'Peak season congestion across all zones', message: 'Yard utilization exceeds 85% — berths near capacity', affected: [], timestamp: new Date().toISOString(), acknowledged: false, agent: 'CONTROL_AGENT' });
      return { trigger: { name: 'Peak Season', delay: 0 }, congestion: computeCongestionScore() };
    }},
};

router.get('/demo/scenarios', (req, res) => {
  res.json(Object.entries(SCENARIOS).map(([id, s]) => ({ id, name: s.name, icon: s.icon, description: s.description, color: s.color })));
});

router.post('/demo/scenario', (req, res) => {
  const { scenario } = req.body;
  if (!scenario || !SCENARIOS[scenario]) return res.status(400).json({ error: `Unknown scenario: ${scenario}. Valid: ${Object.keys(SCENARIOS).join(', ')}` });
  const result = SCENARIOS[scenario].apply();
  markDirty(); emitEvent('scenario', { name: scenario });
  res.json({ success: true, message: `Scenario '${SCENARIOS[scenario].name}' triggered`, orchestration: result });
});

// Legacy trigger (kept for backward compat)
router.post('/demo/trigger-delay', (req, res) => {
  const result = SCENARIOS.vessel_delay.apply();
  markDirty(); emitEvent('scenario', { name: 'vessel_delay', vessel: 'V-101', delay: 120 });
  res.json({ success: true, message: 'Demo scenario triggered: MV Gujarat Star +120 min delay', orchestration: result });
});

// ─── Audit Log ────────────────────────────────────────────────────────────────
router.get('/audit', (req, res) => res.json(state.auditLog));

// ─── CSV Exports ──────────────────────────────────────────────────────────────
function toCSV(rows, columns) {
  if (!rows.length) return columns.map(c => c.label).join(',') + '\n';
  const header = columns.map(c => c.label).join(',');
  const lines = rows.map(row => columns.map(c => {
    let val = typeof c.key === 'function' ? c.key(row) : row[c.key];
    if (val === null || val === undefined) val = '';
    val = String(val).replace(/"/g, '""');
    return val.includes(',') || val.includes('"') || val.includes('\n') ? `"${val}"` : val;
  }).join(','));
  return header + '\n' + lines.join('\n') + '\n';
}

function parseDateFilter(req, rows, tsField = 'timestamp') {
  let result = [...rows];
  const { from, to, agent, limit } = req.query;
  if (from) result = result.filter(r => new Date(r[tsField]) >= new Date(from));
  if (to) result = result.filter(r => new Date(r[tsField]) <= new Date(to));
  if (agent) result = result.filter(r => r.agent?.toLowerCase() === agent.toLowerCase());
  if (limit) result = result.slice(-parseInt(limit));
  return result;
}

router.get('/export/agent-logs', (req, res) => {
  const logs = parseDateFilter(req, state.agentLogs);
  const csv = toCSV(logs, [
    { label: 'Timestamp', key: 'timestamp' },
    { label: 'Agent', key: 'agent' },
    { label: 'Status', key: 'status' },
    { label: 'Query', key: 'query' },
    { label: 'Incident', key: 'incident' },
    { label: 'Agents Coordinated', key: 'agents_coordinated' },
    { label: 'Vessels Analyzed', key: 'vessels_analyzed' },
    { label: 'Conflicts Found', key: 'conflicts_found' },
  ]);
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename=agent-logs.csv');
  res.send(csv);
});

router.get('/export/audit', (req, res) => {
  const logs = parseDateFilter(req, state.auditLog);
  const csv = toCSV(logs, [
    { label: 'Timestamp', key: 'timestamp' },
    { label: 'Action', key: 'action' },
    { label: 'ID', key: 'id' },
    { label: 'Approved By', key: 'approved_by' },
  ]);
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename=audit-log.csv');
  res.send(csv);
});

router.get('/export/state', (req, res) => {
  const csv = toCSV(state.cargo, [
    { label: 'Cargo ID', key: 'cargo_id' },
    { label: 'Vessel', key: 'vessel_id' },
    { label: 'Type', key: 'type' },
    { label: 'Quantity', key: 'quantity' },
    { label: 'Unit', key: 'unit' },
    { label: 'Priority', key: 'priority' },
    { label: 'Customs Status', key: 'customs_status' },
    { label: 'Readiness', key: 'readiness' },
    { label: 'Yard Location', key: 'yard_location' },
    { label: 'Owner', key: 'owner' },
  ]);
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename=cargo-state.csv');
  res.send(csv);
});

// ─── Incident Report (printable) ─────────────────────────────────────────────
router.get('/incident-report', (req, res) => {
  const kpis = getPortKPIs();
  const congestion = computeCongestionScore();
  const pending = state.recommendations.filter(r => r.status === 'PENDING');
  const active = state.alerts.filter(a => !a.acknowledged);
  res.json({
    generated_at: new Date().toISOString(),
    port_name: 'Deendayal Port Authority, Gujarat',
    mode: process.env.AI_MODE || 'demo',
    model: process.env.IBM_GRANITE_MODEL_ID || 'unknown',
    kpis,
    congestion,
    pending_recommendations: pending,
    active_alerts: active,
    recent_agent_logs: state.agentLogs.slice(-20),
    vessels: state.vessels.map(v => ({ id: v.vessel_id, name: v.name, status: v.status, delay: v.delay_minutes, berth: v.berth })),
    cargo_summary: { total: state.cargo.length, cleared: state.cargo.filter(c => c.customs_status === 'CLEARED').length, blocked: state.cargo.filter(c => c.readiness === 'BLOCKED').length },
    trucks_summary: { total: state.trucks.length, at_gate: state.trucks.filter(t => t.status === 'AT_GATE').length },
  });
});

// ─── Predictive Congestion Forecast ──────────────────────────────────────────
router.get('/forecast', (req, res) => {
  const hours = parseInt(req.query.hours) || 12;
  const history = state.kpiHistory || [];
  if (history.length < 2) return res.json({ forecast: [], method: 'insufficient_data' });

  // Simple exponential smoothing on berth_utilization + gate_throughput
  const alpha = 0.3;
  let berthSmooth = history[0].berth_utilization_pct;
  let gateSmooth = history[0].gate_throughput;
  let yardSmooth = history[0].yard_utilization_pct;
  history.forEach(h => {
    berthSmooth = alpha * h.berth_utilization_pct + (1 - alpha) * berthSmooth;
    gateSmooth = alpha * h.gate_throughput + (1 - alpha) * gateSmooth;
    yardSmooth = alpha * h.yard_utilization_pct + (1 - alpha) * yardSmooth;
  });

  // Linear trend from last 6 data points
  const recent = history.slice(-6);
  const trendBerth = (recent[recent.length - 1].berth_utilization_pct - recent[0].berth_utilization_pct) / recent.length;
  const trendGate = (recent[recent.length - 1].gate_throughput - recent[0].gate_throughput) / recent.length;
  const trendYard = (recent[recent.length - 1].yard_utilization_pct - recent[0].yard_utilization_pct) / recent.length;

  const forecast = [];
  const now = new Date();
  for (let i = 1; i <= hours; i++) {
    const t = new Date(now.getTime() + i * 3600000);
    const berth = Math.min(99, Math.max(20, Math.round(berthSmooth + trendBerth * i + (Math.random() - 0.5) * 3)));
    const gate = Math.min(100, Math.max(10, Math.round(gateSmooth + trendGate * i + (Math.random() - 0.5) * 4)));
    const yard = Math.min(99, Math.max(30, Math.round(yardSmooth + trendYard * i + (Math.random() - 0.5) * 3)));
    const congestion = Math.min(100, Math.round(berth * 0.35 + (100 - gate) * 0.25 + yard * 0.25 + (berth > 80 ? 15 : 0)));
    forecast.push({
      hour: i,
      time: t.toISOString(),
      label: t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      berth_utilization: berth,
      gate_throughput: gate,
      yard_utilization: yard,
      congestion_score: congestion,
      level: congestion > 80 ? 'CRITICAL' : congestion > 65 ? 'HIGH' : congestion > 45 ? 'MEDIUM' : 'LOW',
    });
  }
  res.json({ forecast, method: 'exponential_smoothing', current: computeCongestionScore() });
});

// ─── Granite Inspector ────────────────────────────────────────────────────────
router.get('/granite/log', (req, res) => {
  const { limit, mode } = req.query;
  let logs = getCallLog();
  if (mode) logs = logs.filter(l => l.mode === mode);
  if (limit) logs = logs.slice(-parseInt(limit));
  res.json({ meta: getGraniteMeta(), logs: logs.reverse(), total: logs.length });
});

// ─── Reset ────────────────────────────────────────────────────────────────────
router.post('/reset', (req, res) => { reset(); emitEvent('state_reset', {}); res.json({ success: true, message: 'Port state reset to seed data' }); });

// ─── Alias routes (frontend compatibility) ────────────────────────────────────
router.post('/agent/vessel', (req, res) => { const r = analyzeVesselSchedule(req.body?.vessel_id); emitEvent('agent_log', { agent: 'VESSEL_AGENT' }); res.json(r); });
router.post('/agent/cargo', (req, res) => { const r = analyzeCargoPlanning(req.body?.vessel_ids || []); emitEvent('agent_log', { agent: 'CARGO_AGENT' }); res.json(r); });
router.post('/agent/customs', (req, res) => { const r = analyzeDocumentation(req.body?.cargo_ids); emitEvent('agent_log', { agent: 'CUSTOMS_AGENT' }); res.json(r); });
router.post('/agent/truck', (req, res) => { const r = analyzeTruckRouting(req.body?.cargo_ids || []); emitEvent('agent_log', { agent: 'TRUCK_AGENT' }); res.json(r); });
router.post('/agent/berth', (req, res) => { const r = analyzeVesselSchedule(req.body?.vessel_id); emitEvent('agent_log', { agent: 'BERTH_AGENT' }); res.json(r); });
router.post('/orchestrate', (req, res) => { const r = orchestrateIncident(req.body?.vessel_id || 'V-101'); emitEvent('agent_log', { agent: 'CONTROL_AGENT' }); res.json(r); });
router.post('/chat', async (req, res) => {
  const { message, agent } = req.body;
  if (!message) return res.status(400).json({ error: 'message required' });
  const systemPrompt = buildAssistantSystemPrompt(agent);
  const response = await callGranite(systemPrompt, message);
  state.agentLogs.push({ agent: 'GRANITE_ASSISTANT', timestamp: new Date().toISOString(), query: message.slice(0, 80), status: 'RESPONDED' });
  res.json({ response, agent: agent || 'CONTROL_AGENT', mode: process.env.AI_MODE || 'demo' });
});
router.post('/simulation', (req, res) => {
  const { vessel_id, delay_minutes, intervention } = req.body;
  if (!vessel_id || delay_minutes === undefined) return res.status(400).json({ error: 'vessel_id and delay_minutes required' });
  res.json(runSimulation({ vessel_id, delay_minutes, intervention: intervention || [] }));
});
router.post('/acknowledge/:id', (req, res) => {
  const alert = state.alerts.find(a => a.alert_id === req.params.id);
  if (!alert) return res.status(404).json({ error: 'Alert not found' });
  alert.acknowledged = true;
  state.auditLog.push({ action: 'ALERT_ACKNOWLEDGED', entity_id: alert.alert_id, details: { severity: alert.severity, type: alert.type }, timestamp: new Date().toISOString() });
  emitEvent('alert_acknowledged', { alert_id: alert.alert_id });
  res.json({ success: true, alert });
});

module.exports = router;
