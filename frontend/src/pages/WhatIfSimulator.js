import React, { useState } from 'react';
import { runSimulation } from '../services/api';
import { Card, SectionTitle, LoadingSpinner, Btn, KPICard, ProgressBar } from '../components/UI';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const P = { padding: '20px 24px' };

const INTERVENTIONS = [
  { id: 'BERTH_REALLOCATION',    label: 'Berth Reallocation', desc: 'Reassign vessel to available berth' },
  { id: 'TRUCK_RESCHEDULING',    label: 'Truck Rescheduling', desc: 'Shift truck appointments by delay window' },
  { id: 'CARGO_REPRIORITIZATION',label: 'Cargo Reprioritization', desc: 'Reorder cargo handling sequence' },
];

const VESSELS = ['V-101', 'V-102', 'V-103', 'V-104'];
const DELAYS = [30, 60, 90, 120, 180];

function MetricDelta({ label, before, after, unit = 'min', betterLower = true }) {
  const delta = after - before;
  const improved = betterLower ? delta < 0 : delta > 0;
  return (
    <div style={{ background: '#0a0e1a', border: '1px solid #1e2a3a', borderRadius: 8, padding: '14px 16px' }}>
      <div style={{ fontSize: 11, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>{label}</div>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: '#334155', marginBottom: 2 }}>WITHOUT</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#f87171' }}>{before}<span style={{ fontSize: 11 }}>{unit}</span></div>
        </div>
        <div style={{ fontSize: 20, color: improved ? '#4ade80' : '#f87171' }}>{improved ? '→' : '⚠'}</div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: '#334155', marginBottom: 2 }}>WITH AI</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: improved ? '#4ade80' : '#facc15' }}>{after}<span style={{ fontSize: 11 }}>{unit}</span></div>
        </div>
        <div style={{ flex: 1, textAlign: 'right' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: improved ? '#4ade80' : '#f87171' }}>
            {delta > 0 ? '+' : ''}{delta}<span style={{ fontSize: 11 }}>{unit}</span>
          </div>
          <div style={{ fontSize: 10, color: improved ? '#4ade80' : '#f87171' }}>{improved ? '▼ Improvement' : '▲ Worse'}</div>
        </div>
      </div>
    </div>
  );
}

