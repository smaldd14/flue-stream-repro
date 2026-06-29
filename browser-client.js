import { createFlueClient } from "@flue/sdk";

const SERVER = "http://localhost:4000";
const out = document.getElementById("out");
const log = (m) => {
  console.log(m);
  out.textContent += m + "\n";
};

// Control: raw fetch of the exact same URL. Expected: 200, full body, fast.
document.getElementById("raw").onclick = async () => {
  const t0 = Date.now();
  const r = await fetch(`${SERVER}/agents/supervisor/demo:user?offset=-1&tail=100`);
  const body = await r.text();
  log(
    `RAW: status=${r.status} ms=${Date.now() - t0} bytes=${body.length} upToDate=${r.headers.get(
      "stream-up-to-date",
    )}`,
  );
};

// Same stream via @flue/sdk. Expected (bug): events=0, hangs, no error.
document.getElementById("sdk").onclick = async () => {
  const client = createFlueClient({ baseUrl: SERVER });
  let events = 0;
  const stream = client.agents.stream("supervisor", "demo:user", {
    live: false,
    offset: "-1",
    tail: 100,
  });
  const timeout = setTimeout(
    () => log(`SDK RESULT: events=${events} (TIMED OUT after 6s)`),
    6000,
  );
  try {
    for await (const event of stream) events++;
    clearTimeout(timeout);
    log(`SDK RESULT: events=${events} (completed)`);
  } catch (e) {
    clearTimeout(timeout);
    log(`SDK RESULT: error ${e.message}`);
  }
};
