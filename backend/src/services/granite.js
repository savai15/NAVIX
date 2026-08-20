// IBM Granite integration with demo/mock fallback
const fetch = require('node-fetch');

const AI_MODE = process.env.AI_MODE || 'demo';

async function getIBMToken() {
  const resp = await fetch('https://iam.cloud.ibm.com/identity/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `apikey=${process.env.IBM_WATSONX_API_KEY}&grant_type=urn:ibm:params:oauth:grant-type:apikey`,
  });
  const data = await resp.json();
  return data.access_token;
}

async function callGranite(systemPrompt, userMessage) {
  if (AI_MODE === 'demo') {
    return getMockResponse(userMessage);
  }
  try {
    const token = await getIBMToken();
    const url = `${process.env.IBM_WATSONX_URL}/ml/v1/text/generation?version=2023-05-29`;
    const body = {
      model_id: process.env.IBM_GRANITE_MODEL_ID || 'ibm/granite-13b-chat-v2',
      project_id: process.env.IBM_WATSONX_PROJECT_ID,
      input: `<|system|>\n${systemPrompt}\n<|user|>\n${userMessage}\n<|assistant|>`,
      parameters: { decoding_method: 'greedy', max_new_tokens: 512, temperature: 0.2 },
    };
    const resp = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await resp.json();
    return data.results?.[0]?.generated_text || getMockResponse(userMessage);
  } catch (err) {
    console.warn('[Granite] Live call failed, falling back to demo mode:', err.message);
    return getMockResponse(userMessage);
  }
}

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

module.exports = { callGranite, AI_MODE };
