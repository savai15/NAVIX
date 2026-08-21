// In-memory state store (seeded from deterministic data, persisted to disk)
const seed = require('./data/seedData');
const { loadPersisted, markDirty, clearPersisted } = require('./persistence');

const defaultState = {
  vessels: JSON.parse(JSON.stringify(seed.vessels)),
  berths: JSON.parse(JSON.stringify(seed.berths)),
  cargo: JSON.parse(JSON.stringify(seed.cargo)),
  trucks: JSON.parse(JSON.stringify(seed.trucks)),
  documents: JSON.parse(JSON.stringify(seed.documents)),
  alerts: JSON.parse(JSON.stringify(seed.alerts)),
  recommendations: JSON.parse(JSON.stringify(seed.recommendations)),
  kpiHistory: JSON.parse(JSON.stringify(seed.kpiHistory)),
  gates: JSON.parse(JSON.stringify(seed.gates)),
  agentLogs: [],
  auditLog: [],
};

const state = { ...JSON.parse(JSON.stringify(defaultState)) };

// Restore persisted state if available
const persisted = loadPersisted();
if (persisted) {
  Object.keys(persisted).forEach(k => {
    if (persisted[k] !== undefined && k in state) state[k] = persisted[k];
  });
}

function reset() {
  Object.assign(state, JSON.parse(JSON.stringify(defaultState)));
  clearPersisted();
}

module.exports = { state, reset, markDirty: () => markDirty(state) };
