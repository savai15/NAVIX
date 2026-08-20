// Agent 2: Cargo Planning Agent
const { state } = require('../store');
const { callGranite } = require('../services/granite');

function analyzeCargoPlanning(affectedVesselIds = []) {
  const cargo = state.cargo;
  const berths = state.berths;

  // Calculate yard utilization by zone
  const yardZones = {};
  cargo.forEach(c => {
    const zone = c.yard_location.split('-')[1][0]; // e.g. 'A' from 'Y-A3'
    if (!yardZones[zone]) yardZones[zone] = { count: 0, teu: 0, congestion_risk: 'LOW' };
    yardZones[zone].count++;
    yardZones[zone].teu += c.quantity;
  });

  // Determine congestion per zone
  const zoneCapacity = { A: { max_teu: 200, max_units: 8 }, B: { max_teu: 300, max_units: 6 }, C: { max_teu: 150, max_units: 6 }, D: { max_teu: 500, max_units: 4 }, E: { max_teu: 800, max_units: 3 }, F: { max_teu: 250, max_units: 5 } };
  Object.keys(yardZones).forEach(zone => {
    const cap = zoneCapacity[zone] || { max_teu: 200, max_units: 6 };
    const utilPct = Math.min(1, yardZones[zone].teu / cap.max_teu);
    yardZones[zone].utilization_pct = Math.round(utilPct * 100);
    yardZones[zone].congestion_risk = utilPct > 0.85 ? 'CRITICAL' : utilPct > 0.70 ? 'HIGH' : utilPct > 0.50 ? 'MEDIUM' : 'LOW';
  });

  // Identify affected cargo
  let affectedCargo = [];
  if (affectedVesselIds.length > 0) {
    affectedCargo = cargo.filter(c => affectedVesselIds.includes(c.vessel_id));
  }

  // Priority sequence recommendation
  const prioritySequence = cargo
    .filter(c => c.readiness === 'READY' && c.customs_status === 'CLEARED')
    .sort((a, b) => {
      const pMap = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
      return (pMap[b.priority] || 0) - (pMap[a.priority] || 0);
    })
    .slice(0, 6)
    .map(c => ({ cargo_id: c.cargo_id, vessel_id: c.vessel_id, priority: c.priority, quantity: c.quantity, unit: c.unit }));

  // Blocked cargo
  const blockedCargo = cargo.filter(c => c.readiness === 'BLOCKED' || c.customs_status === 'HOLD');
  const partialCargo = cargo.filter(c => c.readiness === 'PARTIAL');

  const log = {
    agent: 'CARGO_AGENT',
    timestamp: new Date().toISOString(),
    status: 'COMPLETE',
    total_cargo: cargo.length,
    blocked: blockedCargo.length,
    partial: partialCargo.length,
    affected_by_delay: affectedCargo.length,
    yard_zones_analyzed: Object.keys(yardZones).length,
  };
  state.agentLogs.push(log);

  return {
    yard_zones: yardZones,
    priority_sequence: prioritySequence,
    blocked_cargo: blockedCargo,
    partial_cargo: partialCargo,
    affected_cargo: affectedCargo,
    summary: log,
  };
}

async function getCargoAnalysisNL(question) {
  const systemPrompt = `You are the Cargo Planning Agent for an AI Port Operations Control Tower. You specialize in cargo flow optimization, yard management, and cargo prioritization. Answer with specific cargo IDs, quantities, and actionable recommendations. Current cargo state: ${JSON.stringify(state.cargo.map(c => ({ id: c.cargo_id, vessel: c.vessel_id, type: c.type, qty: c.quantity, priority: c.priority, customs: c.customs_status, readiness: c.readiness })))}`;
  return callGranite(systemPrompt, question);
}

module.exports = { analyzeCargoPlanning, getCargoAnalysisNL };
