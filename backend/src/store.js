// In-memory state store (seeded from deterministic data)
const seed = require('./data/seedData');

const state = {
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

function reset() {
  Object.assign(state, {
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
  });
}

module.exports = { state, reset };
