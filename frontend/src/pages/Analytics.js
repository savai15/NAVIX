import React, { useState, useEffect } from 'react';
import { getKPIHistory, getKPIs, getForecast } from '../services/api';
import { Card, SectionTitle, LoadingSpinner, KPICard, Btn } from '../components/UI';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell
} from 'recharts';

const P = { padding: '20px 24px' };
const COLORS = ['#60a5fa', '#4ade80', '#fb923c', '#a78bfa', '#facc15', '#f87171'];

const customTooltip = ({ active, payload, label }) => {
  if (!active || !payload) return null;
  return (
    <div style={{ background: '#0d1220', border: '1px solid #1e2a3a', borderRadius: 8, padding: '10px 14px', fontSize: 12 }}>
      <div style={{ color: '#94a3b8', marginBottom: 4 }}>{label}</div>
      {payload.map(p => <div key={p.name} style={{ color: p.color }}>{p.name}: <strong>{p.value}</strong></div>)}
    </div>
  );
};

export default function Analytics() {
  const [history, setHistory] = useState([]);
  const [kpis, setKpis] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [forecastHours, setForecastHours] = useState(12);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getKPIHistory(), getKPIs(), getForecast(forecastHours)]).then(([h, k, f]) => {
      setHistory(h.data); setKpis(k.data); setForecast(f.data.forecast || []); setLoading(false);
    });
  }, []);

  const refreshForecast = (hours) => { setForecastHours(hours); getForecast(hours).then(r => setForecast(r.data.forecast || [])); };

  if (loading) return <LoadingSpinner label="Loading analytics..." />;

  const cargoPie = [
    { name: 'CONTAINER', value: 9 },
    { name: 'BULK', value: 3 },
    { name: 'LIQUID', value: 1 },
    { name: 'RO-RO', value: 1 },
  ];

  const aiImpactData = [
    { metric: 'Vessel Turnaround', before: 241, after: 187 },
    { metric: 'Truck Waiting', before: 64, after: 29 },
    { metric: 'Berth Idle', before: 38, after: 18 },
    { metric: 'Yard Util %', before: 84, after: 76 },
    { metric: 'Incidents', before: 7, after: 4 },
  ];

  const forecastLevelColors = { CRITICAL: '#f87171', HIGH: '#fb923c', MEDIUM: '#facc15', LOW: '#4ade80' };

  return (
    <div style={P}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12, marginBottom: 20 }}>
        <KPICard label="Avg Vessel TAT" value={kpis?.avg_vessel_turnaround_min} unit="min" color="#60a5fa" />
        <KPICard label="Avg Truck TAT" value={kpis?.avg_truck_turnaround_min} unit="min" color="#a78bfa" />
        <KPICard label="Berth Util" value={kpis?.berth_utilization_pct} unit="%" color="#fb923c" />
        <KPICard label="Total Cargo" value={kpis?.total_cargo_units} color="#4ade80" />
        <KPICard label="Cleared" value={kpis?.cleared_cargo} color="#4ade80" />
        <KPICard label="Blocked" value={kpis?.blocked_cargo} color="#f87171" />
      </div>

      {/* Congestion Forecast */}
      <Card style={{ marginBottom: 16 }}>
        <SectionTitle>
          🔮 Congestion Forecast (Next {forecastHours}h)
          <div style={{ display: 'flex', gap: 6 }}>
            {[6, 12, 24].map(h => (
              <Btn key={h} variant={forecastHours === h ? 'primary' : 'ghost'} onClick={() => refreshForecast(h)} style={{ fontSize: 10, padding: '3px 8px' }}>{h}h</Btn>
            ))}
          </div>
        </SectionTitle>
        {forecast.length > 0 ? (
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={forecast} margin={{ top: 5, right: 10, bottom: 5, left: -20 }}>
              <defs>
                <linearGradient id="forecastGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f87171" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#f87171" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2a3a" />
              <XAxis dataKey="label" tick={{ fill: '#475569', fontSize: 10 }} />
              <YAxis domain={[0, 100]} tick={{ fill: '#475569', fontSize: 10 }} />
              <Tooltip content={customTooltip} />
              <Legend wrapperStyle={{ fontSize: 11, color: '#64748b' }} />
              <Area type="monotone" dataKey="congestion_score" name="Congestion" stroke="#f87171" fill="url(#forecastGrad)" strokeWidth={2} dot={{ r: 2, fill: '#f87171' }} />
              <Line type="monotone" dataKey="berth_utilization" name="Berth %" stroke="#60a5fa" strokeWidth={1.5} dot={false} strokeDasharray="5 5" />
              <Line type="monotone" dataKey="yard_utilization" name="Yard %" stroke="#fb923c" strokeWidth={1.5} dot={false} strokeDasharray="5 5" />
            </AreaChart>
          </ResponsiveContainer>
        ) : <div style={{ textAlign: 'center', padding: 30, color: '#475569', fontSize: 13 }}>No forecast data</div>}
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
        <Card>
          <SectionTitle>Berth & Yard Utilization (24h)</SectionTitle>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={history} margin={{ top: 5, right: 10, bottom: 5, left: -20 }}>
              <defs>
                <linearGradient id="berthGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#60a5fa" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#60a5fa" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="yardGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#fb923c" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#fb923c" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2a3a" />
              <XAxis dataKey="hour" tick={{ fill: '#475569', fontSize: 10 }} />
              <YAxis domain={[40, 100]} tick={{ fill: '#475569', fontSize: 10 }} />
              <Tooltip content={customTooltip} />
              <Legend wrapperStyle={{ fontSize: 11, color: '#64748b' }} />
              <Area type="monotone" dataKey="berth_utilization_pct" name="Berth Util %" stroke="#60a5fa" fill="url(#berthGrad)" strokeWidth={2} dot={false} />
              <Area type="monotone" dataKey="yard_utilization_pct" name="Yard Util %" stroke="#fb923c" fill="url(#yardGrad)" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <SectionTitle>Turnaround Times (24h)</SectionTitle>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={history} margin={{ top: 5, right: 10, bottom: 5, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2a3a" />
              <XAxis dataKey="hour" tick={{ fill: '#475569', fontSize: 10 }} />
              <YAxis tick={{ fill: '#475569', fontSize: 10 }} />
              <Tooltip content={customTooltip} />
              <Legend wrapperStyle={{ fontSize: 11, color: '#64748b' }} />
              <Line type="monotone" dataKey="vessel_turnaround_min" name="Vessel TAT (min)" stroke="#a78bfa" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="truck_turnaround_min" name="Truck TAT (min)" stroke="#4ade80" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 16, marginBottom: 16 }}>
        <Card>
          <SectionTitle>AI Impact — Before vs After Optimization</SectionTitle>
          <div style={{ fontSize: 11, color: '#334155', marginBottom: 10 }}>Simulated demo results. Labeled as projected improvement.</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={aiImpactData} margin={{ top: 5, right: 10, bottom: 5, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2a3a" />
              <XAxis dataKey="metric" tick={{ fill: '#475569', fontSize: 10 }} />
              <YAxis tick={{ fill: '#475569', fontSize: 10 }} />
              <Tooltip contentStyle={{ background: '#0d1220', border: '1px solid #1e2a3a', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11, color: '#64748b' }} />
              <Bar dataKey="before" name="Before AI" fill="#f87171" radius={[3, 3, 0, 0]} />
              <Bar dataKey="after" name="After AI" fill="#4ade80" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <SectionTitle>Cargo Type Distribution</SectionTitle>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={cargoPie} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name, percent }) => `${name} ${Math.round(percent * 100)}%`} labelLine={false} style={{ fontSize: 10 }}>
                {cargoPie.map((entry, i) => <Cell key={entry.name} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ background: '#0d1220', border: '1px solid #1e2a3a', fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
            {cargoPie.map((item, i) => (
              <span key={item.name} style={{ fontSize: 11, color: COLORS[i % COLORS.length] }}>● {item.name}</span>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <SectionTitle>Gate Throughput (24h)</SectionTitle>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={history} margin={{ top: 5, right: 10, bottom: 5, left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e2a3a" />
            <XAxis dataKey="hour" tick={{ fill: '#475569', fontSize: 10 }} />
            <YAxis tick={{ fill: '#475569', fontSize: 10 }} />
            <Tooltip content={customTooltip} />
            <Bar dataKey="gate_throughput" name="Trucks/hour" fill="#60a5fa" radius={[2, 2, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}
