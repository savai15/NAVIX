// Agent 5: Port Operations Control Agent (Orchestrator/Supervisor)
const { state } = require('../store');
const { callGranite } = require('../services/granite');
const { analyzeVesselSchedule } = require('./vesselAgent');
const { analyzeCargoPlanning } = require('./cargoAgent');
const { analyzeDocumentation } = require('./customsAgent');
const { analyzeTruckRouting } = require('./truckAgent');
const { v4: uuidv4 } = require('uuid');

function computeCongestionScore() {
  const berths = state.berths;
  const trucks = state.trucks;
  const gates = state.gates;
  const cargo = state.cargo;
  const vessels = state.vessels;

  const avgBerthOccupancy = berths.reduce((s, b) => s + b.occupancy, 0) / berths.length;
  const highPriorityVesselsDelayed = vessels.filter(v => v.delay_minutes > 30 && ['HIGH', 'CRITICAL'].includes(v.priority)).length;
  const inboundClusters = vessels.filter(v => v.status === 'INBOUND').length;
  const avgGateUtil = gates.reduce((s, g) => s + g.utilization_pct, 0) / gates.length;
  const blockedCargo = cargo.filter(c => c.readiness === 'BLOCKED' || c.customs_status === 'HOLD').length;
  const partialCargo = cargo.filter(c => c.readiness === 'PARTIAL').length;

  const berthScore = avgBerthOccupancy * 100 * 0.30;
  const vesselScore = (highPriorityVesselsDelayed * 15 + inboundClusters * 5) * 0.20;
  const gateScore = (avgGateUtil / 100) * 100 * 0.25;
  const cargoScore = ((blockedCargo * 10 + partialCargo * 5) / cargo.length) * 100 * 0.25;

  const totalScore = Math.min(100, Math.round(berthScore + vesselScore + gateScore + cargoScore));
  const level = totalScore > 80 ? 'CRITICAL' : totalScore > 65 ? 'HIGH' : totalScore > 45 ? 'MEDIUM' : 'LOW';

  return {
    overall_score: totalScore,
    level,
    factors: {
      berth_utilization: { score: Math.round(berthScore / 0.30), weight: '30%', value: `${Math.round(avgBerthOccupancy * 100)}%` },
      vessel_density: { score: Math.round(vesselScore / 0.20), weight: '20%', value: `${inboundClusters} inbound vessels` },
      gate_congestion: { score: Math.round(gateScore / 0.25), weight: '25%', value: `${Math.round(avgGateUtil)}% avg utilization` },
      cargo_readiness: { score: Math.round(cargoScore / 0.25), weight: '25%', value: `${blockedCargo} blocked, ${partialCargo} partial` },
    },
  };
}

function orchestrateIncident(triggerVesselId = 'V-101') {
  // Step 1: Vessel Agent
  const vessel = state.vessels.find(v => v.vessel_id === triggerVesselId);
  const vesselResult = analyzeVesselSchedule(triggerVesselId);

  // Step 2: Cargo Agent — find affected cargo
  const affectedCargoIds = state.cargo.filter(c => c.vessel_id === triggerVesselId).map(c => c.cargo_id);
  const cargoResult = analyzeCargoPlanning([triggerVesselId]);

  // Step 3: Customs Agent — check docs for affected cargo
  const customsResult = analyzeDocumentation(affectedCargoIds);

  // Step 4: Truck Agent — find affected trucks
  const truckResult = analyzeTruckRouting(affectedCargoIds);

  // Step 5: Synthesize coordinated recommendation
  const existingRec = state.recommendations.find(r => r.type === 'BERTH_REALLOCATION' && r.status === 'PENDING');

  const orchestrationSummary = {
    trigger: { vessel_id: triggerVesselId, name: vessel?.name, delay_minutes: vessel?.delay_minutes },
    vessel_agent: { conflicts: vesselResult.conflicts.length, recommendations: vesselResult.recommendations.length, top_risk: vesselResult.vessel_risks[0] },
    cargo_agent: { affected: cargoResult.affected_cargo.length, blocked: cargoResult.blocked_cargo.length },
    customs_agent: { blocked: customsResult.critical_issues.length, partial: customsResult.partial_issues.length },
    truck_agent: { rescheduling_needed: truckResult.reschedule_recommendations.length, gate_congestion_count: Object.values(truckResult.gate_load).filter(g => ['HIGH', 'CRITICAL'].includes(g.congestion_risk)).length },
    coordinated_recommendation: existingRec || null,
    cascade_chain: buildCascadeChain(vesselResult, cargoResult, customsResult, truckResult, vessel),
    congestion_score: computeCongestionScore(),
  };

  const log = {
    agent: 'CONTROL_AGENT',
    timestamp: new Date().toISOString(),
    status: 'COMPLETE',
    incident: `${vessel?.name} delay cascade`,
    agents_coordinated: 4,
    recommendation_generated: !!existingRec,
  };
  state.agentLogs.push(log);

  return orchestrationSummary;
}

