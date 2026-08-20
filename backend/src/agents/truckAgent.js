// Agent 4: Truck Routing & Appointment Agent
const { state } = require('../store');
const { callGranite } = require('../services/granite');

function analyzeTruckRouting(affectedCargoIds = []) {
  const trucks = state.trucks;
  const gates = state.gates;
  const cargo = state.cargo;

  // Gate congestion analysis
  const gateLoad = {};
  gates.forEach(g => { gateLoad[g.gate_id] = { gate: g, trucks: [], congestion_risk: g.utilization_pct > 85 ? 'CRITICAL' : g.utilization_pct > 70 ? 'HIGH' : g.utilization_pct > 50 ? 'MEDIUM' : 'LOW' }; });
  trucks.forEach(t => {
    if (gateLoad[t.gate]) gateLoad[t.gate].trucks.push(t);
  });

  // Identify affected trucks
  const affectedTrucks = affectedCargoIds.length > 0
    ? trucks.filter(t => affectedCargoIds.includes(t.cargo_id))
    : [];

  // Identify trucks with cargo not ready
  const notReadyTrucks = trucks.filter(t => {
    const c = cargo.find(c => c.cargo_id === t.cargo_id);
    return c && (c.readiness !== 'READY' || c.customs_status !== 'CLEARED');
  });

  // Rescheduling recommendations
  const rescheduleRecs = notReadyTrucks.map(t => {
    const c = cargo.find(c => c.cargo_id === t.cargo_id);
    const delayHours = c?.customs_status === 'HOLD' ? 4 : c?.readiness === 'PARTIAL' ? 2 : 1;
    const currentAppt = new Date(t.appointment);
    const newAppt = new Date(currentAppt.getTime() + delayHours * 3600000);
    return {
      truck_id: t.truck_id,
      cargo_id: t.cargo_id,
      current_appointment: t.appointment,
      recommended_appointment: newAppt.toISOString(),
      delay_hours: delayHours,
      reason: c?.customs_status === 'HOLD' ? `Cargo ${t.cargo_id} on customs HOLD` : `Cargo ${t.cargo_id} documentation incomplete`,
      gate: t.gate,
    };
  });

  // KPI summary
  const scheduledTrucks = trucks.filter(t => t.status === 'SCHEDULED').length;
  const atGateTrucks = trucks.filter(t => t.status === 'AT_GATE').length;
  const avgWaiting = trucks.reduce((s, t) => s + (t.waiting_time || 0), 0) / trucks.length;

  const log = {
    agent: 'TRUCK_AGENT',
    timestamp: new Date().toISOString(),
    status: 'COMPLETE',
    trucks_analyzed: trucks.length,
    at_gate: atGateTrucks,
    rescheduling_needed: rescheduleRecs.length,
    avg_waiting_min: Math.round(avgWaiting),
    gate_congestion: Object.values(gateLoad).filter(g => g.congestion_risk === 'HIGH' || g.congestion_risk === 'CRITICAL').length,
  };
  state.agentLogs.push(log);

  return { gate_load: gateLoad, affected_trucks: affectedTrucks, reschedule_recommendations: rescheduleRecs, kpis: { scheduled: scheduledTrucks, at_gate: atGateTrucks, avg_waiting_min: Math.round(avgWaiting) }, summary: log };
}

async function getTruckAnalysisNL(question) {
  const systemPrompt = `You are the Truck Routing & Appointment Agent for an AI Port Operations Control Tower. You specialize in gate management, truck appointment optimization, and landside logistics. Answer with specific truck IDs, gate IDs, time recommendations, and congestion metrics. Current truck state: ${JSON.stringify(state.trucks.map(t => ({ id: t.truck_id, cargo: t.cargo_id, appointment: t.appointment, gate: t.gate, status: t.status, waiting: t.waiting_time })))}`;
  return callGranite(systemPrompt, question);
}

module.exports = { analyzeTruckRouting, getTruckAnalysisNL };
