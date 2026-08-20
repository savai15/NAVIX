import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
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

export default function App() {
  const [showAssistant, setShowAssistant] = useState(false);
  return (
    <BrowserRouter>
      <div style={styles.app}>
        {/* Sidebar */}
        <div style={styles.sidebar}>
          <div style={styles.logo}>
            <div style={styles.logoTitle}>⬡ Port AI Tower</div>
            <div style={styles.logoSub}>IBM Granite · watsonx</div>
          </div>
          <nav style={styles.nav}>
            {NAV_ITEMS.map(item => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                style={({ isActive }) => ({ ...styles.navLink, ...(isActive ? styles.navLinkActive : {}) })}
              >
                <span style={{ fontSize: 14 }}>{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
          <div style={styles.ibmBadge}>
            <div>Powered by</div>
            <div style={{ color: '#60a5fa', fontWeight: 700, marginTop: 2 }}>IBM Granite 13B</div>
          </div>
        </div>

        {/* Main content */}
        <div style={styles.main}>
          <div style={styles.header}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <span style={styles.headerTitle}>Gujarat Maritime AI Operations Center</span>
              <span style={{ fontSize: 11, color: '#475569' }}>DEENDAYAL PORT AUTHORITY</span>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <span style={styles.aiModeBadge}>● DEMO MODE</span>
              <button
                onClick={() => setShowAssistant(v => !v)}
                style={{ fontSize: 12, padding: '5px 14px', borderRadius: 6, background: 'rgba(96,165,250,0.12)', color: '#60a5fa', border: '1px solid rgba(96,165,250,0.25)', cursor: 'pointer', fontWeight: 600 }}
              >
                🤖 AI Assistant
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

        {/* Floating AI Assistant */}
        {showAssistant && <Assistant onClose={() => setShowAssistant(false)} />}
      </div>
    </BrowserRouter>
  );
}
