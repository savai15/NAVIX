import React, { useState, useEffect, useCallback } from 'react';
import { getKPIs, getAlerts, getRecommendations, triggerScenario, approveRecommendation, rejectRecommendation, acknowledgeAlert, resetState, runOrchestration } from '../services/api';
import { KPICard, Card, Badge, Btn, SectionTitle, LoadingSpinner, ProgressBar } from '../components/UI';
import useEventStream from '../services/useEventStream';

const P = { padding: '20px 24px' };

function CascadeGraph({ chain }) {
  if (!chain || chain.length === 0) return null;
  const domainColors = { VESSEL: '#60a5fa', BERTH: '#a78bfa', CARGO: '#fb923c', CUSTOMS: '#facc15', TRUCK: '#4ade80', GATE: '#f87171' };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
      {chain.map((node, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 0 }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 30, flexShrink: 0 }}>
            <div style={{ width: 12, height: 12, borderRadius: '50%', background: domainColors[node.domain] || '#60a5fa', border: `2px solid ${node.mitigated ? '#4ade80' : domainColors[node.domain]}`, marginTop: 8, flexShrink: 0, boxShadow: node.mitigated ? '0 0 8px #4ade80' : 'none' }} />
            {i < chain.length - 1 && <div style={{ width: 2, height: 28, background: node.mitigated ? '#4ade80' : '#1e2a3a' }} />}
          </div>
          <div style={{ flex: 1, padding: '6px 0 6px 10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 10, fontWeight: 700, color: domainColors[node.domain], textTransform: 'uppercase', letterSpacing: '0.06em' }}>{node.domain}</span>
              <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600 }}>{node.node}</span>
              {node.mitigated && <span style={{ fontSize: 10, color: '#4ade80', fontWeight: 700 }}>✓ MITIGATED</span>}
            </div>
            <div style={{ fontSize: 11, color: '#475569' }}>{node.entity} · {node.impact}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function RecommendationCard({ rec, onApprove, onReject }) {
  const [expanded, setExpanded] = useState(false);
  const sevColors = { CRITICAL: '#f87171', HIGH: '#fb923c', MEDIUM: '#facc15' };
  const c = sevColors[rec.priority] || '#60a5fa';
  return (
    <div style={{ background: '#0a0e1a', border: `1px solid ${c}33`, borderLeft: `3px solid ${c}`, borderRadius: 10, padding: '14px 18px', marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
            <Badge label={rec.priority} status={rec.priority} />
            <span style={{ fontSize: 11, color: '#475569' }}>{rec.type.replace(/_/g, ' ')}</span>
            <span style={{ fontSize: 11, color: '#4ade80', fontWeight: 700 }}>{Math.round(rec.confidence * 100)}% confidence</span>
          </div>
          <div style={{ fontSize: 14, fontWeight: 600, color: '#e2e8f0', marginBottom: 6 }}>{rec.title}</div>
          <div style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.5 }}>{rec.description}</div>
        </div>
        <div style={{ display: 'flex', gap: 6, flexShrink: 0, flexDirection: 'column' }}>
          <Btn variant="success" onClick={onApprove} disabled={rec.status !== 'PENDING'}>✓ Approve</Btn>
          <Btn variant="danger" onClick={onReject} disabled={rec.status !== 'PENDING'}>✕ Reject</Btn>
          <Btn variant="ghost" onClick={() => setExpanded(v => !v)}>{expanded ? '↑ Less' : '↓ Why?'}</Btn>
        </div>
      </div>
      {expanded && (
        <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid #1e2a3a' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Why this recommendation?</div>
              {rec.why?.map((w, i) => <div key={i} style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>• {w}</div>)}
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Expected Impact</div>
              {rec.expected_impact && Object.entries(rec.expected_impact).map(([k, v]) => (
                <div key={k} style={{ fontSize: 12, marginBottom: 4 }}>
                  <span style={{ color: '#64748b' }}>{k.replace(/_/g, ' ')}:</span>
                  <span style={{ color: v < 0 ? '#4ade80' : '#fb923c', fontWeight: 600, marginLeft: 6 }}>{v > 0 ? '+' : ''}{v}{k.includes('pct') ? '%' : ' min'}</span>
                </div>
              ))}
              <div style={{ marginTop: 8 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Agents Involved</div>
                {rec.agents_involved?.map(a => <div key={a} style={{ fontSize: 11, color: '#60a5fa', marginBottom: 2 }}>● {a.replace(/_/g, ' ')}</div>)}
              </div>
            </div>
          </div>
          {rec.risks?.length > 0 && (
            <div style={{ marginTop: 10, fontSize: 12, color: '#facc15' }}>
              ⚠ Risks: {rec.risks.join(' · ')}
            </div>
          )}
        </div>
      )}
      {rec.status !== 'PENDING' && (
        <div style={{ marginTop: 10, fontSize: 11, color: rec.status === 'APPROVED' ? '#4ade80' : '#f87171', fontWeight: 700 }}>
          {rec.status === 'APPROVED' ? `✓ Approved by ${rec.approved_by}` : `✕ Rejected by ${rec.rejected_by}`}
        </div>
      )}
    </div>
  );
}

export default function ControlTower() {
  const [kpis, setKpis] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [orchestration, setOrchestration] = useState(null);
  const [loading, setLoading] = useState(true);
  const [demoRunning, setDemoRunning] = useState(false);
  const [demoTriggered, setDemoTriggered] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const [k, a, r] = await Promise.all([getKPIs(), getAlerts(), getRecommendations()]);
      setKpis(k.data);
      setAlerts(a.data);
      setRecommendations(r.data);
    } catch (err) { console.error(err); }
    setLoading(false);
  }, []);

  // SSE — real-time push updates
  const { lastUpdated, connected } = useEventStream(useCallback((event) => {
    if (event.type === 'snapshot') {
      setKpis(event.data.kpis); setAlerts(event.data.alerts); setRecommendations(event.data.recommendations);
    } else if (event.type === 'kpi') {
      setKpis(event.data.kpis);
    } else if (event.type === 'alert_acknowledged') {
      setAlerts(prev => prev.map(a => a.alert_id === event.data.alert_id ? { ...a, acknowledged: true } : a));
    } else if (event.type === 'recommendation') {
      refresh(); // full refresh for recommendation changes
    } else if (event.type === 'scenario' || event.type === 'state_reset' || event.type === 'state_change') {
      refresh();
    }
  }, [refresh]));

  useEffect(() => { refresh(); }, [refresh]);

  const handleScenario = async (scenarioId) => {
    setDemoRunning(true);
    try {
      const res = await triggerScenario(scenarioId);
      if (res.data.orchestration) setOrchestration(res.data.orchestration);
      setDemoTriggered(true);
      await refresh();
    } catch (err) { console.error(err); }
    setDemoRunning(false);
  };

  const SCENARIOS = [
    { id: 'vessel_delay', icon: '⚓', label: 'Vessel Delay', color: '#f87171' },
    { id: 'customs_hold', icon: '📋', label: 'Customs Hold', color: '#facc15' },
    { id: 'gate_surge', icon: '🚛', label: 'Gate Surge', color: '#fb923c' },
    { id: 'peak_season', icon: '📈', label: 'Peak Season', color: '#a78bfa' },
  ];

  const handleApprove = async (rec) => {
    await approveRecommendation(rec.rec_id, 'Port Manager');
    await refresh();
    const orch = await runOrchestration({ vessel_id: 'V-101' });
    setOrchestration(orch.data);
  };
  const handleReject = async (rec) => { await rejectRecommendation(rec.rec_id, 'Port Manager'); refresh(); };
  const handleAck = async (alertId) => { await acknowledgeAlert(alertId); refresh(); };
  const handleReset = async () => { await resetState(); setDemoTriggered(false); setOrchestration(null); refresh(); };

  if (loading) return <LoadingSpinner label="Initializing Port AI Control Tower..." />;

  const congestion = kpis?.congestion_score;
  const congestionColor = congestion?.level === 'CRITICAL' ? '#f87171' : congestion?.level === 'HIGH' ? '#fb923c' : congestion?.level === 'MEDIUM' ? '#facc15' : '#4ade80';
  const pendingRecs = recommendations.filter(r => r.status === 'PENDING');
  const activeAlerts = alerts.filter(a => !a.acknowledged);

  return (
    <div style={P}>
      {/* Scenario Library */}
      <div style={{ background: 'rgba(96,165,250,0.06)', border: '1px solid rgba(96,165,250,0.15)', borderRadius: 10, padding: '12px 18px', marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: demoTriggered ? 0 : 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#60a5fa' }}>⚡ SCENARIO LIBRARY</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 10, color: connected ? '#4ade80' : '#f87171', fontWeight: 600 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: connected ? '#4ade80' : '#f87171', boxShadow: connected ? '0 0 6px #4ade80' : 'none' }} />
              {connected ? 'LIVE' : 'OFFLINE'}
            </span>
            <span style={{ fontSize: 10, color: '#334155' }}>Updated {Math.round((Date.now() - lastUpdated.getTime()) / 1000)}s ago</span>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <Btn variant="ghost" onClick={refresh} style={{ padding: '4px 10px', fontSize: 11 }}>↻ Refresh</Btn>
            {demoTriggered && <Btn variant="ghost" onClick={handleReset}>↺ Reset</Btn>}
          </div>
        </div>
        {!demoTriggered && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {SCENARIOS.map(s => (
              <button key={s.id} onClick={() => handleScenario(s.id)} disabled={demoRunning} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 8, background: `${s.color}10`, border: `1px solid ${s.color}30`, color: s.color, cursor: demoRunning ? 'not-allowed' : 'pointer', opacity: demoRunning ? 0.5 : 1, fontSize: 12, fontWeight: 600, transition: 'all 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.background = `${s.color}20`; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = `${s.color}10`; e.currentTarget.style.transform = 'none'; }}>
                <span style={{ fontSize: 14 }}>{s.icon}</span> {s.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12, marginBottom: 20 }}>
        <KPICard label="Active Vessels" value={kpis?.active_vessels} color="#60a5fa" sub="in port" />
        <KPICard label="Berth Utilization" value={kpis?.berth_utilization_pct} unit="%" color={kpis?.berth_utilization_pct > 80 ? '#fb923c' : '#60a5fa'} />
        <KPICard label="Yard Utilization" value={kpis?.yard_utilization_pct} unit="%" color={kpis?.yard_utilization_pct > 75 ? '#facc15' : '#60a5fa'} />
        <KPICard label="Truck Queue" value={kpis?.truck_queue} color="#60a5fa" sub="at gate" />
        <KPICard label="Vessel Turnaround" value={kpis?.avg_vessel_turnaround_min} unit="min" color="#a78bfa" />
        <KPICard label="Truck Turnaround" value={kpis?.avg_truck_turnaround_min} unit="min" color="#a78bfa" />
        <KPICard label="Active Incidents" value={kpis?.high_risk_operations} color={kpis?.high_risk_operations > 2 ? '#f87171' : '#4ade80'} sub="high/critical" />
      </div>

      {/* Main grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 16 }}>
        {/* Left column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Congestion score */}
          <Card>
            <SectionTitle>Overall Congestion Score</SectionTitle>
            <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 52, fontWeight: 800, color: congestionColor, lineHeight: 1 }}>{congestion?.overall_score}</div>
                <div style={{ fontSize: 11, color: congestionColor, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', marginTop: 4 }}>{congestion?.level}</div>
              </div>
              <div style={{ flex: 1 }}>
                {congestion?.factors && Object.entries(congestion.factors).map(([k, f]) => (
                  <div key={k} style={{ marginBottom: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#94a3b8', marginBottom: 4 }}>
                      <span>{k.replace(/_/g, ' ').toUpperCase()} <span style={{ color: '#475569' }}>({f.weight})</span></span>
                      <span>{f.value}</span>
                    </div>
                    <ProgressBar value={f.score} />
                  </div>
                ))}
              </div>
            </div>
          </Card>

          {/* AI Recommendations */}
          <Card>
            <SectionTitle>
              AI Recommendations — Human Approval Required
              {pendingRecs.length > 0 && <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 12, background: 'rgba(239,68,68,0.12)', color: '#f87171', fontWeight: 700 }}>{pendingRecs.length} pending</span>}
            </SectionTitle>
            {recommendations.length === 0 && <div style={{ fontSize: 13, color: '#475569', padding: '20px 0' }}>No active recommendations. Trigger the demo scenario to generate one.</div>}
            {recommendations.map(rec => (
              <RecommendationCard key={rec.rec_id} rec={rec} onApprove={() => handleApprove(rec)} onReject={() => handleReject(rec)} />
            ))}
          </Card>

          {/* Cascading Impact */}
          {orchestration?.cascade_chain && (
            <Card>
              <SectionTitle>Cascading Impact Chain</SectionTitle>
              <div style={{ fontSize: 12, color: '#475569', marginBottom: 12 }}>
                Disruption origin: <span style={{ color: '#60a5fa', fontWeight: 600 }}>{orchestration.trigger?.name}</span> · {orchestration.trigger?.delay_minutes} min delay
              </div>
              <CascadeGraph chain={orchestration.cascade_chain} />
            </Card>
          )}
        </div>

        {/* Right column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Active Alerts */}
          <Card>
            <SectionTitle>
              Active Alerts
              {activeAlerts.length > 0 && <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 12, background: 'rgba(239,68,68,0.12)', color: '#f87171', fontWeight: 700 }}>{activeAlerts.length}</span>}
            </SectionTitle>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {activeAlerts.slice(0, 6).map(alert => (
                <div key={alert.alert_id} style={{ background: '#0a0e1a', border: '1px solid #1e2a3a', borderRadius: 8, padding: '10px 12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Badge label={alert.severity} status={alert.severity} />
                    <button onClick={() => handleAck(alert.alert_id)} style={{ fontSize: 10, color: '#475569', background: 'none', border: 'none', cursor: 'pointer' }}>✓ ack</button>
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#e2e8f0', marginTop: 5 }}>{alert.title}</div>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 3, lineHeight: 1.4 }}>{alert.message.slice(0, 90)}{alert.message.length > 90 ? '…' : ''}</div>
                  <div style={{ fontSize: 10, color: '#334155', marginTop: 5 }}>● {alert.agent?.replace(/_/g, ' ')}</div>
                </div>
              ))}
              {activeAlerts.length === 0 && <div style={{ fontSize: 13, color: '#4ade80', padding: '10px 0' }}>✓ No active alerts</div>}
            </div>
          </Card>

          {/* Port Flow Diagram */}
          <Card>
            <SectionTitle>Live Port Flow</SectionTitle>
            {[
              { label: 'Vessels Inbound', value: 4, max: 8, color: '#60a5fa' },
              { label: 'Berths Occupied', value: kpis?.berth_utilization_pct, max: 100, color: kpis?.berth_utilization_pct > 80 ? '#fb923c' : '#4ade80', suffix: '%' },
              { label: 'Yard Utilization', value: kpis?.yard_utilization_pct, max: 100, color: kpis?.yard_utilization_pct > 75 ? '#facc15' : '#4ade80', suffix: '%' },
              { label: 'Gate G-2 Load', value: 91, max: 100, color: '#f87171', suffix: '%' },
              { label: 'Trucks at Gate', value: kpis?.truck_queue, max: 20, color: '#a78bfa' },
            ].map(item => (
              <div key={item.label} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#94a3b8', marginBottom: 5 }}>
                  <span>{item.label}</span>
                  <span style={{ color: item.color, fontWeight: 600 }}>{item.value}{item.suffix || ''}</span>
                </div>
                <ProgressBar value={item.value} max={item.max || 100} color={item.color} />
              </div>
            ))}
          </Card>

          {/* Agent Activity */}
          {orchestration && (
            <Card>
              <SectionTitle>Agent Activity</SectionTitle>
              {[
                { name: 'Vessel Agent', status: 'COMPLETE', detail: `${orchestration.vessel_agent?.conflicts} conflicts found` },
                { name: 'Cargo Agent', status: 'COMPLETE', detail: `${orchestration.cargo_agent?.affected} units affected` },
                { name: 'Customs Agent', status: orchestration.customs_agent?.blocked > 0 ? 'WARNING' : 'COMPLETE', detail: `${orchestration.customs_agent?.blocked} blocked` },
                { name: 'Truck Agent', status: 'COMPLETE', detail: `${orchestration.truck_agent?.rescheduling_needed} to reschedule` },
                { name: 'Control Agent', status: 'COMPLETE', detail: 'Recommendation generated' },
              ].map(agent => (
                <div key={agent.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid rgba(30,42,58,0.5)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: agent.status === 'COMPLETE' ? '#4ade80' : agent.status === 'WARNING' ? '#facc15' : '#f87171', display: 'inline-block' }} />
                    <span style={{ fontSize: 12, color: '#94a3b8' }}>{agent.name}</span>
                  </div>
                  <span style={{ fontSize: 11, color: '#475569' }}>{agent.detail}</span>
                </div>
              ))}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
