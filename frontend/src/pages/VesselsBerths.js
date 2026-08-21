import React, { useState, useEffect } from 'react';
import { getVessels, getBerths, getGates, runVesselAgent } from '../services/api';
import { Badge, Card, SectionTitle, LoadingSpinner, Table, KPICard, ProgressBar, Btn } from '../components/UI';

const P = { padding: '20px 24px' };

function PortSchematic({ vessels, berths, gates }) {
  const berthStatusColor = (s) => s === 'AVAILABLE' ? '#4ade80' : s === 'OCCUPIED' ? '#fb923c' : '#facc15';
  const gateStatusColor = (u) => u > 90 ? '#f87171' : u > 75 ? '#fb923c' : '#4ade80';
  const vesselStatusColor = (s) => s === 'BERTHED' ? '#60a5fa' : s === 'INBOUND' ? '#a78bfa' : '#f87171';

  return (
    <Card style={{ marginBottom: 16 }}>
      <SectionTitle>🗺 Port Schematic — Live</SectionTitle>
      <svg viewBox="0 0 900 340" style={{ width: '100%', background: '#060a14', borderRadius: 10, border: '1px solid #1e2a3a' }}>
        {/* Ocean */}
        <defs>
          <linearGradient id="oceanGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0c1929" />
            <stop offset="100%" stopColor="#0f1e30" />
          </linearGradient>
          <pattern id="water" patternUnits="userSpaceOnUse" width="40" height="20">
            <path d="M0 10 Q10 5 20 10 Q30 15 40 10" stroke="#1e3a5f" strokeWidth="0.5" fill="none" opacity="0.4" />
          </pattern>
        </defs>
        <rect x="0" y="0" width="900" height="180" fill="url(#oceanGrad)" />
        <rect x="0" y="0" width="900" height="180" fill="url(#water)" />
        <text x="20" y="20" fontSize="10" fill="#1e3a5f" fontWeight="600">OCEAN — APPROACH CHANNEL</text>

        {/* Quay wall */}
        <rect x="50" y="150" width="800" height="6" fill="#334155" rx="3" />
        <text x="400" y="145" textAnchor="middle" fontSize="9" fill="#475569" fontWeight="600">QUAY WALL</text>

        {/* Berths */}
        {berths.map((b, i) => {
          const x = 80 + i * 190;
          const color = berthStatusColor(b.status);
          return (
            <g key={b.berth_id}>
              <rect x={x} y="100" width="160" height="46" rx="6" fill={`${color}10`} stroke={color} strokeWidth="1.5" />
              <text x={x + 80} y="118" textAnchor="middle" fontSize="11" fill={color} fontWeight="700">{b.name}</text>
              <text x={x + 80} y="133" textAnchor="middle" fontSize="9" fill="#64748b">{b.berth_id} · {b.status}</text>
              {b.current_vessel && (
                <>
                  <rect x={x + 30} y="85" width="100" height="16" rx="4" fill="#60a5fa" opacity="0.2" />
                  <text x={x + 80} y="96" textAnchor="middle" fontSize="9" fill="#60a5fa" fontWeight="600">🚢 {b.current_vessel}</text>
                </>
              )}
            </g>
          );
        })}

        {/* Yard zones */}
        <text x="400" y="195" textAnchor="middle" fontSize="9" fill="#475569" fontWeight="600">CARGO YARD</text>
        {['A', 'B', 'C'].map((zone, i) => (
          <g key={zone}>
            <rect x={150 + i * 220} y="200" width="180" height="35" rx="4" fill="#fb923c10" stroke="#fb923c30" strokeWidth="1" />
            <text x={240 + i * 220} y="222" textAnchor="middle" fontSize="10" fill="#fb923c" fontWeight="600">Zone {zone}</text>
          </g>
        ))}

        {/* Gates */}
        <text x="400" y="260" textAnchor="middle" fontSize="9" fill="#475569" fontWeight="600">GATES</text>
        {gates.map((g, i) => {
          const x = 180 + i * 260;
          const color = gateStatusColor(g.utilization_pct);
          return (
            <g key={g.gate_id}>
              <rect x={x} y="268" width="140" height="40" rx="6" fill={`${color}10`} stroke={color} strokeWidth="1.5" />
              <text x={x + 70} y="286" textAnchor="middle" fontSize="11" fill={color} fontWeight="700">{g.name}</text>
              <text x={x + 70} y="300" textAnchor="middle" fontSize="9" fill="#64748b">{g.utilization_pct}% util · {g.current_queue} in queue</text>
            </g>
          );
        })}

        {/* Inbound vessels in ocean */}
        {vessels.filter(v => v.status === 'INBOUND').map((v, i) => (
          <g key={v.vessel_id}>
            <circle cx={120 + i * 80} cy={50 + (i % 2) * 20} r="12" fill={vesselStatusColor(v.status)} opacity="0.2" stroke={vesselStatusColor(v.status)} strokeWidth="1" />
            <text x={120 + i * 80} y={54 + (i % 2) * 20} textAnchor="middle" fontSize="8" fill={vesselStatusColor(v.status)} fontWeight="600">{v.vessel_id}</text>
            <text x={120 + i * 80} y={70 + (i % 2) * 20} textAnchor="middle" fontSize="7" fill="#64748b">{v.name?.split(' ').pop()}</text>
          </g>
        ))}

        {/* Legend */}
        <g transform="translate(720, 185)">
          <rect x="0" y="0" width="170" height="75" rx="6" fill="#0d122080" stroke="#1e2a3a" />
          <text x="10" y="16" fontSize="9" fill="#94a3b8" fontWeight="700">LEGEND</text>
          <circle cx="18" cy="30" r="5" fill="#60a5fa" /><text x="30" y="34" fontSize="8" fill="#94a3b8">Berthed</text>
          <circle cx="18" cy="45" r="5" fill="#a78bfa" /><text x="30" y="49" fontSize="8" fill="#94a3b8">Inbound</text>
          <circle cx="90" cy="30" r="5" fill="#4ade80" /><text x="102" y="34" fontSize="8" fill="#94a3b8">Available</text>
          <circle cx="90" cy="45" r="5" fill="#fb923c" /><text x="102" y="49" fontSize="8" fill="#94a3b8">Occupied</text>
          <circle cx="18" cy="60" r="5" fill="#f87171" /><text x="30" y="64" fontSize="8" fill="#94a3b8">Delayed/Full</text>
        </g>
      </svg>
    </Card>
  );
}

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
  const [gates, setGates] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    Promise.all([getVessels(), getBerths(), getGates()]).then(([v, b, g]) => {
      setVessels(v.data); setBerths(b.data); setGates(g.data); setLoading(false);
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

      <PortSchematic vessels={vessels} berths={berths} gates={gates} />

      <Card style={{ marginBottom: 16 }}>
        <SectionTitle>Berth Status</SectionTitle>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
          {berths.map(b => <BerthCard key={b.berth_id} berth={b} />)}
        </div>
      </Card>

      <Card style={{ marginBottom: 16 }}>
        <SectionTitle>
          Vessel Schedule
          <Btn variant="primary" onClick={handleAnalyze} disabled={analyzing}>{analyzing ? '⟳ Analyzing...' : '🤖 Run Vessel Agent'}</Btn>
        </SectionTitle>
        <Table columns={cols} data={vessels} rowKey="vessel_id" />
      </Card>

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
