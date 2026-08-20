import React, { useState, useEffect } from 'react';
import { getVessels, getBerths, runVesselAgent } from '../services/api';
import { Badge, Card, SectionTitle, LoadingSpinner, Table, KPICard, ProgressBar, Btn } from '../components/UI';

const P = { padding: '20px 24px' };

function BerthCard({ berth }) {
  const occ = Math.round(berth.occupancy * 100);
  return (
    <div style={{ background: '#0a0e1a', border: `1px solid ${berth.status === 'AVAILABLE' ? 'rgba(74,222,128,0.2)' : 'rgba(251,146,60,0.2)'}`, borderRadius: 10, padding: '14px 16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#e2e8f0' }}>{berth.name}</div>
          <div style={{ fontSize: 11, color: '#475569' }}>{berth.berth_id} · {berth.capacity} · {berth.length}m · {berth.max_draft}m draft</div>
        </div>
        <Badge label={berth.status} status={berth.status} />
      </div>
      <div style={{ marginBottom: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#64748b', marginBottom: 4 }}>
          <span>Occupancy</span><span style={{ fontWeight: 700, color: occ > 85 ? '#f87171' : '#94a3b8' }}>{occ}%</span>
        </div>
        <ProgressBar value={occ} />
      </div>
      {berth.current_vessel && <div style={{ fontSize: 11, color: '#60a5fa' }}>● Vessel: {berth.current_vessel}</div>}
      <div style={{ fontSize: 10, color: '#334155', marginTop: 4 }}>Types: {berth.compatible_types.join(', ')}</div>
    </div>
  );
}

export default function VesselsBerths() {
  const [vessels, setVessels] = useState([]);
  const [berths, setBerths] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    Promise.all([getVessels(), getBerths()]).then(([v, b]) => {
      setVessels(v.data); setBerths(b.data); setLoading(false);
    });
  }, []);

  const handleAnalyze = async () => {
    setAnalyzing(true);
    const res = await runVesselAgent({});
    setAnalysis(res.data);
    setAnalyzing(false);
  };

  const fmtETA = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    const diff = Math.round((d - Date.now()) / 60000);
    return diff > 0 ? `+${diff}m` : `${diff}m`;
  };

  const cols = [
    { key: 'vessel_id', label: 'ID' },
    { key: 'name', label: 'Vessel Name' },
    { key: 'type', label: 'Type' },
    { key: 'size', label: 'Size' },
    { key: 'status', label: 'Status', render: (v) => <Badge label={v} status={v} /> },
    { key: 'eta', label: 'ETA', render: (v) => <span style={{ color: '#60a5fa', fontSize: 12 }}>{fmtETA(v)}</span> },
    { key: 'delay_minutes', label: 'Delay', render: (v) => v > 0 ? <span style={{ color: '#f87171', fontWeight: 700 }}>+{v}m</span> : <span style={{ color: '#4ade80' }}>On time</span> },
    { key: 'berth', label: 'Berth' },
    { key: 'priority', label: 'Priority', render: (v) => <Badge label={v} status={v} /> },
    { key: 'cargo_volume', label: 'Cargo Vol', render: (v, r) => `${v} ${r.type === 'TANKER' ? 'KL' : 'TEU/MT'}` },
  ];

  if (loading) return <LoadingSpinner label="Loading vessels and berths..." />;

  const delayed = vessels.filter(v => v.delay_minutes > 0);
  const inbound = vessels.filter(v => v.status === 'INBOUND');
  const berthed = vessels.filter(v => v.status === 'BERTHED');

  return (
    <div style={P}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 20 }}>
        <KPICard label="Total Vessels" value={vessels.length} color="#60a5fa" />
        <KPICard label="Inbound" value={inbound.length} color="#a78bfa" />
        <KPICard label="Berthed" value={berthed.length} color="#4ade80" />
        <KPICard label="Delayed" value={delayed.length} color={delayed.length > 0 ? '#f87171' : '#4ade80'} />
      </div>

      {/* Berths */}
      <Card style={{ marginBottom: 16 }}>
        <SectionTitle>Berth Status</SectionTitle>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
          {berths.map(b => <BerthCard key={b.berth_id} berth={b} />)}
        </div>
      </Card>

      {/* Vessel Table */}
      <Card style={{ marginBottom: 16 }}>
        <SectionTitle>
          Vessel Schedule
          <Btn variant="primary" onClick={handleAnalyze} disabled={analyzing}>{analyzing ? '⟳ Analyzing...' : '🤖 Run Vessel Agent'}</Btn>
        </SectionTitle>
        <Table columns={cols} data={vessels} rowKey="vessel_id" />
      </Card>

      {/* Agent Analysis */}
      {analysis && (
        <Card>
          <SectionTitle>Vessel Agent Analysis</SectionTitle>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.06em' }}>Conflicts Detected</div>
              {analysis.conflicts?.length === 0 && <div style={{ fontSize: 13, color: '#4ade80' }}>✓ No berth conflicts</div>}
              {analysis.conflicts?.map((c, i) => (
                <div key={i} style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, padding: '10px 12px', marginBottom: 8 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#f87171' }}>{c.type}</div>
                  <div style={{ fontSize: 12, color: '#94a3b8' }}>{c.vessel_a} ↔ {c.vessel_b} at {c.berth}</div>
                  <div style={{ fontSize: 11, color: '#475569' }}>Gap: {c.gap_minutes} min · Severity: {c.severity}</div>
                </div>
              ))}
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.06em' }}>Vessel Risk Ranking</div>
              {analysis.vessel_risks?.slice(0, 5).map((v, i) => (
                <div key={v.vessel_id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid rgba(30,42,58,0.5)', fontSize: 12 }}>
                  <span style={{ color: '#94a3b8' }}>{i + 1}. {v.vessel_id}</span>
                  <span style={{ color: '#60a5fa' }}>score: {v.risk_score}</span>
                  <Badge label={v.delay_risk} status={v.delay_risk === 'HIGH' ? 'HIGH' : v.delay_risk === 'MEDIUM' ? 'MEDIUM' : 'LOW'} />
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
