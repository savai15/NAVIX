import React, { useState, useEffect } from 'react';
import { getAlerts, acknowledgeAlert } from '../services/api';
import { Badge, Card, SectionTitle, LoadingSpinner, KPICard, Btn } from '../components/UI';
import useEventStream from '../services/useEventStream';

const P = { padding: '20px 24px' };

export default function AlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const { connected } = useEventStream(() => { getAlerts().then(r => setAlerts(r.data)); });

  const refresh = () => getAlerts().then(r => { setAlerts(r.data); setLoading(false); });
  useEffect(() => { refresh(); }, []);

  const handleAck = async (id) => { await acknowledgeAlert(id); refresh(); };

  const filtered = filter === 'ALL' ? alerts : filter === 'ACTIVE' ? alerts.filter(a => !a.acknowledged) : alerts.filter(a => a.acknowledged);

  const typeIcon = { BERTH_CONFLICT: '⚓', CARGO_DELAY: '📦', DOCUMENTATION_MISSING: '📋', GATE_CONGESTION: '🚛', YARD_PRESSURE: '🏗', ETA_DEVIATION: '⏱' };

  if (loading) return <LoadingSpinner label="Loading alerts..." />;
  const active = alerts.filter(a => !a.acknowledged);
  const critical = alerts.filter(a => a.severity === 'CRITICAL');
  const high = alerts.filter(a => a.severity === 'HIGH');

  return (
    <div style={P}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: connected ? '#4ade80' : '#f87171' }}>
            <span style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: connected ? '#4ade80' : '#f87171', marginRight: 4 }} />
            {connected ? 'LIVE' : 'OFFLINE'}
          </span>
        </div>
        <Btn variant="ghost" onClick={refresh} style={{ fontSize: 11, padding: '3px 10px' }}>↻ Refresh</Btn>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 20 }}>
        <KPICard label="Active Alerts" value={active.length} color={active.length > 0 ? '#f87171' : '#4ade80'} />
        <KPICard label="Critical" value={critical.length} color="#f87171" />
        <KPICard label="High" value={high.length} color="#fb923c" />
        <KPICard label="Acknowledged" value={alerts.length - active.length} color="#4ade80" />
      </div>

      <Card>
        <SectionTitle>
          Alert Center
          <div style={{ display: 'flex', gap: 6 }}>
            {['ALL', 'ACTIVE', 'ACKNOWLEDGED'].map(f => (
              <button key={f} onClick={() => setFilter(f)} style={{ fontSize: 11, padding: '3px 10px', borderRadius: 12, background: filter === f ? 'rgba(96,165,250,0.15)' : 'transparent', color: filter === f ? '#60a5fa' : '#475569', border: `1px solid ${filter === f ? 'rgba(96,165,250,0.3)' : '#1e2a3a'}`, cursor: 'pointer' }}>{f}</button>
            ))}
          </div>
        </SectionTitle>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.map(alert => (
            <div key={alert.alert_id} style={{ background: '#0a0e1a', border: `1px solid ${alert.acknowledged ? '#1e2a3a' : alert.severity === 'CRITICAL' ? 'rgba(239,68,68,0.3)' : alert.severity === 'HIGH' ? 'rgba(249,115,22,0.3)' : '#1e2a3a'}`, borderRadius: 10, padding: '14px 16px', opacity: alert.acknowledged ? 0.6 : 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontSize: 16 }}>{typeIcon[alert.type] || '⚠'}</span>
                    <Badge label={alert.severity} status={alert.severity} />
                    <span style={{ fontSize: 11, color: '#475569' }}>{alert.type.replace(/_/g, ' ')}</span>
                    <span style={{ fontSize: 10, color: '#334155' }}>{new Date(alert.timestamp).toLocaleTimeString()}</span>
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#e2e8f0', marginBottom: 5 }}>{alert.title}</div>
                  <div style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.5, marginBottom: 6 }}>{alert.message}</div>
                  {alert.affected?.length > 0 && (
                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                      {alert.affected.map(e => <span key={e} style={{ fontSize: 10, padding: '2px 7px', borderRadius: 10, background: 'rgba(96,165,250,0.08)', color: '#60a5fa', border: '1px solid rgba(96,165,250,0.15)' }}>{e}</span>)}
                    </div>
                  )}
                  <div style={{ fontSize: 10, color: '#334155', marginTop: 6 }}>Agent: {alert.agent?.replace(/_/g, ' ')}</div>
                </div>
                {!alert.acknowledged && <Btn variant="ghost" onClick={() => handleAck(alert.alert_id)}>✓ Acknowledge</Btn>}
                {alert.acknowledged && <span style={{ fontSize: 11, color: '#4ade80' }}>✓ Acknowledged</span>}
              </div>
            </div>
          ))}
          {filtered.length === 0 && <div style={{ fontSize: 13, color: '#4ade80', padding: '20px 0', textAlign: 'center' }}>✓ No alerts in this category</div>}
        </div>
      </Card>
    </div>
  );
}
