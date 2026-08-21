const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');

let dirty = false;
let saveTimer = null;

function loadPersisted() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf8');
      const saved = JSON.parse(raw);
      console.log('[Persistence] Restored state from', STATE_FILE);
      return saved;
    }
  } catch (err) {
    console.warn('[Persistence] Failed to load state:', err.message);
  }
  return null;
}

function savePersisted(state) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    const toSave = {
      vessels: state.vessels,
      berths: state.berths,
      cargo: state.cargo,
      trucks: state.trucks,
      documents: state.documents,
      alerts: state.alerts,
      recommendations: state.recommendations,
      kpiHistory: state.kpiHistory,
      gates: state.gates,
    };
    fs.writeFileSync(STATE_FILE, JSON.stringify(toSave, null, 2), 'utf8');
    dirty = false;
  } catch (err) {
    console.warn('[Persistence] Failed to save state:', err.message);
  }
}

function markDirty(state) {
  dirty = true;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => savePersisted(state), 500);
}

function flushIfDirty(state) {
  if (dirty) savePersisted(state);
}

function clearPersisted() {
  try {
    if (fs.existsSync(STATE_FILE)) fs.unlinkSync(STATE_FILE);
    console.log('[Persistence] Cleared persisted state');
  } catch (err) {
    console.warn('[Persistence] Failed to clear state:', err.message);
  }
}

module.exports = { loadPersisted, savePersisted, markDirty, flushIfDirty, clearPersisted };
