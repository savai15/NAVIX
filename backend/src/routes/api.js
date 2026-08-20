const express = require('express');
const router = express.Router();
const { state, reset } = require('../store');
const { orchestrateIncident, computeCongestionScore, getPortKPIs } = require('../agents/controlAgent');
const { analyzeVesselSchedule } = require('../agents/vesselAgent');
const { analyzeCargoPlanning } = require('../agents/cargoAgent');
const { analyzeDocumentation } = require('../agents/customsAgent');
const { analyzeTruckRouting } = require('../agents/truckAgent');
const { runSimulation } = require('../services/simulation');
const { callGranite } = require('../services/granite');
const { v4: uuidv4 } = require('uuid');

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
  res.json(state.cargo[idx]);
});

// ─── Trucks ───────────────────────────────────────────────────────────────────
router.get('/trucks', (req, res) => res.json(state.trucks));
router.patch('/trucks/:id', (req, res) => {
  const idx = state.trucks.findIndex(t => t.truck_id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Truck not found' });
  Object.assign(state.trucks[idx], req.body);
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
  res.json({ success: true, message: `Document ${doc_type} for ${cargo_id} uploaded and verified.` });
});

// ─── Alerts ───────────────────────────────────────────────────────────────────
router.get('/alerts', (req, res) => res.json(state.alerts));
router.patch('/alerts/:id/acknowledge', (req, res) => {
  const alert = state.alerts.find(a => a.alert_id === req.params.id);
  if (!alert) return res.status(404).json({ error: 'Alert not found' });
  alert.acknowledged = true;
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
  res.json({ success: true, recommendation: rec, updated_kpis: getPortKPIs() });
});
router.post('/recommendations/:id/reject', (req, res) => {
  const rec = state.recommendations.find(r => r.rec_id === req.params.id);
  if (!rec) return res.status(404).json({ error: 'Recommendation not found' });
  rec.status = 'REJECTED';
  rec.rejected_at = new Date().toISOString();
  rec.rejected_by = req.body.user || 'Port Manager';
  state.auditLog.push({ action: 'RECOMMENDATION_REJECTED', id: rec.rec_id, timestamp: rec.rejected_at });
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
router.post('/agents/run/vessel', (req, res) => res.json(analyzeVesselSchedule(req.body?.vessel_id)));
router.post('/agents/run/cargo', (req, res) => res.json(analyzeCargoPlanning(req.body?.vessel_ids || [])));
router.post('/agents/run/customs', (req, res) => res.json(analyzeDocumentation(req.body?.cargo_ids)));
router.post('/agents/run/truck', (req, res) => res.json(analyzeTruckRouting(req.body?.cargo_ids || [])));
router.post('/agents/run/orchestrate', (req, res) => res.json(orchestrateIncident(req.body?.vessel_id || 'V-101')));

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

// ─── Demo Scenario ─────────────────────────────────────────────────────────────
router.post('/demo/trigger-delay', (req, res) => {
  // Trigger the Gujarat Star delay demo scenario
  const vessel = state.vessels.find(v => v.vessel_id === 'V-101');
  if (vessel) vessel.delay_minutes = 120;
  // Ensure B-02 is available for reallocation
  const berth = state.berths.find(b => b.berth_id === 'B-02');
  if (berth) { berth.status = 'AVAILABLE'; berth.current_vessel = null; }
  // Orchestrate agents
  const result = orchestrateIncident('V-101');
  res.json({ success: true, message: 'Demo scenario triggered: MV Gujarat Star +120 min delay', orchestration: result });
});

// ─── Audit Log ────────────────────────────────────────────────────────────────
router.get('/audit', (req, res) => res.json(state.auditLog));

// ─── Reset ────────────────────────────────────────────────────────────────────
router.post('/reset', (req, res) => { reset(); res.json({ success: true, message: 'Port state reset to seed data' }); });

module.exports = router;
