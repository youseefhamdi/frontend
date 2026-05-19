"use client";

import { useEffect, useRef, useState } from "react";

export type PipelineEvent = {
  stage: string;
  status: string;
  at: string;
  [key: string]: unknown;
};

export function usePipelineSocket(publicId: string | null) {
  const [lastEvent, setLastEvent] = useState<PipelineEvent | null>(null);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectCountRef = useRef(0);

  useEffect(() => {
    if (!publicId) return;
    reconnectCountRef.current = 0;

    const connect = () => {
      // Derive WebSocket URL from current page protocol
      const isDev = window.location.hostname === "localhost" && window.location.port === "3000";
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const host = isDev ? "127.0.0.1:8000" : window.location.host;
      const token = localStorage.getItem("doctorAccessToken") || localStorage.getItem("accessToken") || "";
      const wsUrl = `${protocol}//${host}/ws/pipeline/${encodeURIComponent(publicId)}/?token=${encodeURIComponent(token)}`;

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        // Clear any pending reconnect
        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current);
          reconnectTimeoutRef.current = null;
        }
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as PipelineEvent;
          setLastEvent(data);
        } catch {
          // Ignore malformed messages
        }
      };

      ws.onclose = (ev) => {
        setConnected(false);
        // SECURITY: Stop reconnecting on auth failure (4001/4003), otherwise max 10 retries
        if (ev.code === 4001 || ev.code === 4003) return;
        if (reconnectCountRef.current < 10) {
          reconnectCountRef.current++;
          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, 3000);
        }
      };

      ws.onerror = () => {
        // Errors are handled by onclose reconnection
        ws.close();
      };
    };

    connect();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [publicId]);

  return { lastEvent, connected };
}
