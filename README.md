# pt-stocks-stream-web

Next.js frontend for [`pt-stocks-stream`](https://github.com/RobertoCCC/pt-stocks-stream) — a live PSI-20 ticker fanned out over WebSocket from a Go backend.

The page maintains a single WebSocket connection to the fan-out server, decodes each tick envelope, and updates a sortable grid with per-symbol sparklines. Reconnects use full-jitter exponential backoff so a transient drop does not cause a stampede when many tabs reconnect at once.

## Live demo

- **App**: <https://pt-stocks-stream-web.vercel.app>
- **WebSocket backend**: see the [main repo](https://github.com/RobertoCCC/pt-stocks-stream) for the Go services that publish the stream.

## Stack

- Next.js 16 (App Router + Turbopack)
- React 19
- TypeScript
- Tailwind CSS v4
- Native browser `WebSocket` (no socket.io / no third-party WS client)

## Local development

The frontend expects a wsserver reachable at `NEXT_PUBLIC_WS_URL`. The easiest way to get one running is to clone the backend repo and use its docker-compose:

```bash
git clone https://github.com/RobertoCCC/pt-stocks-stream
cd pt-stocks-stream
docker compose up --build
```

Then in this repo:

```bash
cp .env.example .env.local       # NEXT_PUBLIC_WS_URL=ws://localhost:8080/ws
npm install
npm run dev
```

Open <http://localhost:3000>.

## Scripts

| Script              | Purpose                                |
| ------------------- | -------------------------------------- |
| `npm run dev`       | Start the Turbopack dev server.        |
| `npm run build`     | Production build.                      |
| `npm run start`     | Serve the production build.            |
| `npm run lint`      | Run ESLint.                            |
| `npm run typecheck` | `tsc --noEmit` — strict TypeScript.    |

## Environment

| Variable              | Default                  | Notes                              |
| --------------------- | ------------------------ | ---------------------------------- |
| `NEXT_PUBLIC_WS_URL`  | `ws://localhost:8080/ws` | WebSocket endpoint of the wsserver. |

## Design notes

- **One source of truth.** `useStocksWs` owns the connection lifecycle and keeps the latest quote per symbol plus a 30-point ring buffer for the sparkline. Components are pure renderers over that state.
- **Reactive without churn.** The reducer merges incoming quotes into a keyed map — React only re-renders rows whose props changed, which keeps the page smooth even when ticks arrive every second.
- **Connection badge stays honest.** The header dot reflects the real `WebSocket.readyState`, and the "Xs ago" label refreshes every second from a single `setInterval`.

## License

MIT — see [LICENSE](./LICENSE).
