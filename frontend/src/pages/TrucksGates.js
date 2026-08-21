import React, { useState, useEffect } from 'react';
import { getTrucks, getGates, runTruckAgent } from '../services/api';
import { Badge, Card, SectionTitle, LoadingSpinner, Table, KPICard, Btn, ProgressBar } from '../components/UI';
import useEventStream from '../services/useEventStream';

const P = { padding: '20px 24px' };

function GateCard({ gate }) {
  const riskColor = gate.utilization_pct > 85 ? '#f87171' : gate.utilization_pct > 70 ? '#facc15' : '#4ade80';
  return (
    <div style={{ background: '#0a0e1a', border: `1px solid rgba(30,42,58,0.9)`, borderRadius: 10, padding: '14px 16px', borderTop: `3px solid ${riskColor}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: '#e2e8f0' }}>{gate.name}</div>
        <Badge label={gate.status} status={gate.status === 'OPEN' ? 'AVAILABLE' : 'CRITICAL'} />
      </div>
      <div style={{ marginBottom: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#64748b', marginBottom: 4 }}>
          <span>Utilization</span><span style={{ color: riskColor, fontWeight: 700 }}>{gate.utilization_pct}%</span>
        </div>
        <ProgressBar value={gate.utilization_pct} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 11, color: '#64748b' }}>
        <div>Queue: <span style={{ color: '#94a3b8', fontWeight: 600 }}>{gate.current_queue} trucks</span></div>
        <div>Capacity: <span style={{ color: '#94a3b8', fontWeight: 600 }}>{gate.capacity_per_hour}/hr</span></div>
        <div>Avg proc: <span style={{ color: '#94a3b8', fontWeight: 600 }}>{gate.avg_processing_min} min</span></div>
      </div>
    </div>
  );
}

export default function TrucksGates() {
  const [trucks, setTrucks] = useState([]);
  const [gates, setGates] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const { connected } = useEventStream(() => {
    Promise.all([getTrucks(), getGates()]).then(([t, g]) => { setTrucks(t.data); setGates(g.data); });
  });

  useEffect(() => {
    Promise.all([getTrucks(), getGates()]).then(([t, g]) => {
      setTrucks(t.data); setGates(g.data); setLoading(false);
    });
  }, []);

  const handleAnalyze = async () => {
    setAnalyzing(true);
    const res = await runTruckAgent({ cargo_ids: ['C-203', 'C-206', 'C-211', 'C-209'] });
    setAnalysis(res.data);
    setAnalyzing(false);
  };

  const fmtTime = (iso) => { try { return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); } catch { return '—'; } };

  const cols = [
    { key: 'truck_id', label: 'Truck ID' },
    { key: 'plate', label: 'Plate' },
    { key: 'driver', label: 'Driver' },
    { key: 'cargo_id', label: 'Cargo' },
    { key: 'appointment', label: 'Appointment', render: (v) => <span style={{ color: '#60a5fa', fontSize: 12 }}>{fmtTime(v)}</span> },
    { key: 'gate', label: 'Gate' },
    { key: 'status', label: 'Status', render: (v) => <Badge label={v.replace('_', ' ')} status={v} /> },
    { key: 'waiting_time', label: 'Wait', render: (v) => v > 0 ? <span style={{ color: '#f87171', fontWeight: 700 }}>{v} min</span> : <span style={{ color: '#4ade80' }}>—</span> },
  ];

  if (loading) return <LoadingSpinner label="Loading trucks and gates..." />;

  const atGate = trucks.filter(t => t.status === 'AT_GATE');
  const scheduled = trucks.filter(t => t.status === 'SCHEDULED');
  const totalWait = trucks.reduce((s, t) => s + (t.waiting_time || 0), 0);

  return (
    <div style={P}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: connected ? '#4ade80' : '#f87171' }}>
          <span style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: connected ? '#4ade80' : '#f87171', marginRight: 4 }} />
          {connected ? 'LIVE' : 'OFFLINE'}
        </span>
        <Btn variant="ghost" onClick={() => Promise.all([getTrucks(), getGates()]).then(([t, g]) => { setTrucks(t.data); setGates(g.data); })} style={{ fontSize: 11, padding: '3px 10px' }}>↻ Refresh</Btn>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 20 }}>
        <KPICard label="Total Trucks" value={trucks.length} color="#60a5fa" />
        <KPICard label="At Gate" value={atGate.length} color="#fb923c" />
        <KPICard label="Scheduled" value={scheduled.length} color="#a78bfa" />
        <KPICard label="Total Wait" value={totalWait} unit="min" color={totalWait > 60 ? '#f87171' : '#4ade80'} />
      </div>

      {/* Gates */}
      <Card style={{ marginBottom: 16 }}>
        <SectionTitle>Gate Status</SectionTitle>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
          {gates.map(g => <GateCard key={g.gate_id} gate={g} />)}
        </div>
      </Card>

      <Card style={{ marginBottom: 16 }}>
        <SectionTitle>
          Truck Appointments
          <Btn variant="primary" onClick={handleAnalyze} disabled={analyzing}>{analyzing ? '⟳ Analyzing...' : '🤖 Run Truck Agent'}</Btn>
        </SectionTitle>
        <Table columns={cols} data={trucks} rowKey="truck_id" />
      </Card>

      {/* Rescheduling Recommendations */}
      {analysis?.reschedule_recommendations?.length > 0 && (
        <Card>
          <SectionTitle>AI Rescheduling Recommendations</SectionTitle>
          {analysis.reschedule_recommendations.map(rec => (
            <div key={rec.truck_id} style={{ background: '#0a0e1a', border: '1px solid rgba(250,204,21,0.2)', borderRadius: 8, padding: '10px 14px', marginBottom: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#facc15' }}>{rec.truck_id}</span>
                <span style={{ fontSize: 11, color: '#475569' }}>Cargo: {rec.cargo_id} · Gate: {rec.gate}</span>
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
                Current: <span style={{ color: '#60a5fa' }}>{fmtTime(rec.current_appointment)}</span>
                &nbsp;→&nbsp;
                Recommended: <span style={{ color: '#4ade80', fontWeight: 700 }}>{fmtTime(rec.recommended_appointment)}</span>
                &nbsp;(+{rec.delay_hours}h)
              </div>
              <div style={{ fontSize: 11, color: '#475569', marginTop: 3 }}>Reason: {rec.reason}</div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
