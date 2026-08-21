// IBM Granite integration with demo/mock fallback
const fetch = require('node-fetch');

const AI_MODE = process.env.AI_MODE || 'demo';
const MODEL_ID = process.env.IBM_GRANITE_MODEL_ID || 'ibm/granite-13b-chat-v2';
const WATSONX_URL = process.env.IBM_WATSONX_URL || 'https://us-south.ml.cloud.ibm.com';
const PROJECT_ID = process.env.IBM_WATSONX_PROJECT_ID || '';
const API_KEY = process.env.IBM_WATSONX_API_KEY || '';

// ── IAM token cache (avoids one IAM round-trip per request) ──────
let cachedToken = null;
let tokenExpiry = 0;

async function getIBMToken() {
  const now = Date.now();
  if (cachedToken && now < tokenExpiry - 60000) return cachedToken;
  const resp = await fetch('https://iam.cloud.ibm.com/identity/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `apikey=${encodeURIComponent(API_KEY)}&grant_type=urn:ibm:params:oauth:grant-type:apikey`,
  });
  const data = await resp.json();
  if (!data.access_token) throw new Error(data.errorMessage || 'Failed to obtain IBM IAM token');
  cachedToken = data.access_token;
  tokenExpiry = now + (data.expiration || 3600) * 1000;
  return cachedToken;
}

async function callGranite(systemPrompt, userMessage) {
  // Offline / mock path
  if (AI_MODE !== 'live' || !API_KEY || !PROJECT_ID) {
    if (AI_MODE === 'live') console.warn('[Granite] live mode set but IBM credentials missing — using demo fallback.');
    const mock = getMockResponse(userMessage);
    logCall({ id: Date.now(), mode: 'demo', model: MODEL_ID, systemPrompt: systemPrompt.slice(0, 200), userMessage: userMessage.slice(0, 200), response: mock.slice(0, 300), latencyMs: 0, timestamp: new Date().toISOString(), input_tokens: 0, output_tokens: 0 });
    return mock;
  }
  try {
    const start = Date.now();
    const token = await getIBMToken();
    const url = `${WATSONX_URL}/ml/v1/text/generation?version=2023-05-29`;
    const body = {
      model_id: MODEL_ID,
      project_id: PROJECT_ID,
      input: `<|system|>\n${systemPrompt}\n<|user|>\n${userMessage}\n<|assistant|>`,
      parameters: { decoding_method: 'greedy', max_new_tokens: 600, temperature: 0.2, repetition_penalty: 1.1 },
    };
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60000);
    const resp = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    clearTimeout(timer);
    const data = await resp.json();
    if (data.errors || !data.results || !data.results[0] || !data.results[0].generated_text) {
      throw new Error(JSON.stringify(data.errors || data).slice(0, 300));
    }
    const text = data.results[0].generated_text;
    const latency = Date.now() - start;
    logCall({ id: Date.now(), mode: 'live', model: MODEL_ID, systemPrompt: systemPrompt.slice(0, 200), userMessage: userMessage.slice(0, 200), response: text.slice(0, 500), latencyMs: latency, timestamp: new Date().toISOString(), input_tokens: data.results[0].input_token_count || 0, output_tokens: data.results[0].generated_token_count || 0 });
    return text;
  } catch (err) {
    console.warn('[Granite] Live call failed, falling back to demo mode:', err.message);
    const mock = getMockResponse(userMessage);
    logCall({ id: Date.now(), mode: 'fallback', model: MODEL_ID, systemPrompt: systemPrompt.slice(0, 200), userMessage: userMessage.slice(0, 200), response: mock.slice(0, 300), latencyMs: Date.now() - start, timestamp: new Date().toISOString(), error: err.message.slice(0, 100), input_tokens: 0, output_tokens: 0 });
    return mock;
  }
}

// ── Call log (for Inspector panel) ────────────────────────────────────────────
const graniteCallLog = [];
function logCall(entry) { graniteCallLog.push(entry); if (graniteCallLog.length > 200) graniteCallLog.shift(); }
function getCallLog() { return graniteCallLog; }

