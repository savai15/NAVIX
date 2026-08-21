require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const apiRoutes = require('./routes/api');
const { state } = require('./store');
const { emitEvent } = require('./events');
const { flushIfDirty } = require('./persistence');
const { getPortKPIs, computeCongestionScore } = require('./agents/controlAgent');
const { initDB } = require('./auth');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Serve static frontend files
app.use(express.static(path.join(__dirname, '..', '..', 'frontend', 'public')));

// API routes
app.use('/api', apiRoutes);

// Health check
app.get('/health', (req, res) => res.json({ status: 'OK', service: 'Port AI Control Tower API', mode: process.env.AI_MODE || 'demo', model: process.env.IBM_GRANITE_MODEL_ID || 'unknown', timestamp: new Date().toISOString() }));

// SPA fallback — serve index.html for non-API, non-file routes
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/') || req.path.startsWith('/health')) return res.status(404).json({ error: 'Not found' });
  res.sendFile(path.join(__dirname, '..', '..', 'frontend', 'public', 'index.html'));
});

// SSE KPI tick — push KPIs every 10s to all connected clients
setInterval(() => {
  emitEvent('kpi', { kpis: getPortKPIs(), congestion: computeCongestionScore() });
}, 10000);

// Graceful shutdown — flush persisted state
function shutdown() {
  console.log('\n[Server] Shutting down — flushing state...');
  flushIfDirty(state);
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// Init auth DB then start server
(async () => {
  await initDB();
  console.log('✓ Auth database initialized');
  const server = app.listen(PORT, () => {
    console.log(`\n🚢  Port AI Control Tower Backend`);
    console.log(`   Server:   http://localhost:${PORT}`);
    console.log(`   Mode:     ${process.env.AI_MODE || 'demo'}`);
    console.log(`   Model:    ${process.env.IBM_GRANITE_MODEL_ID || 'unknown'}`);
    console.log(`   Health:   http://localhost:${PORT}/health`);
    console.log(`   SSE:      http://localhost:${PORT}/api/stream\n`);
  });
})();
