import { useEffect, useRef, useState } from 'react';
import { getAuthHeaders } from '../services/apiClient';

interface UseDriverSSEOptions {
  driverId: string | null;
  onRideEvent: () => void;
  onChatEvent?: () => void;
  enabled?: boolean;
}

/**
 * Connects to the driver SSE endpoint and triggers callbacks on ride/chat events.
 * EventSource auto-reconnects on disconnect (browser built-in).
 */
export function useDriverSSE({ driverId, onRideEvent, onChatEvent, enabled = true }: UseDriverSSEOptions) {
  const [connected, setConnected] = useState(false);
  const onRideEventRef = useRef(onRideEvent);
  const onChatEventRef = useRef(onChatEvent);

  // Keep refs in sync to avoid stale closures without re-creating EventSource
  useEffect(() => { onRideEventRef.current = onRideEvent; }, [onRideEvent]);
  useEffect(() => { onChatEventRef.current = onChatEvent; }, [onChatEvent]);

  useEffect(() => {
    if (!enabled || !driverId) {
      setConnected(false);
      return;
    }

    // EventSource can't set custom headers — pass auth via query params.
    // getAuthHeaders() reads from localStorage('furama_user') → { x-user-id, x-user-role }
    const auth = getAuthHeaders();
    const params = new URLSearchParams(auth);
    const es = new EventSource(`/api/v1/events/driver?${params}`);

    es.addEventListener('connected', () => {
      setConnected(true);
    });

    es.addEventListener('ride-created', () => {
      onRideEventRef.current();
    });

    es.addEventListener('ride-updated', () => {
      onRideEventRef.current();
    });

    es.addEventListener('chat-message', () => {
      onChatEventRef.current?.();
    });

    es.onerror = () => {
      setConnected(false);
      // EventSource auto-reconnects; no manual retry needed
    };

    es.onopen = () => {
      setConnected(true);
    };

    return () => {
      es.close();
      setConnected(false);
    };
  }, [enabled, driverId]);

  return { connected };
}