export default function WhatIfSimulator() {
  const [vesselId, setVesselId] = useState('V-101');
  const [delayMinutes, setDelayMinutes] = useState(120);
  const [selectedInterventions, setSelectedInterventions] = useState(['BERTH_REALLOCATION', 'TRUCK_RESCHEDULING']);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const toggleIntervention = (id) => {
    setSelectedInterventions(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
    setResult(null);
  };

  const handleRun = async () => {
    setLoading(true);
    try {
      const res = await runSimulation({ vessel_id: vesselId, delay_minutes: delayMinutes, intervention: selectedInterventions });
      setResult(res.data);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const chartData = result ? [
    { name: 'Vessel Waiting', Baseline: result.baseline.vessel_waiting_min, 'Without AI': result.degraded.vessel_waiting_min, 'With AI': result.optimized.vessel_waiting_min },
    { name: 'Truck Waiting', Baseline: result.baseline.truck_waiting_min, 'Without AI': result.degraded.truck_waiting_min, 'With AI': result.optimized.truck_waiting_min },
    { name: 'Yard Util %', Baseline: result.baseline.yard_utilization_pct, 'Without AI': result.degraded.yard_utilization_pct, 'With AI': result.optimized.yard_utilization_pct },
    { name: 'Gate Util %', Baseline: result.baseline.gate_utilization_pct, 'Without AI': result.degraded.gate_utilization_pct, 'With AI': result.optimized.gate_utilization_pct },
  ] : [];

  const customTooltip = ({ active, payload, label }) => {
    if (!active || !payload) return null;
    return (
      <div style={{ background: '#0d1220', border: '1px solid #1e2a3a', borderRadius: 8, padding: '10px 14px', fontSize: 12 }}>
        <div style={{ color: '#94a3b8', fontWeight: 700, marginBottom: 6 }}>{label}</div>
        {payload.map(p => <div key={p.name} style={{ color: p.color }}>{p.name}: <strong>{p.value}</strong></div>)}
      </div>
    );
  };

  return (
    <div style={P}>
      <div style={{ background: 'rgba(167,139,250,0.06)', border: '1px solid rgba(167,139,250,0.15)', borderRadius: 10, padding: '14px 18px', marginBottom: 20 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#a78bfa' }}>⚡ What-if Simulation Engine</div>
        <div style={{ fontSize: 12, color: '#64748b', marginTop: 3 }}>Model a disruption scenario and compare the impact with and without AI-recommended interventions. Results are simulated projections for demonstration.</div>
      </div>

      {/* Configuration */}
      <Card style={{ marginBottom: 16 }}>
        <SectionTitle>Scenario Configuration</SectionTitle>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16, marginBottom: 16 }}>
          <div>
            <label style={{ fontSize: 11, color: '#475569', display: 'block', marginBottom: 6 }}>Vessel</label>
            <select value={vesselId} onChange={e => { setVesselId(e.target.value); setResult(null); }} style={{ width: '100%', background: '#131c2e', border: '1px solid #1e2a3a', color: '#e2e8f0', padding: '8px 12px', borderRadius: 8, fontSize: 13 }}>
              {VESSELS.map(v => <option key={v} value={v}>{v}{v === 'V-101' ? ' — MV Gujarat Star' : ''}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize: 11, color: '#475569', display: 'block', marginBottom: 6 }}>ETA Delay: <span style={{ color: '#f87171', fontWeight: 700 }}>+{delayMinutes} minutes</span></label>
            <input type="range" min={15} max={240} step={15} value={delayMinutes} onChange={e => { setDelayMinutes(Number(e.target.value)); setResult(null); }} style={{ width: '100%', accentColor: '#60a5fa' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#334155', marginTop: 2 }}>
              <span>15m</span><span>4h</span>
            </div>
          </div>
        </div>

        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 11, color: '#475569', marginBottom: 8 }}>AI Interventions to Apply</div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {INTERVENTIONS.map(intv => (
              <div key={intv.id} onClick={() => toggleIntervention(intv.id)} style={{ cursor: 'pointer', padding: '8px 14px', borderRadius: 8, border: `1px solid ${selectedInterventions.includes(intv.id) ? 'rgba(96,165,250,0.4)' : '#1e2a3a'}`, background: selectedInterventions.includes(intv.id) ? 'rgba(96,165,250,0.1)' : '#0a0e1a', transition: 'all 0.15s' }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: selectedInterventions.includes(intv.id) ? '#60a5fa' : '#94a3b8' }}>
                  {selectedInterventions.includes(intv.id) ? '☑ ' : '☐ '}{intv.label}
                </div>
                <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>{intv.desc}</div>
              </div>
            ))}
          </div>
        </div>

        <Btn variant="warning" onClick={handleRun} disabled={loading} style={{ fontSize: 13, padding: '8px 20px' }}>
          {loading ? '⟳ Running simulation...' : '▶ Run Simulation'}
        </Btn>
      </Card>

      {loading && <LoadingSpinner label="Running simulation engine..." />}

      {result && (
        <>
          {/* Narrative */}
          <Card style={{ marginBottom: 16, borderColor: 'rgba(167,139,250,0.2)' }}>
            <SectionTitle>Simulation Narrative</SectionTitle>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {Object.entries(result.narrative).map(([k, v]) => (
                <div key={k} style={{ fontSize: 13, color: '#94a3b8', lineHeight: 1.6, padding: '8px 12px', background: '#0a0e1a', borderRadius: 8, borderLeft: '3px solid #a78bfa' }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: 4 }}>{k.replace(/_/g, ' ')}</span>
                  {v}
                </div>
              ))}
            </div>
          </Card>

          {/* Before/After Metrics */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 12, marginBottom: 16 }}>
            <MetricDelta label="Vessel Waiting Time" before={result.degraded.vessel_waiting_min} after={result.optimized.vessel_waiting_min} unit="min" />
            <MetricDelta label="Truck Waiting Time" before={result.degraded.truck_waiting_min} after={result.optimized.truck_waiting_min} unit="min" />
            <MetricDelta label="Yard Utilization" before={result.degraded.yard_utilization_pct} after={result.optimized.yard_utilization_pct} unit="%" />
            <MetricDelta label="Gate Utilization" before={result.degraded.gate_utilization_pct} after={result.optimized.gate_utilization_pct} unit="%" />
          </div>

          {/* Improvement Summary KPIs */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 16 }}>
            <KPICard label="Vessel Wait Saved" value={result.improvement.vessel_waiting_min} unit="min" color="#4ade80" />
            <KPICard label="Truck Wait Saved" value={result.improvement.truck_waiting_min} unit="min" color="#4ade80" />
            <KPICard label="Yard Congestion Δ" value={result.improvement.yard_utilization_pct} unit="%" color="#4ade80" />
            <KPICard label="Turnaround Saved" value={result.improvement.turnaround_min} unit="min" color="#4ade80" />
          </div>

          {/* Chart */}
          <Card>
            <SectionTitle>Scenario Comparison Chart</SectionTitle>
            <div style={{ fontSize: 11, color: '#334155', marginBottom: 12 }}>Simulated projection — labeled demo results. Not real-world validated numbers.</div>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2a3a" />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
                <Tooltip content={customTooltip} />
                <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
                <Bar dataKey="Baseline" fill="#475569" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Without AI" fill="#f87171" radius={[3, 3, 0, 0]} />
                <Bar dataKey="With AI" fill="#4ade80" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </>
      )}
    </div>
  );
}
