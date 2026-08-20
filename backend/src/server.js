require('dotenv').config();
const express = require('express');
const cors = require('cors');
const apiRoutes = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// API routes
app.use('/api', apiRoutes);

// Health check
app.get('/health', (req, res) => res.json({ status: 'OK', service: 'Port AI Control Tower API', mode: process.env.AI_MODE || 'demo', timestamp: new Date().toISOString() }));

app.listen(PORT, () => {
  console.log(`\n🚢  Port AI Control Tower Backend`);
  console.log(`   Server:   http://localhost:${PORT}`);
  console.log(`   Mode:     ${process.env.AI_MODE || 'demo'}`);
  console.log(`   Health:   http://localhost:${PORT}/health\n`);
});
