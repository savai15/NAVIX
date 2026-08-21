// Shared UI primitives
import React from 'react';

const S = {
  CRITICAL: { bg: 'rgba(239,68,68,0.12)', color: '#f87171', border: 'rgba(239,68,68,0.3)' },
  HIGH:     { bg: 'rgba(249,115,22,0.12)', color: '#fb923c', border: 'rgba(249,115,22,0.3)' },
  MEDIUM:   { bg: 'rgba(234,179,8,0.12)',  color: '#facc15', border: 'rgba(234,179,8,0.3)' },
  LOW:      { bg: 'rgba(34,197,94,0.12)',  color: '#4ade80', border: 'rgba(34,197,94,0.3)' },
  CLEARED:  { bg: 'rgba(34,197,94,0.12)',  color: '#4ade80', border: 'rgba(34,197,94,0.3)' },
  PENDING:  { bg: 'rgba(234,179,8,0.12)',  color: '#facc15', border: 'rgba(234,179,8,0.3)' },
  HOLD:     { bg: 'rgba(239,68,68,0.12)',  color: '#f87171', border: 'rgba(239,68,68,0.3)' },
  READY:    { bg: 'rgba(34,197,94,0.12)',  color: '#4ade80', border: 'rgba(34,197,94,0.3)' },
  BLOCKED:  { bg: 'rgba(239,68,68,0.12)',  color: '#f87171', border: 'rgba(239,68,68,0.3)' },
  PARTIAL:  { bg: 'rgba(234,179,8,0.12)',  color: '#facc15', border: 'rgba(234,179,8,0.3)' },
  INBOUND:  { bg: 'rgba(96,165,250,0.12)', color: '#60a5fa', border: 'rgba(96,165,250,0.3)' },
  BERTHED:  { bg: 'rgba(34,197,94,0.12)',  color: '#4ade80', border: 'rgba(34,197,94,0.3)' },
  SCHEDULED:{ bg: 'rgba(148,163,184,0.12)', color: '#94a3b8', border: 'rgba(148,163,184,0.3)' },
  AVAILABLE:{ bg: 'rgba(34,197,94,0.12)',  color: '#4ade80', border: 'rgba(34,197,94,0.3)' },
  OCCUPIED: { bg: 'rgba(249,115,22,0.12)', color: '#fb923c', border: 'rgba(249,115,22,0.3)' },
  AT_GATE:  { bg: 'rgba(96,165,250,0.12)', color: '#60a5fa', border: 'rgba(96,165,250,0.3)' },
};

export function Badge({ label, status }) {
  const s = S[status] || S.LOW;
  return (
    <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 12, background: s.bg, color: s.color, border: `1px solid ${s.border}`, whiteSpace: 'nowrap' }}>
      {label || status}
    </span>
  );
}

export function Card({ children, style, className }) {
  return (
    <div style={{ background: '#0d1220', border: '1px solid #1e2a3a', borderRadius: 10, padding: '16px 20px', ...style }}>
      {children}
    </div>
  );
}

export function KPICard({ label, value, unit, sub, color = '#60a5fa', trend }) {
  return (
    <div style={{ background: '#0d1220', border: '1px solid #1e2a3a', borderRadius: 10, padding: '16px 20px', minWidth: 150 }}>
      <div style={{ fontSize: 11, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 700, color, lineHeight: 1 }}>
        {value}<span style={{ fontSize: 13, fontWeight: 500, color: '#64748b', marginLeft: 3 }}>{unit}</span>
      </div>
      {sub && <div style={{ fontSize: 11, color: '#475569', marginTop: 5 }}>{sub}</div>}
      {trend && <div style={{ fontSize: 11, color: trend > 0 ? '#4ade80' : '#f87171', marginTop: 3 }}>{trend > 0 ? '▲' : '▼'} {Math.abs(trend)}%</div>}
    </div>
  );
}

export function SectionTitle({ children, action }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
      <h2 style={{ fontSize: 13, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{children}</h2>
      {action}
    </div>
  );
}

export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 60, flexDirection: 'column', gap: 12 }}>
      <div style={{ width: 32, height: 32, border: '3px solid #1e2a3a', borderTop: '3px solid #60a5fa', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      <span style={{ fontSize: 13, color: '#475569' }}>{label}</span>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

export function ErrorBanner({ message }) {
  return (
    <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, padding: '12px 16px', color: '#f87171', fontSize: 13 }}>
      ⚠ {message}
    </div>
  );
}

export function Table({ columns, data, rowKey }) {
  return (
    <div style={{ overflow: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #1e2a3a' }}>
            {columns.map(col => (
              <th key={col.key} style={{ padding: '8px 12px', textAlign: 'left', fontSize: 11, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600, whiteSpace: 'nowrap' }}>{col.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <tr key={row[rowKey] || i} style={{ borderBottom: '1px solid rgba(30,42,58,0.5)', transition: 'background 0.1s' }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(96,165,250,0.04)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
              {columns.map(col => (
                <td key={col.key} style={{ padding: '10px 12px', color: '#e2e8f0', verticalAlign: 'middle' }}>
                  {col.render ? col.render(row[col.key], row) : row[col.key] ?? '—'}
                </td>
              ))}
            </tr>
          ))}
          {data.length === 0 && (
            <tr><td colSpan={columns.length} style={{ padding: '24px 12px', textAlign: 'center', color: '#475569', fontSize: 13 }}>No records found</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export function Btn({ children, onClick, variant = 'primary', disabled, style }) {
  const variants = {
    primary:  { background: 'rgba(96,165,250,0.15)',  color: '#60a5fa', border: '1px solid rgba(96,165,250,0.3)' },
    success:  { background: 'rgba(34,197,94,0.12)',   color: '#4ade80', border: '1px solid rgba(34,197,94,0.3)' },
    danger:   { background: 'rgba(239,68,68,0.12)',   color: '#f87171', border: '1px solid rgba(239,68,68,0.3)' },
    warning:  { background: 'rgba(234,179,8,0.10)',   color: '#facc15', border: '1px solid rgba(234,179,8,0.3)' },
    ghost:    { background: 'rgba(148,163,184,0.08)', color: '#94a3b8', border: '1px solid rgba(148,163,184,0.2)' },
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{ fontSize: 12, fontWeight: 600, padding: '6px 14px', borderRadius: 6, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.5 : 1, transition: 'all 0.15s', ...variants[variant], ...style }}
    >
      {children}
    </button>
  );
}

export function ProgressBar({ value, max = 100, color }) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  const c = color || (pct > 85 ? '#f87171' : pct > 70 ? '#fb923c' : pct > 50 ? '#facc15' : '#4ade80');
  return (
    <div style={{ background: '#1e2a3a', borderRadius: 4, height: 6, overflow: 'hidden', width: '100%' }}>
      <div style={{ width: `${pct}%`, height: '100%', background: c, transition: 'width 0.4s', borderRadius: 4 }} />
    </div>
  );
}

export function AgentStatusDot({ status }) {
  const c = status === 'COMPLETE' ? '#4ade80' : status === 'RUNNING' ? '#60a5fa' : status === 'ERROR' ? '#f87171' : '#475569';
  return <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: c, marginRight: 6, boxShadow: status === 'RUNNING' ? `0 0 6px ${c}` : 'none' }} />;
}