function buildCascadeChain(vesselResult, cargoResult, customsResult, truckResult, vessel) {
  return [
    { step: 1, domain: 'VESSEL', node: 'Vessel ETA Delay', entity: vessel?.name, impact: `+${vessel?.delay_minutes} min delay`, severity: vessel?.delay_minutes > 60 ? 'CRITICAL' : 'HIGH', mitigated: false },
    { step: 2, domain: 'BERTH', node: 'Berth Conflict', entity: vessel?.berth, impact: `${vesselResult.conflicts[0]?.gap_minutes || 75} min conflict window`, severity: 'HIGH', mitigated: false },
    { step: 3, domain: 'CARGO', node: 'Cargo Handling Delay', entity: `${cargoResult.affected_cargo.length} cargo units`, impact: 'Yard placement at risk', severity: 'MEDIUM', mitigated: false },
    { step: 4, domain: 'CUSTOMS', node: 'Documentation Pressure', entity: `${customsResult.partial_issues.length} pending docs`, impact: 'Clearance delay possible', severity: customsResult.critical_issues.length > 0 ? 'HIGH' : 'MEDIUM', mitigated: customsResult.critical_issues.length === 0 },
    { step: 5, domain: 'TRUCK', node: 'Truck Appointment Conflict', entity: `${truckResult.reschedule_recommendations.length} trucks`, impact: 'Gate congestion increase', severity: 'HIGH', mitigated: false },
    { step: 6, domain: 'GATE', node: 'Gate Congestion', entity: 'Gate Beta (G-2)', impact: '91% utilization projected', severity: 'CRITICAL', mitigated: false },
  ];
}

function getPortKPIs() {
  const vessels = state.vessels;
  const berths = state.berths;
  const trucks = state.trucks;
  const cargo = state.cargo;
  const gates = state.gates;
  const alerts = state.alerts.filter(a => !a.acknowledged);

  return {
    active_vessels: vessels.filter(v => ['INBOUND', 'BERTHED'].includes(v.status)).length,
    berth_utilization_pct: Math.round(berths.reduce((s, b) => s + b.occupancy, 0) / berths.length * 100),
    yard_utilization_pct: 74,
    truck_queue: trucks.filter(t => t.status === 'AT_GATE').length,
    avg_vessel_turnaround_min: 187,
    avg_truck_turnaround_min: 42,
    high_risk_operations: alerts.filter(a => ['CRITICAL', 'HIGH'].includes(a.severity)).length,
    total_cargo_units: cargo.length,
    cleared_cargo: cargo.filter(c => c.customs_status === 'CLEARED').length,
    blocked_cargo: cargo.filter(c => c.customs_status === 'HOLD' || c.readiness === 'BLOCKED').length,
    gate_throughput_per_hour: gates.reduce((s, g) => s + g.capacity_per_hour, 0),
    active_incidents: alerts.length,
    congestion_score: computeCongestionScore(),
    ai_mode: process.env.AI_MODE || 'demo',
  };
}

async function getControlNL(question) {
  const kpis = getPortKPIs();
  const systemPrompt = `You are the Port Operations Control Agent — the senior AI coordinator for the AI Port Operations Control Tower. You have full visibility into all port operations including vessels, cargo, customs, and truck logistics. Provide actionable, data-driven responses. Current KPIs: ${JSON.stringify(kpis)}. Active alerts: ${state.alerts.filter(a => !a.acknowledged).length}. Pending recommendations: ${state.recommendations.filter(r => r.status === 'PENDING').length}.`;
  return callGranite(systemPrompt, question);
}

module.exports = { orchestrateIncident, computeCongestionScore, getPortKPIs, getControlNL };
