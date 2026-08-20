import React, { useState, useEffect } from 'react';
import { getCargo, getDocuments, uploadDocument, runCustomsAgent } from '../services/api';
import { Badge, Card, SectionTitle, LoadingSpinner, Table, KPICard, Btn } from '../components/UI';

const P = { padding: '20px 24px' };
const DOC_TYPES = ['BILL_OF_LADING', 'COMMERCIAL_INVOICE', 'PACKING_LIST', 'CUSTOMS_DECLARATION', 'SHIPPING_INSTRUCTION'];

export default function CustomsDocs() {
  const [cargo, setCargo] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [uploadState, setUploadState] = useState({ cargo_id: '', doc_type: 'PACKING_LIST', uploading: false, result: null });

  const refresh = () => Promise.all([getCargo(), getDocuments()]).then(([c, d]) => { setCargo(c.data); setDocuments(d.data); setLoading(false); });
  useEffect(() => { refresh(); }, []);

  const handleAnalyze = async () => { setAnalyzing(true); const r = await runCustomsAgent({}); setAnalysis(r.data); setAnalyzing(false); };

  const handleUpload = async () => {
    if (!uploadState.cargo_id || !uploadState.doc_type) return;
    setUploadState(s => ({ ...s, uploading: true }));
    const res = await uploadDocument({ cargo_id: uploadState.cargo_id, doc_type: uploadState.doc_type, content: 'Demo document upload' });
    setUploadState(s => ({ ...s, uploading: false, result: res.data.message }));
    refresh();
  };

  const docCols = [
    { key: 'doc_id', label: 'Doc ID' },
    { key: 'cargo_id', label: 'Cargo' },
    { key: 'doc_type', label: 'Type', render: (v) => v.replace(/_/g, ' ') },
    { key: 'status', label: 'Status', render: (v) => <Badge label={v} status={v === 'VERIFIED' ? 'CLEARED' : v === 'MISSING' ? 'BLOCKED' : 'PENDING'} /> },
    { key: 'missing_fields', label: 'Missing Fields', render: (v) => v?.length > 0 ? <span style={{ fontSize: 11, color: '#facc15' }}>{v.join(', ')}</span> : <span style={{ color: '#4ade80' }}>—</span> },
    { key: 'verified_at', label: 'Verified', render: (v) => v ? new Date(v).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : <span style={{ color: '#f87171' }}>Not verified</span> },
  ];

  if (loading) return <LoadingSpinner label="Loading customs data..." />;

  const verified = documents.filter(d => d.status === 'VERIFIED').length;
  const missing = documents.filter(d => d.status === 'MISSING').length;
  const pending = documents.filter(d => d.status === 'PENDING').length;
  const cargoOnHold = cargo.filter(c => c.customs_status === 'HOLD').length;

  return (
    <div style={P}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 20 }}>
        <KPICard label="Verified Docs" value={verified} color="#4ade80" />
        <KPICard label="Pending Docs" value={pending} color="#facc15" />
        <KPICard label="Missing Docs" value={missing} color="#f87171" />
        <KPICard label="Cargo on Hold" value={cargoOnHold} color="#f87171" />
      </div>

      {/* Upload Document */}
      <Card style={{ marginBottom: 16 }}>
        <SectionTitle>Document Upload — Customs Readiness</SectionTitle>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div>
            <label style={{ fontSize: 11, color: '#475569', display: 'block', marginBottom: 4 }}>Cargo ID</label>
            <select value={uploadState.cargo_id} onChange={e => setUploadState(s => ({ ...s, cargo_id: e.target.value, result: null }))} style={{ background: '#131c2e', border: '1px solid #1e2a3a', color: '#e2e8f0', padding: '7px 12px', borderRadius: 6, fontSize: 13 }}>
              <option value="">Select cargo…</option>
              {cargo.map(c => <option key={c.cargo_id} value={c.cargo_id}>{c.cargo_id} ({c.customs_status})</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize: 11, color: '#475569', display: 'block', marginBottom: 4 }}>Document Type</label>
            <select value={uploadState.doc_type} onChange={e => setUploadState(s => ({ ...s, doc_type: e.target.value, result: null }))} style={{ background: '#131c2e', border: '1px solid #1e2a3a', color: '#e2e8f0', padding: '7px 12px', borderRadius: 6, fontSize: 13 }}>
              {DOC_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
          <Btn variant="primary" onClick={handleUpload} disabled={!uploadState.cargo_id || uploadState.uploading}>
            {uploadState.uploading ? '⟳ Uploading...' : '⬆ Upload & Verify'}
          </Btn>
          {uploadState.result && <span style={{ fontSize: 12, color: '#4ade80' }}>✓ {uploadState.result}</span>}
        </div>
        <div style={{ marginTop: 10, fontSize: 11, color: '#334155' }}>
          ℹ This is a documentation readiness assistant. For demo purposes, uploaded documents are auto-verified. Not a real customs clearance system.
        </div>
      </Card>

      {/* Document Table */}
      <Card style={{ marginBottom: 16 }}>
        <SectionTitle>
          Document Registry
          <Btn variant="primary" onClick={handleAnalyze} disabled={analyzing}>{analyzing ? '⟳ Analyzing...' : '🤖 Run Customs Agent'}</Btn>
        </SectionTitle>
        <Table columns={docCols} data={documents} rowKey="doc_id" />
      </Card>

      {/* Agent Analysis */}
      {analysis?.critical_issues?.length > 0 && (
        <Card>
          <SectionTitle>Critical Documentation Issues</SectionTitle>
          {analysis.critical_issues.map(issue => (
            <div key={issue.cargo_id} style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, padding: '12px 14px', marginBottom: 10 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: '#f87171' }}>{issue.cargo_id}</span>
                <Badge label="BLOCKED" status="BLOCKED" />
                <span style={{ fontSize: 11, color: '#475569' }}>{issue.docs_verified}/{issue.docs_required} docs verified</span>
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>{issue.recommendation}</div>
              {issue.missing_docs?.length > 0 && (
                <div style={{ marginTop: 6, fontSize: 11, color: '#f87171' }}>Missing: {issue.missing_docs.join(', ')}</div>
              )}
              <div style={{ fontSize: 11, color: '#facc15', marginTop: 4 }}>Est. resolution: {issue.estimated_resolution_hours}h</div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
