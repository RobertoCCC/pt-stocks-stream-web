"use client";

import { useEffect, useState } from "react";
import { useStocksWs, type ConnectionStatus } from "@/lib/useStocksWs";
import { Sparkline } from "@/lib/sparkline";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:8080/ws";

export default function Home() {
  const { quotes, history, status, seq, lastTickAt } = useStocksWs(WS_URL);

  // Sort by symbol so the grid is stable as new quotes arrive.
  const rows = Object.values(quotes).sort((a, b) =>
    a.Symbol.localeCompare(b.Symbol),
  );

  return (
    <div className="min-h-dvh bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <header className="border-b border-zinc-200 dark:border-zinc-800">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-5">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              PSI-20 live stream
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Real-time prices pushed over WebSocket. Demo data unless the
              poller is pointed at Yahoo Finance.
            </p>
          </div>
          <ConnectionBadge status={status} seq={seq} lastTickAt={lastTickAt} />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        {rows.length === 0 ? (
          <EmptyState status={status} />
        ) : (
          <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <table className="w-full text-sm">
              <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-3 text-left">Symbol</th>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-right">Price</th>
                  <th className="px-4 py-3 text-right">Change</th>
                  <th className="px-4 py-3 text-right">%</th>
                  <th className="px-4 py-3 text-right">Trend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {rows.map((q) => {
                  const positive = (q.Change ?? 0) >= 0;
                  const trendClass = positive
                    ? "text-emerald-500"
                    : "text-rose-500";
                  return (
                    <tr key={q.Symbol}>
                      <td className="px-4 py-3 font-mono text-xs text-zinc-500 dark:text-zinc-400">
                        {q.Symbol}
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {q.Name ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {q.Price.toFixed(2)} {q.Currency ?? ""}
                      </td>
                      <td
                        className={`px-4 py-3 text-right tabular-nums ${trendClass}`}
                      >
                        {positive ? "+" : ""}
                        {(q.Change ?? 0).toFixed(2)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right tabular-nums ${trendClass}`}
                      >
                        {positive ? "+" : ""}
                        {(q.ChangePercent ?? 0).toFixed(2)}%
                      </td>
                      <td className="px-4 py-3">
                        <div
                          className={`flex justify-end ${trendClass}`}
                          title={`${history[q.Symbol]?.length ?? 0} ticks`}
                        >
                          <Sparkline points={history[q.Symbol] ?? []} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <Footer />
      </main>
    </div>
  );
}

function ConnectionBadge({
  status,
  seq,
  lastTickAt,
}: {
  status: ConnectionStatus;
  seq: number;
  lastTickAt: number | null;
}) {
  // Re-render once a second so the "Xs ago" label stays fresh. The lazy
  // initialiser is called once and treated as pure; the interval drives
  // subsequent updates from an effect callback.
  const [now, setNow] = useState<number>(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const dotColor = {
    open: "bg-emerald-500",
    connecting: "bg-amber-400 animate-pulse",
    closed: "bg-zinc-400",
    error: "bg-rose-500",
  }[status];

  const label = {
    open: "live",
    connecting: "connecting…",
    closed: "reconnecting…",
    error: "error",
  }[status];

  const age = lastTickAt
    ? `${Math.max(0, Math.round((now - lastTickAt) / 1000))}s ago`
    : "no ticks yet";

  return (
    <div className="flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-900">
      <span className={`h-2 w-2 rounded-full ${dotColor}`} aria-hidden />
      <span className="font-medium">{label}</span>
      <span className="text-zinc-400">·</span>
      <span className="text-zinc-500 dark:text-zinc-400">seq {seq}</span>
      <span className="text-zinc-400">·</span>
      <span className="text-zinc-500 dark:text-zinc-400">{age}</span>
    </div>
  );
}

function EmptyState({ status }: { status: ConnectionStatus }) {
  return (
    <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-12 text-center dark:border-zinc-700 dark:bg-zinc-900">
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        {status === "open"
          ? "Connected — waiting for the first tick…"
          : "Connecting to the WebSocket feed…"}
      </p>
    </div>
  );
}

function Footer() {
  return (
    <footer className="mt-10 text-xs text-zinc-500 dark:text-zinc-400">
      <p>
        Built with Go, Redis pub/sub, and Next.js. Prices are illustrative and
        not investment advice.{" "}
        <a
          href="https://github.com/RobertoCCC/pt-stocks-stream"
          className="font-medium text-zinc-700 underline-offset-4 hover:underline dark:text-zinc-300"
        >
          Source on GitHub
        </a>
        .
      </p>
    </footer>
  );
}
