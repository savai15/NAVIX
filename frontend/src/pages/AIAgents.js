import React, { useState, useEffect } from 'react';
import { getAgentLogs, runVesselAgent, runCargoAgent, runCustomsAgent, runTruckAgent, runOrchestration, exportAgentLogs, getIncidentReport, getGraniteLog } from '../services/api';
import { Badge, Card, SectionTitle, LoadingSpinner, KPICard, Btn, AgentStatusDot } from '../components/UI';

const P = { padding: '20px 24px' };

const AGENTS = [
  { id: 'vessel',     name: 'Vessel Scheduling Agent',    icon: '⚓', color: '#60a5fa', description: 'Monitors vessel ETAs, detects berth conflicts, prioritizes vessels, recommends berth allocation.' },
  { id: 'cargo',      name: 'Cargo Planning Agent',       icon: '📦', color: '#fb923c', description: 'Analyzes cargo flow, yard utilization, cargo priority sequences, and impacts from vessel delays.' },
  { id: 'customs',    name: 'Customs Documentation Agent',icon: '📋', color: '#facc15', description: 'Tracks document status, detects missing documents, identifies blocked cargo, recommends next actions.' },
  { id: 'truck',      name: 'Truck Routing Agent',        icon: '🚛', color: '#4ade80', description: 'Manages truck appointments, predicts gate congestion, recommends rescheduling to reduce waiting time.' },
  { id: 'orchestrate',name: 'Control Agent (Orchestrator)',icon: '⬡', color: '#a78bfa', description: 'Supervises all agents, detects cross-domain conflicts, generates coordinated recommendations, explains cascading impacts.' },
];

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}

