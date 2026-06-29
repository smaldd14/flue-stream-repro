// Node consumer of the same stream the browser consumes. Expected: events=100.
import { createFlueClient } from "@flue/sdk";

const client = createFlueClient({ baseUrl: "http://localhost:4000" });

let events = 0;
let first = null;
const stream = client.agents.stream("supervisor", "demo:user", {
  live: false,
  offset: "-1",
  tail: 100,
});

const timeout = setTimeout(() => {
  console.log(`NODE RESULT: events=${events} (TIMED OUT after 6s)`);
  process.exit(1);
}, 6000);

for await (const event of stream) {
  if (events === 0) first = event?.type;
  events++;
}
clearTimeout(timeout);
console.log(`NODE RESULT: events=${events} firstType=${first} (completed)`);
process.exit(0);
