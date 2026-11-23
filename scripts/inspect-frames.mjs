/**
 * Prints the visible text and input inventory of every frame on a page,
 * including cross-origin iframes (Whop Elements runs in its own origin, so
 * `iframe.contentDocument` is blocked and the main-frame snapshot shows
 * nothing but an empty box).
 *
 * Usage: node scripts/inspect-frames.mjs <url> [waitMs]
 */
import { spawn } from "node:child_process";
import { rm } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";

const CHROME =
  process.env["CHROME_PATH"] ?? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9338;
const PROFILE = "C:\\Users\\91955\\AppData\\Local\\Temp\\opencode\\chrome-frames";

const url = process.argv[2];
const waitMs = Number(process.argv[3] ?? 12000);
if (!url) {
  console.error("Usage: node scripts/inspect-frames.mjs <url> [waitMs]");
  process.exit(1);
}

await rm(PROFILE, { recursive: true, force: true });

const chrome = spawn(
  CHROME,
  [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    "--no-first-run",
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
  } catch {
    /* not up yet */
  }
}
if (!wsUrl) {
  chrome.kill();
  console.error("Chrome did not expose a debugging socket.");
  process.exit(1);
}

const target = await (
  await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })
).json();

const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();

function send(method, params = {}, sessionId) {
  const messageId = (id += 1);
  ws.send(JSON.stringify({ id: messageId, method, params, ...(sessionId ? { sessionId } : {}) }));
  return new Promise((resolve, reject) => pending.set(messageId, { resolve, reject }));
}

ws.addEventListener("message", (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
  }
});

await new Promise((resolve) => ws.addEventListener("open", resolve, { once: true }));
await send("Page.enable");
await send("Page.navigate", { url });
await sleep(waitMs);

const { targetInfos } = await send("Target.getTargets");
const frames = targetInfos.filter(
  (t) => t.type === "iframe" || (t.type === "page" && t.targetId === target.id),
);

const expression = `(() => {
  const fields = [...document.querySelectorAll('input, select, textarea, button')].map((el) => ({
    tag: el.tagName.toLowerCase(),
    type: el.getAttribute('type') || '',
    name: el.getAttribute('name') || el.getAttribute('autocomplete') || '',
    label: (el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.textContent || '').trim().slice(0, 70),
    visible: !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length),
  })).filter((f) => f.visible);
  return {
    href: location.href.slice(0, 120),
    text: (document.body.innerText || '').replace(/\\n{2,}/g, '\\n').trim().slice(0, 2600),
    fields,
  };
})()`;

for (const frame of frames) {
  let sessionId;
  try {
    ({ sessionId } = await send("Target.attachToTarget", {
      targetId: frame.targetId,
      flatten: true,
    }));
    const { result } = await send("Runtime.evaluate", { expression, returnByValue: true }, sessionId);
    const value = result.value;
    if (!value) continue;
    console.log(`\n=== ${frame.type} ${frame.url.slice(0, 110)}`);
    console.log(value.text);
    if (value.fields.length) {
      console.log("--- fields ---");
      for (const f of value.fields) {
        console.log(`  <${f.tag}${f.type ? ` type=${f.type}` : ""}> ${f.name} :: ${f.label}`);
      }
    }
  } catch (error) {
    console.log(`\n=== ${frame.type} ${frame.url.slice(0, 110)} (unreadable: ${error.message})`);
  } finally {
    if (sessionId) await send("Target.detachFromTarget", { sessionId }).catch(() => {});
  }
}

ws.close();
chrome.kill();
process.exit(0);
