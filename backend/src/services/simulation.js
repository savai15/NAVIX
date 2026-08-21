// What-if simulation engine
const { state } = require('../store');

/**
 * Simulate the impact of a disruption and proposed intervention.
 * @param {Object} scenario - { vessel_id, delay_minutes, intervention }
 */
function runSimulation(scenario) {
  const { vessel_id, delay_minutes, intervention } = scenario;
  const vessel = state.vessels.find(v => v.vessel_id === vessel_id);
  if (!vessel) throw new Error(`Vessel ${vessel_id} not found`);

  // Baseline KPIs (current state)
  const baseline = computeBaselineKPIs(vessel, delay_minutes);

  // Degraded KPIs (if no action is taken)
  const degraded = computeDegradedKPIs(baseline, delay_minutes, vessel);

  // Optimized KPIs (after proposed intervention)
  const optimized = computeOptimizedKPIs(degraded, intervention);

  const improvement = {
    vessel_waiting_min: degraded.vessel_waiting_min - optimized.vessel_waiting_min,
    truck_waiting_min: degraded.truck_waiting_min - optimized.truck_waiting_min,
    yard_utilization_pct: degraded.yard_utilization_pct - optimized.yard_utilization_pct,
    berth_utilization_pct: degraded.berth_utilization_pct - optimized.berth_utilization_pct,
    turnaround_min: degraded.turnaround_min - optimized.turnaround_min,
  };

  return {
    scenario: { vessel_id, vessel_name: vessel.name, delay_minutes, intervention },
    baseline,
    degraded,
    optimized,
    improvement,
    narrative: buildNarrative(vessel, delay_minutes, degraded, optimized, improvement, intervention),
  };
}

function computeBaselineKPIs(vessel, delay_minutes) {
  return {
    vessel_waiting_min: 41,
    truck_waiting_min: 37,
    yard_utilization_pct: 71,
    berth_utilization_pct: 74,
    turnaround_min: 187,
    gate_utilization_pct: 68,
    incidents: 2,
  };
}

function computeDegradedKPIs(baseline, delay_minutes, vessel) {
  const delayFactor = delay_minutes / 60;
  return {
    vessel_waiting_min: Math.round(baseline.vessel_waiting_min * (1 + delayFactor * 1.35)),
    truck_waiting_min: Math.round(baseline.truck_waiting_min * (1 + delayFactor * 0.73)),
    yard_utilization_pct: Math.min(99, Math.round(baseline.yard_utilization_pct + delay_minutes * 0.065)),
    berth_utilization_pct: Math.min(99, Math.round(baseline.berth_utilization_pct + delay_minutes * 0.05)),
    turnaround_min: Math.round(baseline.turnaround_min + delay_minutes * 0.8),
    gate_utilization_pct: Math.min(99, Math.round(baseline.gate_utilization_pct + delay_minutes * 0.12)),
    incidents: baseline.incidents + Math.ceil(delay_minutes / 40),
  };
}

function computeOptimizedKPIs(degraded, intervention) {
  const hasInterventions = intervention && intervention.length > 0;
  if (!hasInterventions) return degraded;

  const hasBerthRealloc = intervention.includes('BERTH_REALLOCATION');
  const hasTruckResched = intervention.includes('TRUCK_RESCHEDULING');
  const hasCargoRepriority = intervention.includes('CARGO_REPRIORITIZATION');

  let opt = { ...degraded };
  if (hasBerthRealloc) {
    opt.vessel_waiting_min = Math.round(opt.vessel_waiting_min * 0.50);
    opt.berth_utilization_pct = Math.max(65, opt.berth_utilization_pct - 18);
    opt.turnaround_min = Math.round(opt.turnaround_min * 0.78);
  }
  if (hasTruckResched) {
    opt.truck_waiting_min = Math.round(opt.truck_waiting_min * 0.55);
    opt.gate_utilization_pct = Math.max(50, opt.gate_utilization_pct - 22);
  }
  if (hasCargoRepriority) {
    opt.yard_utilization_pct = Math.max(65, opt.yard_utilization_pct - 8);
    opt.incidents = Math.max(2, opt.incidents - 2);
  }
  return opt;
}

function buildNarrative(vessel, delay_minutes, degraded, optimized, improvement, intervention) {
  const interventionNames = (intervention || []).map(i => i.replace(/_/g, ' ').toLowerCase()).join(', ');
  return {
    scenario: `${vessel.name} experiences a ${delay_minutes}-minute ETA delay.`,
    without_intervention: `Without intervention: vessel waiting time increases from 41 min to ${degraded.vessel_waiting_min} min (+${Math.round((degraded.vessel_waiting_min - 41) / 41 * 100)}%), truck waiting from 37 min to ${degraded.truck_waiting_min} min, yard utilization rises to ${degraded.yard_utilization_pct}%.`,
    with_intervention: interventionNames
      ? `With recommended ${interventionNames}: vessel waiting reduces to ${optimized.vessel_waiting_min} min, truck waiting to ${optimized.truck_waiting_min} min, yard utilization stabilizes at ${optimized.yard_utilization_pct}%.`
      : 'No intervention selected.',
    net_improvement: `Net improvement vs unmitigated scenario: vessel waiting −${improvement.vessel_waiting_min} min, truck waiting −${improvement.truck_waiting_min} min, yard congestion −${improvement.yard_utilization_pct}%.`,
  };
}

module.exports = { runSimulation };
