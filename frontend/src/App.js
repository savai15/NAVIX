import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, NavLink, useNavigate } from 'react-router-dom';
import ControlTower from './pages/ControlTower';
import VesselsBerths from './pages/VesselsBerths';
import CargoYard from './pages/CargoYard';
import TrucksGates from './pages/TrucksGates';
import CustomsDocs from './pages/CustomsDocs';
import AIAgents from './pages/AIAgents';
import WhatIfSimulator from './pages/WhatIfSimulator';
import AlertsPage from './pages/AlertsPage';
import Analytics from './pages/Analytics';
import Assistant from './components/Assistant';

const NAV_ITEMS = [
  { path: '/', label: 'Control Tower', icon: '⬡' },
  { path: '/vessels', label: 'Vessels & Berths', icon: '⚓' },
  { path: '/cargo', label: 'Cargo & Yard', icon: '📦' },
  { path: '/trucks', label: 'Trucks & Gates', icon: '🚛' },
  { path: '/customs', label: 'Customs & Docs', icon: '📋' },
  { path: '/agents', label: 'AI Agents', icon: '🤖' },
  { path: '/simulator', label: 'What-if Simulator', icon: '⚡' },
  { path: '/alerts', label: 'Alerts', icon: '🔔' },
  { path: '/analytics', label: 'Analytics', icon: '📊' },
];

const styles = {
  app: { display: 'flex', height: '100vh', overflow: 'hidden', background: '#0a0e1a', color: '#e2e8f0', fontFamily: '-apple-system, "Segoe UI", system-ui, sans-serif' },
  sidebar: { width: 220, background: '#0d1220', borderRight: '1px solid #1e2a3a', display: 'flex', flexDirection: 'column', flexShrink: 0 },
  logo: { padding: '20px 16px 14px', borderBottom: '1px solid #1e2a3a' },
  logoTitle: { fontSize: 13, fontWeight: 700, color: '#60a5fa', letterSpacing: '0.06em', textTransform: 'uppercase' },
  logoSub: { fontSize: 10, color: '#475569', marginTop: 2, letterSpacing: '0.04em' },
  nav: { flex: 1, padding: '10px 0', overflowY: 'auto' },
  navLink: { display: 'flex', alignItems: 'center', gap: 10, padding: '9px 16px', fontSize: 13, color: '#94a3b8', textDecoration: 'none', borderLeft: '2px solid transparent', transition: 'all 0.15s' },
  navLinkActive: { color: '#60a5fa', background: 'rgba(96,165,250,0.08)', borderLeftColor: '#60a5fa' },
  ibmBadge: { padding: '12px 16px', borderTop: '1px solid #1e2a3a', fontSize: 10, color: '#475569', letterSpacing: '0.05em' },
  main: { flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column' },
  header: { padding: '12px 24px', background: '#0d1220', borderBottom: '1px solid #1e2a3a', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 },
  headerTitle: { fontSize: 14, fontWeight: 600, color: '#e2e8f0' },
  aiModeBadge: { fontSize: 11, padding: '3px 10px', borderRadius: 20, background: 'rgba(34,197,94,0.12)', color: '#4ade80', border: '1px solid rgba(34,197,94,0.2)', fontWeight: 600 },
  content: { flex: 1, overflow: 'auto' },
};

function ShortcutHelp({ onClose }) {
  const shortcuts = [
    { keys: '1-9', desc: 'Navigate to page' },
    { keys: 'Ctrl+K', desc: 'Toggle AI Assistant' },
    { keys: 'Ctrl+/', desc: 'Toggle shortcut help' },
    { keys: 'R', desc: 'Refresh current page' },
  ];
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.6)' }} onClick={onClose}>
      <div style={{ background: '#0d1220', border: '1px solid #1e2a3a', borderRadius: 12, padding: '20px 24px', minWidth: 280 }} onClick={e => e.stopPropagation()}>
        <div style={{ fontSize: 14, fontWeight: 700, color: '#60a5fa', marginBottom: 12 }}>⌨ Keyboard Shortcuts</div>
        {shortcuts.map(s => (
          <div key={s.keys} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #1e2a3a33', fontSize: 12 }}>
            <span style={{ color: '#e2e8f0' }}>{s.desc}</span>
            <code style={{ background: '#131c2e', padding: '2px 6px', borderRadius: 4, color: '#60a5fa', fontSize: 11 }}>{s.keys}</code>
          </div>
        ))}
        <div style={{ fontSize: 10, color: '#334155', marginTop: 10, textAlign: 'center' }}>Press / or click outside to close</div>
      </div>
    </div>
  );
}

