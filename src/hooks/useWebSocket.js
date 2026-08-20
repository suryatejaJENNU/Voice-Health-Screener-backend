import { useCallback, useEffect, useRef, useState } from 'react';

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8080/ws';

/**
 * Thin wrapper around a raw WebSocket. Call connect() to open it (we don't
 * auto-connect on mount so the mic permission prompt + call only happen when
 * the user actually clicks "Start Call"). onEvent receives every parsed
 * JSON message the server sends (event, ...data).
 */
export function useWebSocket(onEvent) {
  const wsRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  const connect = useCallback(() => {
    return new Promise((resolve, reject) => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        resolve();
        return;
      }
      const ws = new WebSocket(WS_URL);
      ws.binaryType = 'arraybuffer';

      ws.onopen = () => {
        setConnected(true);
        resolve();
      };
      ws.onerror = (err) => {
        reject(err);
      };
      ws.onclose = () => {
        setConnected(false);
      };
      ws.onmessage = (msg) => {
        try {
          const payload = JSON.parse(msg.data);
          onEventRef.current?.(payload);
        } catch {
          // Ignore non-JSON frames from the server (we don't send binary server->client)
        }
      };

      wsRef.current = ws;
    });
  }, []);

  const sendJson = useCallback((obj) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(obj));
    }
  }, []);

  const sendBinary = useCallback((blobOrBuffer) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(blobOrBuffer);
    }
  }, []);

  const disconnect = useCallback(() => {
    wsRef.current?.close();
    wsRef.current = null;
  }, []);

  useEffect(() => () => wsRef.current?.close(), []);

  return { connect, disconnect, sendJson, sendBinary, connected };
}
