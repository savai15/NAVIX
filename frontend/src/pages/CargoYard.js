import React, { useState, useEffect } from 'react';
import { getCargo, runCargoAgent } from '../services/api';
import { Badge, Card, SectionTitle, LoadingSpinner, Table, KPICard, Btn } from '../components/UI';

const P = { padding: '20px 24px' };

export default function CargoYard() {
  const [cargo, setCargo] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [filter, setFilter] = useState('ALL');

  useEffect(() => { getCargo().then(r => { setCargo(r.data); setLoading(false); }); }, []);

  const handleAnalyze = async () => {
    setAnalyzing(true);
    const res = await runCargoAgent({ vessel_ids: ['V-101'] });
    setAnalysis(res.data);
    setAnalyzing(false);
  };

  const filtered = filter === 'ALL' ? cargo : cargo.filter(c => c.customs_status === filter || c.readiness === filter);

  const cols = [
    { key: 'cargo_id', label: 'ID' },
    { key: 'vessel_id', label: 'Vessel' },
    { key: 'type', label: 'Type' },
    { key: 'quantity', label: 'Qty', render: (v, r) => `${v} ${r.unit}` },
    { key: 'priority', label: 'Priority', render: (v) => <Badge label={v} status={v} /> },
    { key: 'customs_status', label: 'Customs', render: (v) => <Badge label={v} status={v} /> },
    { key: 'readiness', label: 'Readiness', render: (v) => <Badge label={v} status={v} /> },
    { key: 'yard_location', label: 'Yard Loc.' },
    { key: 'owner', label: 'Owner' },
    { key: 'delivery_deadline', label: 'Deadline', render: (v) => { const d = new Date(v); const diff = Math.round((d - Date.now()) / 3600000); return <span style={{ color: diff < 12 ? '#f87171' : diff < 24 ? '#facc15' : '#94a3b8', fontSize: 11 }}>{diff > 0 ? `+${diff}h` : `${diff}h`}</span>; } },
  ];

  if (loading) return <LoadingSpinner label="Loading cargo data..." />;

  const ready = cargo.filter(c => c.readiness === 'READY' && c.customs_status === 'CLEARED').length;
  const blocked = cargo.filter(c => c.readiness === 'BLOCKED' || c.customs_status === 'HOLD').length;
  const partial = cargo.filter(c => c.readiness === 'PARTIAL').length;

  return (
    <div style={P}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 20 }}>
        <KPICard label="Total Cargo" value={cargo.length} color="#60a5fa" sub="units" />
        <KPICard label="Ready" value={ready} color="#4ade80" />
        <KPICard label="Blocked" value={blocked} color="#f87171" />
        <KPICard label="Partial" value={partial} color="#facc15" />
      </div>

      {/* Yard Zone Overview */}
      {analysis?.yard_zones && (
        <Card style={{ marginBottom: 16 }}>
          <SectionTitle>Yard Zone Congestion</SectionTitle>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12 }}>
            {Object.entries(analysis.yard_zones).map(([zone, data]) => (
              <div key={zone} style={{ background: '#0a0e1a', border: '1px solid #1e2a3a', borderRadius: 8, padding: '12px 14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#e2e8f0' }}>Zone {zone}</span>
                  <Badge label={data.congestion_risk} status={data.congestion_risk} />
                </div>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>{data.utilization_pct}% utilized</div>
                <div style={{ fontSize: 11, color: '#475569' }}>{data.teu} TEU · {data.count} units</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card style={{ marginBottom: 16 }}>
        <SectionTitle>
          Cargo Inventory
          <div style={{ display: 'flex', gap: 6 }}>
            {['ALL', 'CLEARED', 'PENDING', 'HOLD', 'READY', 'BLOCKED'].map(f => (
              <button key={f} onClick={() => setFilter(f)} style={{ fontSize: 11, padding: '3px 10px', borderRadius: 12, background: filter === f ? 'rgba(96,165,250,0.15)' : 'transparent', color: filter === f ? '#60a5fa' : '#475569', border: `1px solid ${filter === f ? 'rgba(96,165,250,0.3)' : '#1e2a3a'}`, cursor: 'pointer' }}>{f}</button>
            ))}
            <Btn variant="primary" onClick={handleAnalyze} disabled={analyzing} style={{ marginLeft: 8 }}>{analyzing ? '⟳' : '🤖 Analyze'}</Btn>
          </div>
        </SectionTitle>
        <Table columns={cols} data={filtered} rowKey="cargo_id" />
      </Card>

      {/* Priority Sequence */}
      {analysis?.priority_sequence?.length > 0 && (
        <Card>
          <SectionTitle>AI Recommended Handling Sequence</SectionTitle>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {analysis.priority_sequence.map((c, i) => (
              <div key={c.cargo_id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 12px', background: '#0a0e1a', borderRadius: 8, border: '1px solid #1e2a3a' }}>
                <span style={{ fontSize: 20, fontWeight: 800, color: '#1e2a3a', minWidth: 28 }}>{i + 1}</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#60a5fa' }}>{c.cargo_id}</span>
                <span style={{ fontSize: 12, color: '#94a3b8' }}>{c.vessel_id}</span>
                <Badge label={c.priority} status={c.priority} />
                <span style={{ fontSize: 12, color: '#64748b' }}>{c.quantity} {c.unit}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