const MOCK_RESPONSES = {
  vessel_analysis: `Based on current operational data, MV Gujarat Star (V-101) poses the highest schedule risk. Its 120-minute ETA delay creates a direct conflict with MV Ocean Pearl at Berth Alpha. The cascading effects propagate to 17 cargo units and 12 truck appointments. Immediate berth reallocation to Berth Beta is the optimal intervention — confidence 87%.`,
  cargo_impact: `The vessel delay affecting V-101 cascades to 4 cargo shipments: C-201 (42 TEU, HIGH priority), C-202 (18 TEU, HIGH priority), C-203 (380 MT BULK, customs PENDING), and C-211 (28 TEU, docs PARTIAL). C-206 remains independently blocked on customs HOLD due to missing packing list. Recommended handling sequence: C-201 → C-202 → C-207 → C-211 (pending doc resolution).`,
  customs_status: `Documentation audit complete. 3 cargo units require immediate attention: C-203 (missing customs declaration + incomplete commercial invoice HS codes), C-206 (packing list entirely missing — customs HOLD), C-211 (consignee address missing from commercial invoice). C-206 is the highest priority — the packing list must be obtained from the shipper before dispatch can proceed. Estimated resolution time: 2–4 hours.`,
  truck_routing: `Gate Beta (G-2) is projected to reach 91% utilization within the next 90 minutes. 31 trucks are scheduled in a 60-minute window. Recommended action: shift T-103, T-108, T-112 appointments by +75 minutes to reduce peak load to 68% utilization. T-109 should be rescheduled entirely as C-206 is on customs HOLD and will not be ready for dispatch.`,
  coordination: `Cross-domain incident analysis complete. Root cause: V-101 ETA deviation (+120 min) creates a 4-domain cascade. Vessel Agent confirms berth conflict at B-01. Cargo Agent identifies 4 affected shipments (88 TEU + 380 MT). Customs Agent reports 2 documentation gaps delaying V-101 cargo. Truck Agent flags 6 appointment conflicts at G-2. Coordinated recommendation: (1) Reallocate V-101 to B-02, (2) Resolve C-206 packing list, (3) Shift 6 truck slots by 75 minutes. Combined intervention reduces estimated operational delay by 68 minutes.`,
  what_if: `What-if analysis for V-101 +2 hour delay scenario: Without intervention — vessel waiting increases from 41 to 96 minutes (+134%), truck waiting from 37 to 64 minutes (+73%), yard Y-A utilization from 71% to 84%. With recommended berth reallocation + truck rescheduling — vessel waiting reduces to 48 minutes, truck waiting reduces to 29 minutes, yard utilization stabilizes at 76%. Net improvement vs. baseline: vessel waiting -43 min, truck waiting -18 min.`,
  general: `I'm analyzing current port operations. The primary active incident is the MV Gujarat Star delay cascade affecting Berth Alpha, 17 cargo units, and 12 truck appointments. Gate Beta is approaching critical congestion. I recommend prioritizing the berth reallocation recommendation currently awaiting your approval.`,
};

function getMockResponse(userMessage) {
  const msg = userMessage.toLowerCase();
  if (msg.includes('vessel') || msg.includes('berth') || msg.includes('eta') || msg.includes('gujarat star')) return MOCK_RESPONSES.vessel_analysis;
  if (msg.includes('cargo') || msg.includes('yard') || msg.includes('teu') || msg.includes('handling')) return MOCK_RESPONSES.cargo_impact;
  if (msg.includes('customs') || msg.includes('document') || msg.includes('packing') || msg.includes('invoice')) return MOCK_RESPONSES.customs_status;
  if (msg.includes('truck') || msg.includes('gate') || msg.includes('appointment') || msg.includes('queue')) return MOCK_RESPONSES.truck_routing;
  if (msg.includes('coordin') || msg.includes('cascade') || msg.includes('impact') || msg.includes('all agent')) return MOCK_RESPONSES.coordination;
  if (msg.includes('what if') || msg.includes('simulate') || msg.includes('scenario')) return MOCK_RESPONSES.what_if;
  return MOCK_RESPONSES.general;
}

function getGraniteMeta() {
  return { mode: AI_MODE, model: MODEL_ID, url: WATSONX_URL, configured: !!(API_KEY && PROJECT_ID) };
}

module.exports = { callGranite, AI_MODE, getGraniteMeta, getCallLog };
