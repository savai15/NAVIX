import { useEffect, useRef, useCallback, useState } from 'react';

export default function useEventStream(onEvent) {
  const esRef = useRef(null);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [connected, setConnected] = useState(false);

  const connect = useCallback(() => {
    if (esRef.current) esRef.current.close();
    const es = new EventSource('/api/stream');
    esRef.current = es;

    es.onopen = () => setConnected(true);
    es.onerror = () => { setConnected(false); setTimeout(connect, 5000); };
    es.onmessage = (e) => {
      try {
        const event = JSON.parse(e.data);
        setLastUpdated(new Date());
        if (onEvent) onEvent(event);
      } catch (_) { /* ignore */ }
    };
  }, [onEvent]);

  useEffect(() => { connect(); return () => { if (esRef.current) esRef.current.close(); }; }, [connect]);

  return { lastUpdated, connected, reconnect: connect };
}