function AppInner() {
  const [showAssistant, setShowAssistant] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handler = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === '/' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); setShowShortcuts(v => !v); }
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); setShowAssistant(v => !v); }
      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        const num = parseInt(e.key);
        if (num >= 1 && num <= 9 && NAV_ITEMS[num - 1]) { e.preventDefault(); navigate(NAV_ITEMS[num - 1].path); }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [navigate]);

  return (
    <>
      <div style={styles.sidebar}>
        <div style={styles.logo}>
          <div style={styles.logoTitle}>⬡ Port AI Tower</div>
          <div style={styles.logoSub}>IBM Granite · watsonx</div>
        </div>
        <nav style={styles.nav}>
          {NAV_ITEMS.map((item, i) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              style={({ isActive }) => ({ ...styles.navLink, ...(isActive ? styles.navLinkActive : {}) })}
            >
              <span style={{ fontSize: 14 }}>{item.icon}</span>
              <span>{item.label}</span>
              <span style={{ marginLeft: 'auto', fontSize: 10, color: '#334155' }}>{i + 1}</span>
            </NavLink>
          ))}
        </nav>
        <div style={styles.ibmBadge}>
          <div>Powered by</div>
          <div style={{ color: '#60a5fa', fontWeight: 700, marginTop: 2 }}>IBM Granite 13B</div>
        </div>
      </div>

      <div style={styles.main}>
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span style={styles.headerTitle}>Gujarat Maritime AI Operations Center</span>
            <span style={{ fontSize: 11, color: '#475569' }}>DEENDAYAL PORT AUTHORITY</span>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <span style={styles.aiModeBadge}>● LIVE MODE</span>
            <button onClick={() => setShowShortcuts(v => !v)} style={{ fontSize: 11, padding: '5px 10px', borderRadius: 6, background: 'rgba(148,163,184,0.08)', color: '#64748b', border: '1px solid #1e2a3a', cursor: 'pointer' }} title="Keyboard Shortcuts ( / )">⌨</button>
            <button
              onClick={() => setShowAssistant(v => !v)}
              style={{ fontSize: 12, padding: '5px 14px', borderRadius: 6, background: 'rgba(96,165,250,0.12)', color: '#60a5fa', border: '1px solid rgba(96,165,250,0.25)', cursor: 'pointer', fontWeight: 600 }}
            >
              🤖 AI Assistant <span style={{ fontSize: 10, opacity: 0.6, marginLeft: 4 }}>⌘K</span>
            </button>
          </div>
        </div>
        <div style={styles.content}>
          <Routes>
            <Route path="/" element={<ControlTower />} />
            <Route path="/vessels" element={<VesselsBerths />} />
            <Route path="/cargo" element={<CargoYard />} />
            <Route path="/trucks" element={<TrucksGates />} />
            <Route path="/customs" element={<CustomsDocs />} />
            <Route path="/agents" element={<AIAgents />} />
            <Route path="/simulator" element={<WhatIfSimulator />} />
            <Route path="/alerts" element={<AlertsPage />} />
            <Route path="/analytics" element={<Analytics />} />
          </Routes>
        </div>
      </div>

      {showAssistant && <Assistant onClose={() => setShowAssistant(false)} />}
      {showShortcuts && <ShortcutHelp onClose={() => setShowShortcuts(false)} />}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <div style={styles.app}>
        <AppInner />
      </div>
    </BrowserRouter>
  );
}
