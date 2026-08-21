// Agent 3: Customs Documentation Agent
const { state } = require('../store');
const { callGranite } = require('../services/granite');

function analyzeDocumentation(cargoIds = null) {
  const docs = state.documents;
  const cargo = state.cargo;

  const targetCargo = cargoIds ? cargo.filter(c => cargoIds.includes(c.cargo_id)) : cargo;

  const documentationStatus = targetCargo.map(c => {
    const cargoDocs = docs.filter(d => d.cargo_id === c.cargo_id);
    const required = ['BILL_OF_LADING', 'COMMERCIAL_INVOICE', 'PACKING_LIST'];
    const missingDocs = required.filter(r => !cargoDocs.find(d => d.doc_type === r));
    const pendingDocs = cargoDocs.filter(d => d.status === 'PENDING').map(d => ({
      doc_type: d.doc_type,
      missing_fields: d.missing_fields,
    }));
    const verifiedCount = cargoDocs.filter(d => d.status === 'VERIFIED').length;
    const allVerified = missingDocs.length === 0 && pendingDocs.length === 0;

    let clearance_status, estimated_resolution_hours;
    if (allVerified) {
      clearance_status = 'READY';
      estimated_resolution_hours = 0;
    } else if (missingDocs.length > 0) {
      clearance_status = 'BLOCKED';
      estimated_resolution_hours = missingDocs.length * 2 + pendingDocs.length;
    } else {
      clearance_status = 'PARTIAL';
      estimated_resolution_hours = pendingDocs.length * 0.5;
    }

    return {
      cargo_id: c.cargo_id,
      vessel_id: c.vessel_id,
      clearance_status,
      docs_verified: verifiedCount,
      docs_required: required.length,
      missing_docs: missingDocs,
      pending_docs: pendingDocs,
      estimated_resolution_hours,
      customs_status: c.customs_status,
      recommendation: missingDocs.length > 0
        ? `Urgent: Obtain ${missingDocs.join(', ')} from shipper/freight forwarder before dispatch.`
        : pendingDocs.length > 0
        ? `Resolve ${pendingDocs.length} pending document issues: ${pendingDocs.map(d => d.doc_type).join(', ')}`
        : 'Documentation complete. Ready for dispatch.',
    };
  });

  const criticalIssues = documentationStatus.filter(d => d.clearance_status === 'BLOCKED');
  const partialIssues = documentationStatus.filter(d => d.clearance_status === 'PARTIAL');

  const log = {
    agent: 'CUSTOMS_AGENT',
    timestamp: new Date().toISOString(),
    status: 'COMPLETE',
    cargo_analyzed: targetCargo.length,
    clearance_ready: documentationStatus.filter(d => d.clearance_status === 'READY').length,
    blocked: criticalIssues.length,
    partial: partialIssues.length,
  };
  state.agentLogs.push(log);

  return { documentation_status: documentationStatus, critical_issues: criticalIssues, partial_issues: partialIssues, summary: log };
}

async function getCustomsAnalysisNL(question) {
  const systemPrompt = `You are the Customs Documentation Agent for an AI Port Operations Control Tower. You specialize in trade documentation, customs clearance, and documentation compliance for maritime cargo. Answer with specific cargo IDs, document types, and resolution timelines. Current documentation state: ${JSON.stringify(state.documents.map(d => ({ id: d.doc_id, cargo: d.cargo_id, type: d.doc_type, status: d.status, missing: d.missing_fields })))}`;
  return callGranite(systemPrompt, question);
}

module.exports = { analyzeDocumentation, getCustomsAnalysisNL };