function AgentCard({ agent, onRun, running, result }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div style={{ background: '#0a0e1a', border: `1px solid ${agent.color}22`, borderRadius: 12, padding: '16px 18px', borderTop: `3px solid ${agent.color}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <span style={{ fontSize: 18 }}>{agent.icon}</span>
            <span style={{ fontSize: 14, fontWeight: 700, color: '#e2e8f0' }}>{agent.name}</span>
          </div>
          <div style={{ fontSize: 12, color: '#64748b', lineHeight: 1.5 }}>{agent.description}</div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
        <Btn variant="primary" onClick={onRun} disabled={running}>{running ? '⟳ Running...' : '▶ Run Agent'}</Btn>
        {result && <Btn variant="ghost" onClick={() => setExpanded(v => !v)}>{expanded ? '↑ Collapse' : '↓ View Output'}</Btn>}
      </div>
      {result && expanded && (
        <div style={{ marginTop: 14, background: '#060810', borderRadius: 8, border: '1px solid #1e2a3a', padding: '12px 14px', maxHeight: 300, overflow: 'auto' }}>
          <pre style={{ fontSize: 11, color: '#64748b', whiteSpace: 'pre-wrap', fontFamily: '"Courier New", monospace', lineHeight: 1.6 }}>
            {JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

function GraniteInspector() {
  const [logs, setLogs] = useState([]);
  const [meta, setMeta] = useState(null);
  const [expanded, setExpanded] = useState(null);
  useEffect(() => { getGraniteLog({ limit: 50 }).then(r => { setMeta(r.data.meta); setLogs(r.data.logs); }); }, []);

  return (
    <Card style={{ marginBottom: 16 }}>
      <SectionTitle>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          🔍 Granite Inspector
          {meta && <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 10, background: meta.mode === 'live' ? 'rgba(34,197,94,0.12)' : 'rgba(234,179,8,0.12)', color: meta.mode === 'live' ? '#4ade80' : '#facc15', fontWeight: 600 }}>{meta.mode.toUpperCase()}</span>}
          {meta && <span style={{ fontSize: 10, color: '#475569' }}>{meta.model}</span>}
        </span>
        <Btn variant="ghost" onClick={() => getGraniteLog({ limit: 50 }).then(r => { setMeta(r.data.meta); setLogs(r.data.logs); })} style={{ fontSize: 11 }}>↻ Refresh</Btn>
      </SectionTitle>
      {logs.length === 0 && <div style={{ fontSize: 13, color: '#475569', padding: '16px 0', textAlign: 'center' }}>No Granite calls yet. Run an agent or ask the assistant.</div>}
      {logs.map((log) => (
        <div key={log.id} style={{ background: '#060810', border: '1px solid #1e2a3a', borderRadius: 8, marginBottom: 8, overflow: 'hidden' }}>
          <div onClick={() => setExpanded(expanded === log.id ? null : log.id)} style={{ padding: '10px 14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, borderBottom: expanded === log.id ? '1px solid #1e2a3a' : 'none' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: log.mode === 'live' ? '#4ade80' : log.mode === 'fallback' ? '#facc15' : '#94a3b8', flexShrink: 0 }} />
            <span style={{ fontSize: 12, color: '#e2e8f0', fontWeight: 600, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{log.userMessage}</span>
            <span style={{ fontSize: 10, color: '#475569', flexShrink: 0 }}>{log.latencyMs}ms</span>
            <span style={{ fontSize: 10, color: '#334155', flexShrink: 0 }}>{new Date(log.timestamp).toLocaleTimeString()}</span>
          </div>
          {expanded === log.id && (
            <div style={{ padding: '12px 14px' }}>
              <div style={{ marginBottom: 10 }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>System Prompt</div>
                <div style={{ fontSize: 11, color: '#64748b', background: '#0a0e1a', padding: '8px 10px', borderRadius: 6, maxHeight: 120, overflow: 'auto', whiteSpace: 'pre-wrap' }}>{log.systemPrompt}</div>
              </div>
              <div style={{ marginBottom: 10 }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>User Message</div>
                <div style={{ fontSize: 11, color: '#e2e8f0', background: '#0a0e1a', padding: '8px 10px', borderRadius: 6 }}>{log.userMessage}</div>
              </div>
              <div style={{ marginBottom: 10 }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>Response</div>
                <div style={{ fontSize: 11, color: '#e2e8f0', background: '#0a0e1a', padding: '8px 10px', borderRadius: 6, maxHeight: 200, overflow: 'auto', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{log.response}</div>
              </div>
              <div style={{ display: 'flex', gap: 16, fontSize: 10, color: '#475569' }}>
                <span>Model: <strong style={{ color: '#94a3b8' }}>{log.model}</strong></span>
                <span>Mode: <strong style={{ color: log.mode === 'live' ? '#4ade80' : log.mode === 'fallback' ? '#facc15' : '#94a3b8' }}>{log.mode}</strong></span>
                <span>Latency: <strong style={{ color: '#94a3b8' }}>{log.latencyMs}ms</strong></span>
                {log.input_tokens > 0 && <span>Tokens: <strong style={{ color: '#94a3b8' }}>{log.input_tokens} in / {log.output_tokens} out</strong></span>}
                {log.error && <span style={{ color: '#f87171' }}>Error: {log.error}</span>}
              </div>
            </div>
          )}
        </div>
      ))}
    </Card>
  );
}

export default function AIAgents() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState({});
  const [results, setResults] = useState({});
  const [orchestrationFlow, setOrchestrationFlow] = useState(null);

  const refresh = () => getAgentLogs().then(r => { setLogs(r.data); setLoading(false); });
  useEffect(() => { refresh(); }, []);

  const runAgent = async (agentId) => {
    setRunning(s => ({ ...s, [agentId]: true }));
    try {
      let res;
      if (agentId === 'vessel') res = await runVesselAgent({});
      else if (agentId === 'cargo') res = await runCargoAgent({ vessel_ids: ['V-101'] });
      else if (agentId === 'customs') res = await runCustomsAgent({});
      else if (agentId === 'truck') res = await runTruckAgent({});
      else if (agentId === 'orchestrate') { res = await runOrchestration({ vessel_id: 'V-101' }); setOrchestrationFlow(res.data); }
      setResults(s => ({ ...s, [agentId]: res.data }));
      await refresh();
    } catch (err) { console.error(err); }
    setRunning(s => ({ ...s, [agentId]: false }));
  };

  const runAll = async () => {
    for (const agent of AGENTS) {
      await runAgent(agent.id);
      await new Promise(r => setTimeout(r, 400));
    }
  };

  const handleExportLogs = async () => {
    try { const res = await exportAgentLogs({ limit: 50 }); downloadBlob(res.data, 'agent-logs.csv'); } catch (e) { console.error(e); }
  };

  const handleIncidentReport = async () => {
    try {
      const res = await getIncidentReport();
      const r = res.data;
      const w = window.open('', '_blank');
      w.document.write(`<html><head><title>Incident Report — ${r.port_name}</title><style>body{font-family:system-ui;max-width:800px;margin:40px auto;color:#1a1a1a}h1{font-size:20px;border-bottom:2px solid #333;padding-bottom:8px}table{width:100%;border-collapse:collapse;margin:12px 0}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #ddd;font-size:13px}th{font-weight:600;color:#555}.badge{display:inline-block;padding:2px 8px;border-radius:10px;font-size:11px;font-weight:600}.CRITICAL{background:#fee;color:#c00}.HIGH{background:#fff3e0;color:#e65100}.MEDIUM{background:#fffde7;color:#f9a825}.LOW{background:#e8f5e9;color:#2e7d32}@media print{body{margin:20px}}</style></head><body>
      <h1>🚨 Incident Report — ${r.port_name}</h1>
      <p><strong>Generated:</strong> ${new Date(r.generated_at).toLocaleString()} &nbsp;|&nbsp; <strong>Mode:</strong> ${r.mode} &nbsp;|&nbsp; <strong>Model:</strong> ${r.model}</p>
      <h2>Key Performance Indicators</h2><table><tr>${Object.entries(r.kpis).filter(([k]) => !['congestion_score','ai_mode'].includes(k)).map(([k,v]) => `<th>${k.replace(/_/g,' ')}</th>`).join('')}</tr><tr>${Object.entries(r.kpis).filter(([k]) => !['congestion_score','ai_mode'].includes(k)).map(([k,v]) => `<td>${v}</td>`).join('')}</tr></table>
      <h2>Congestion: ${r.congestion.level} (${r.congestion.overall_score}/100)</h2>
      <h2>Pending Recommendations (${r.pending_recommendations.length})</h2>${r.pending_recommendations.map(rec => `<div style="margin:8px 0;padding:10px;background:#f5f5f5;border-left:3px solid ${rec.priority==='CRITICAL'?'#c00':rec.priority==='HIGH'?'#e65100':'#f9a825'}"><strong>${rec.title}</strong><br/>${rec.description}<br/><em>Confidence: ${Math.round(rec.confidence*100)}% | Agents: ${rec.agents_involved.join(', ')}</em></div>`).join('')}
      <h2>Active Alerts (${r.active_alerts.length})</h2><table><tr><th>ID</th><th>Severity</th><th>Title</th><th>Agent</th></tr>${r.active_alerts.map(a => `<tr><td>${a.alert_id}</td><td><span class="badge ${a.severity}">${a.severity}</span></td><td>${a.title}</td><td>${a.agent}</td></tr>`).join('')}</table>
      <h2>Fleet Summary</h2><table><tr><th>ID</th><th>Name</th><th>Status</th><th>Delay</th><th>Berth</th></tr>${r.vessels.map(v => `<tr><td>${v.id}</td><td>${v.name}</td><td>${v.status}</td><td>${v.delay} min</td><td>${v.berth}</td></tr>`).join('')}</table>
      <h2>Cargo: ${r.cargo_summary.total} total | ${r.cargo_summary.cleared} cleared | ${r.cargo_summary.blocked} blocked</h2>
      <h2>Trucks: ${r.trucks_summary.total} total | ${r.trucks_summary.at_gate} at gate</h2>
      <script>window.onload=()=>window.print()</script></body></html>`);
      w.document.close();
    } catch (e) { console.error(e); }
  };

  if (loading) return <LoadingSpinner label="Loading agent logs..." />;
  const recentLogs = logs.slice(-20).reverse();

  return (
    <div style={P}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
        <KPICard label="Agents Deployed" value={5} color="#60a5fa" />
        <KPICard label="Executions" value={logs.length} color="#a78bfa" />
        <KPICard label="IBM Granite" value="Active" color="#4ade80" unit="" />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ fontSize: 13, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Agent Control Panel</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <Btn variant="ghost" onClick={handleExportLogs}>📥 Export Logs CSV</Btn>
          <Btn variant="ghost" onClick={handleIncidentReport}>📄 Incident Report</Btn>
          <Btn variant="warning" onClick={runAll}>⚡ Run Full Orchestration</Btn>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 14, marginBottom: 20 }}>
        {AGENTS.map(agent => (
          <AgentCard key={agent.id} agent={agent} onRun={() => runAgent(agent.id)} running={!!running[agent.id]} result={results[agent.id]} />
        ))}
      </div>

      {/* Granite Inspector */}
      <GraniteInspector />

      {/* Orchestration Flow Visualization */}
      {orchestrationFlow && (
        <Card style={{ marginBottom: 16 }}>
          <SectionTitle>Orchestration Flow — MV Gujarat Star Incident</SectionTitle>
          <div style={{ display: 'flex', alignItems: 'stretch', gap: 2, overflowX: 'auto', padding: '10px 0' }}>
            {[
              { label: 'Event Trigger', detail: `${orchestrationFlow.trigger?.name}`, color: '#f87171', icon: '⚡' },
              { label: 'Orchestrator', detail: 'Routes to agents', color: '#a78bfa', icon: '⬡' },
              { label: 'Vessel Agent', detail: `${orchestrationFlow.vessel_agent?.conflicts} conflicts`, color: '#60a5fa', icon: '⚓' },
              { label: 'Cargo Agent', detail: `${orchestrationFlow.cargo_agent?.affected} affected`, color: '#fb923c', icon: '📦' },
              { label: 'Customs Agent', detail: `${orchestrationFlow.customs_agent?.blocked} blocked`, color: '#facc15', icon: '📋' },
              { label: 'Truck Agent', detail: `${orchestrationFlow.truck_agent?.rescheduling_needed} to reschedule`, color: '#4ade80', icon: '🚛' },
              { label: 'Recommendation', detail: 'Ready for approval', color: '#4ade80', icon: '✓' },
            ].map((step, i, arr) => (
              <React.Fragment key={step.label}>
                <div style={{ textAlign: 'center', minWidth: 100 }}>
                  <div style={{ width: 44, height: 44, borderRadius: '50%', background: `${step.color}15`, border: `2px solid ${step.color}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, margin: '0 auto 6px' }}>{step.icon}</div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: step.color }}>{step.label}</div>
                  <div style={{ fontSize: 10, color: '#475569', marginTop: 2 }}>{step.detail}</div>
                </div>
                {i < arr.length - 1 && <div style={{ display: 'flex', alignItems: 'center', padding: '0 2px', marginTop: -10 }}><span style={{ color: '#1e2a3a', fontSize: 18 }}>→</span></div>}
              </React.Fragment>
            ))}
          </div>
        </Card>
      )}

      {/* Agent Logs */}
      <Card>
        <SectionTitle>Agent Activity Log</SectionTitle>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {recentLogs.map((log, i) => (
            <div key={i} style={{ display: 'flex', gap: 12, padding: '7px 0', borderBottom: '1px solid rgba(30,42,58,0.5)', fontSize: 12, alignItems: 'center' }}>
              <AgentStatusDot status={log.status} />
              <span style={{ color: '#60a5fa', fontWeight: 600, minWidth: 130 }}>{log.agent?.replace(/_/g, ' ')}</span>
              <span style={{ color: '#94a3b8', flex: 1 }}>
                {log.vessels_analyzed != null && `Analyzed ${log.vessels_analyzed} vessels · `}
                {log.conflicts_found != null && `${log.conflicts_found} conflicts · `}
                {log.cargo_analyzed != null && `${log.cargo_analyzed} cargo · `}
                {log.blocked != null && `${log.blocked} blocked · `}
                {log.rescheduling_needed != null && `${log.rescheduling_needed} reschedules · `}
                {log.recommendation_generated != null && (log.recommendation_generated ? '✓ Rec generated' : 'No rec')}
                {log.query && `Query: ${log.query}`}
              </span>
              <span style={{ color: '#334155', fontSize: 11 }}>{new Date(log.timestamp).toLocaleTimeString()}</span>
            </div>
          ))}
          {recentLogs.length === 0 && <div style={{ fontSize: 13, color: '#475569', padding: '20px 0', textAlign: 'center' }}>No agent activity yet. Run an agent above.</div>}
        </div>
      </Card>
    </div>
  );
}
