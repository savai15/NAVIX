import React, { useState, useRef, useEffect } from 'react';
import { chatWithAssistant } from '../services/api';

const SUGGESTIONS = [
  'Which vessels are at risk of delay?',
  'Why is the port congestion risk high?',
  'What cargo will be affected by V-101 delay?',
  'Which trucks should be rescheduled?',
  'What is causing the gate congestion?',
  'Simulate a 2-hour delay for MV Gujarat Star.',
];

export default function Assistant({ onClose }) {
  const [messages, setMessages] = useState([
    { role: 'assistant', text: 'Port AI Control Tower online. I have full visibility into all port operations. How can I help you?', timestamp: new Date() }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const send = async (msg) => {
    const text = (msg || input).trim();
    if (!text) return;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text, timestamp: new Date() }]);
    setLoading(true);
    try {
      const res = await chatWithAssistant(text);
      setMessages(prev => [...prev, { role: 'assistant', text: res.data.response, timestamp: new Date(), mode: res.data.mode }]);
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', text: 'Unable to connect to AI backend. Please ensure the server is running.', timestamp: new Date() }]);
    }
    setLoading(false);
  };

  return (
    <div style={{ position: 'fixed', bottom: 24, right: 24, width: 400, height: 560, background: '#0d1220', border: '1px solid #1e2a3a', borderRadius: 14, display: 'flex', flexDirection: 'column', zIndex: 1000, boxShadow: '0 20px 60px rgba(0,0,0,0.6)' }}>
      {/* Header */}
      <div style={{ padding: '14px 18px', borderBottom: '1px solid #1e2a3a', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(96,165,250,0.05)', borderRadius: '14px 14px 0 0' }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#60a5fa' }}>🤖 AI Operations Assistant</div>
          <div style={{ fontSize: 10, color: '#475569', marginTop: 1 }}>Powered by IBM Granite</div>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#475569', cursor: 'pointer', fontSize: 18, lineHeight: 1 }}>×</button>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {messages.map((m, i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
            <div style={{
              maxWidth: '88%', padding: '9px 13px', borderRadius: m.role === 'user' ? '12px 12px 3px 12px' : '12px 12px 12px 3px',
              background: m.role === 'user' ? 'rgba(96,165,250,0.15)' : '#131c2e',
              border: `1px solid ${m.role === 'user' ? 'rgba(96,165,250,0.2)' : '#1e2a3a'}`,
              fontSize: 13, color: '#e2e8f0', lineHeight: 1.5,
            }}>
              {m.text}
            </div>
            <div style={{ fontSize: 10, color: '#334155', marginTop: 2 }}>
              {m.mode === 'demo' && '⚡ demo mode · '}{m.timestamp.toLocaleTimeString()}
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ padding: '9px 13px', background: '#131c2e', borderRadius: '12px 12px 12px 3px', border: '1px solid #1e2a3a', fontSize: 13, color: '#60a5fa' }}>
              Analyzing port data...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Suggestions */}
      <div style={{ padding: '6px 10px', display: 'flex', gap: 5, flexWrap: 'wrap', borderTop: '1px solid #1e2a3a' }}>
        {SUGGESTIONS.slice(0, 3).map(s => (
          <button key={s} onClick={() => send(s)} style={{ fontSize: 10, padding: '3px 8px', borderRadius: 12, background: 'rgba(96,165,250,0.07)', color: '#64748b', border: '1px solid #1e2a3a', cursor: 'pointer' }}>
            {s.slice(0, 35)}…
          </button>
        ))}
      </div>

      {/* Input */}
      <div style={{ padding: '10px 12px', borderTop: '1px solid #1e2a3a', display: 'flex', gap: 8 }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
          placeholder="Ask about port operations..."
          style={{ flex: 1, background: '#131c2e', border: '1px solid #1e2a3a', borderRadius: 8, padding: '8px 12px', fontSize: 13, color: '#e2e8f0', outline: 'none' }}
        />
        <button onClick={() => send()} disabled={loading || !input.trim()} style={{ padding: '8px 14px', borderRadius: 8, background: 'rgba(96,165,250,0.15)', color: '#60a5fa', border: '1px solid rgba(96,165,250,0.3)', cursor: 'pointer', fontSize: 13, fontWeight: 600, opacity: loading || !input.trim() ? 0.5 : 1 }}>
          ↑
        </button>
      </div>
    </div>
  );
}
