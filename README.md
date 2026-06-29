# `@flue/sdk` `agents.stream()` hangs in the browser (works in Node)

Minimal reproduction: `client.agents.stream(..., { live: false })` consumes a
catch-up durable-stream read fine in **Node**, but in the **browser** it never
yields any events — no events, no error, never resolves. A plain `fetch()` of the
exact same URL in the same browser returns `200` with the full body in a few
milliseconds, so the transport, server, and response are fine; only the SDK's
stream consumption hangs.

## Versions

- `@flue/sdk` `1.0.0-beta.7`
- `@durable-streams/client` `0.2.6` (transitive)
- Node `22.23.1`
- Vite `6.4.3`
- Chrome (stable, macOS) — reproduced in both `vite dev` and a `vite build` production bundle

## What this repro does

To keep it self-contained (no Flue runtime, no LLM, no auth), `server.mjs` is a
~40-line static HTTP server that **replays a real catch-up response** captured
from a live `flue dev` agent stream: the exact JSON body (100 events) plus the
`Stream-Up-To-Date: true` / `Stream-Next-Offset` headers. `captured-body.json`
and `captured-headers.json` are that capture.

Both clients then call the identical:

```js
client.agents.stream("supervisor", "demo:user", { live: false, offset: "-1", tail: 100 })
```

## Run it

```sh
npm install
npm run server          # terminal 1 — replay server on :4000
```

Node consumer (expected: `events=100`):

```sh
npm run node-client     # terminal 2
# -> NODE RESULT: events=100 firstType=thinking_delta (completed)
```

Browser consumer (bug: `events=0`, hangs):

```sh
npm run dev             # terminal 2 — Vite on :5173
# open the page, click "SDK agents.stream()"
# -> SDK RESULT: events=0 (TIMED OUT after 6s)
# click "Raw fetch (control)"
# -> RAW: status=200 ms=6 bytes=58726 upToDate=true
```

## Observed

| client | result |
| --- | --- |
| Node, `agents.stream` | ✅ `events=100`, completes |
| Browser, raw `fetch` (control) | ✅ `200`, full body, ~5ms |
| Browser, `agents.stream` (vite dev) | ❌ `events=0`, hangs, no error |
| Browser, `agents.stream` (`vite build` prod) | ❌ `events=0`, hangs, no error |

The hang is deterministic in the browser (4/4 runs). Because the production
Rollup bundle also hangs, this is not a Vite dep-optimization artifact.

## Note on where it stalls

Instrumenting `Response.prototype.text` shows it is **never called** during the
hang — i.e. the stream's internal response reader never yields the first
(already-received) response, so `subscribeJson` never parses the body. The fetch
itself succeeds (a patched `window.fetch` records one `200`).
