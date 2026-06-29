// Minimal replay of a Flue agent durable-stream catch-up response.
// Serves the exact body + Stream-* headers captured from a real `flue dev`
// agent stream, so the repro needs no Flue runtime, no LLM, no auth.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";

const body = readFileSync(new URL("./captured-body.json", import.meta.url));
const captured = JSON.parse(
  readFileSync(new URL("./captured-headers.json", import.meta.url), "utf8"),
);

const PORT = 4000;

createServer((req, res) => {
  // Permissive CORS so the browser client (different origin) can read the
  // Stream-* response headers the durable-streams client relies on.
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,HEAD,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "*");
  res.setHeader("Access-Control-Expose-Headers", "*");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  console.log(req.method, req.url);

  // Replay the captured catch-up for any agent stream GET. `live:false`
  // (offset=-1&tail=N) is a single catch-up read; Stream-Up-To-Date:true tells
  // the client it is caught up, so it should deliver the batch and finish.
  res.writeHead(200, {
    "content-type": captured["content-type"],
    "stream-next-offset": captured["stream-next-offset"],
    "stream-up-to-date": captured["stream-up-to-date"],
    etag: captured["etag"],
    "cache-control": "no-store",
  });
  res.end(body);
}).listen(PORT, () => {
  console.log(`replay server on http://localhost:${PORT}`);
});
