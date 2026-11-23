/**
 * Captures every request the page makes to the Whop tracking host, so a pixel
 * event can be proven rather than assumed.
 *
 * Scrolls the page in steps after load, because viewport-based events
 * (`service_viewed`) only fire once their card is actually on screen.
 *
 * Usage: node scripts/probe-pixel.mjs <url> [waitMs] [width] [height]
 */
import { spawn } from "node:child_process";
import { rm } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9336;
const PROFILE = "C:\\Users\\91955\\AppData\\Local\\Temp\\opencode\\chrome-pixel";
const url = process.argv[2];
const waitMs = Number(process.argv[3] ?? 18000);
const width = Number(process.argv[4] ?? 1440);
const height = Number(process.argv[5] ?? 900);

await rm(PROFILE, { recursive: true, force: true });

const chrome = spawn(
  CHROME,
  [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${PROFILE}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);

let wsUrl;
for (let i = 0; i < 60; i += 1) {
  await sleep(250);
  try {
    const info = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json();
    wsUrl = info.webSocketDebuggerUrl;
    if (wsUrl) break;
  } catch {}
}
if (!wsUrl) {
  chrome.kill();
  process.exit(1);
}

const target = await (
  await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })
).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
const hits = [];
const bodies = [];

function send(method, params = {}) {
  const messageId = (id += 1);
  ws.send(JSON.stringify({ id: messageId, method, params }));
  return new Promise((resolve, reject) => pending.set(messageId, { resolve, reject }));
}

ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    const p = pending.get(m.id);
    pending.delete(m.id);
    m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result);
    return;
  }
  if (m.method === "Network.requestWillBeSent") {
    const r = m.params.request;
    if (!r.url.includes("t.whop.tw")) return;
    hits.push({ id: m.params.requestId, method: r.method, url: r.url, body: r.postData });
  }
  if (m.method === "Network.responseReceived" && m.params.response.url.includes("t.whop.tw")) {
    bodies.push({ id: m.params.requestId, status: m.params.response.status });
  }
});

await new Promise((r) => ws.addEventListener("open", r, { once: true }));
await send("Network.enable");
await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", {
  width,
  height,
  deviceScaleFactor: 1,
  mobile: width < 600,
});
await send("Page.navigate", { url });
await sleep(3500);

// Walk down the page so IntersectionObserver-driven events can fire.
for (let step = 1; step <= 6; step += 1) {
  await send("Runtime.evaluate", {
    expression: `window.scrollTo({ top: document.documentElement.scrollHeight * ${step / 6}, behavior: "instant" })`,
  });
  await sleep(900);
}

await sleep(waitMs);

console.log("URL:", url);
console.log(`whop tracking requests: ${hits.length}\n`);
for (const h of hits) {
  const body = h.body ? h.body.slice(0, 320) : "";
  console.log(`${h.method} ${h.url}`);
  if (body) console.log(`   body: ${body}`);
}

const interesting = hits.filter((h) =>
  /deposit_started|service_viewed|estimate_requested|"lead"/.test(h.body ?? ""),
);
console.log(
  `\ncustom events seen: ${interesting.map((h) => (h.body ?? "").match(/"event_?name":"([^"]+)"/)?.[1] ?? "?").join(", ") || "(none)"}`,
);

ws.close();
chrome.kill();
process.exit(0);
