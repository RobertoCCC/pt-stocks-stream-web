"use client";

import { useEffect, useReducer, useRef } from "react";
import type { Message, Quote } from "./types";

/**
 * Custom hook that owns one WebSocket connection to the wsserver and
 * exposes a reactive map of latest quotes + a small ring buffer of recent
 * prices per symbol (for the sparkline).
 *
 * Design notes:
 *  - Reconnects with full-jitter exponential backoff (same shape as the
 *    Go poller's retry logic — symmetry is intentional).
 *  - Uses `useReducer` rather than `useState({...})` because the update
 *    pattern is a partial-map merge keyed by Symbol; a reducer makes that
 *    explicit and avoids functional setState callback gymnastics.
 *  - The connection is keyed on `url`; if the URL changes (e.g. dev/prod
 *    toggle), the previous socket is torn down cleanly.
 */

export type ConnectionStatus = "connecting" | "open" | "closed" | "error";

export interface SparklinePoint {
  ts: number;
  price: number;
}

interface State {
  quotes: Record<string, Quote>;
  history: Record<string, SparklinePoint[]>;
  status: ConnectionStatus;
  seq: number;
  lastTickAt: number | null;
}

const HISTORY_LIMIT = 30;

type Action =
  | { kind: "status"; status: ConnectionStatus }
  | { kind: "message"; msg: Message };

function reducer(state: State, action: Action): State {
  switch (action.kind) {
    case "status":
      return { ...state, status: action.status };
    case "message": {
      if (!action.msg.quotes?.length) return state;
      const quotes = { ...state.quotes };
      const history = { ...state.history };
      const ts = action.msg.server_ts ?? Date.now();
      for (const q of action.msg.quotes) {
        quotes[q.Symbol] = q;
        const prev = history[q.Symbol] ?? [];
        const next = prev.concat([{ ts, price: q.Price }]);
        // Bounded ring: keep last HISTORY_LIMIT points
        if (next.length > HISTORY_LIMIT) {
          next.splice(0, next.length - HISTORY_LIMIT);
        }
        history[q.Symbol] = next;
      }
      return {
        ...state,
        quotes,
        history,
        seq: action.msg.seq,
        lastTickAt: ts,
      };
    }
  }
}

const initialState: State = {
  quotes: {},
  history: {},
  status: "connecting",
  seq: 0,
  lastTickAt: null,
};

export function useStocksWs(url: string) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    let cancelled = false;
    let attempt = 0;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      if (cancelled) return;
      dispatch({ kind: "status", status: "connecting" });
      let ws: WebSocket;
      try {
        ws = new WebSocket(url);
      } catch {
        scheduleRetry();
        return;
      }
      wsRef.current = ws;

      ws.onopen = () => {
        attempt = 0;
        dispatch({ kind: "status", status: "open" });
      };
      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as Message;
          dispatch({ kind: "message", msg });
        } catch {
          // Ignore malformed frames; the server should never emit any but
          // we don't want to crash a tab if it ever does.
        }
      };
      ws.onerror = () => {
        dispatch({ kind: "status", status: "error" });
      };
      ws.onclose = () => {
        if (cancelled) return;
        dispatch({ kind: "status", status: "closed" });
        scheduleRetry();
      };
    };

    const scheduleRetry = () => {
      attempt += 1;
      // Full-jitter exponential backoff capped at 10s.
      const base = Math.min(10_000, 500 * 2 ** Math.min(attempt, 5));
      const delay = Math.floor(Math.random() * base);
      retryTimer = setTimeout(connect, delay);
    };

    connect();

    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
      const ws = wsRef.current;
      if (ws && ws.readyState !== WebSocket.CLOSED) {
        ws.close(1000, "navigate-away");
      }
    };
  }, [url]);

  return state;
}
