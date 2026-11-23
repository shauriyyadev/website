/**
 * Loads a page in a real headless Chrome over the DevTools Protocol and prints
 * every console message, uncaught exception and failed request, plus a text
 * snapshot of the rendered page.
 *
 * Usage: node scripts/inspect-page.mjs <url> [waitMs]
 */

import { spawn } from "node:child_process";
import { rm } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";

const CHROME =
  process.env["CHROME_PATH"] ?? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9333;
const PROFILE = "C:\\Users\\91955\\AppData\\Local\\Temp\\opencode\\chrome-cdp";

const url = process.argv[2];
const waitMs = Number(process.argv[3] ?? 12000);

if (!url) {
  console.error("Pass a URL.");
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
    "--disable-features=Translate",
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
    const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
    const info = await res.json();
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

const target = await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(url)}`, {
  method: "PUT",
}).then((r) => r.json());

const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();

function send(method, params = {}) {
  id += 1;
  const messageId = id;
  ws.send(JSON.stringify({ id: messageId, method, params }));
  return new Promise((resolve, reject) => {
    pending.set(messageId, { resolve, reject });
  });
}

const consoleLines = [];
const exceptions = [];
const failedRequests = [];
const badResponses = [];

ws.addEventListener("message", (event) => {
  const msg = JSON.parse(event.data);

  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(msg.error.message));
    else resolve(msg.result);
    return;
  }

  if (msg.method === "Runtime.consoleAPICalled") {
    const text = (msg.params.args ?? [])
      .map((a) => a.value ?? a.description ?? a.unserializableValue ?? a.type)
      .join(" ");
    consoleLines.push(`[${msg.params.type}] ${text}`);
  }

  if (msg.method === "Runtime.exceptionThrown") {
    const d = msg.params.exceptionDetails;
    exceptions.push(
      `${d.text}: ${d.exception?.description ?? d.exception?.value ?? ""}`.slice(0, 6000),
    );
  }

  if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error") {
    consoleLines.push(`[log] ${msg.params.entry.text}`);
  }

  if (msg.method === "Network.responseReceived" && msg.params.response.status >= 400) {
    badResponses.push(`${msg.params.response.status} ${msg.params.response.url}`.slice(0, 300));
  }

  if (msg.method === "Network.loadingFailed" && !msg.params.errorText.includes("ERR_ABORTED")) {
    failedRequests.push(`${msg.params.errorText} ${msg.params.type}`);
  }
});

await new Promise((resolve) => ws.addEventListener("open", resolve, { once: true }));
await send("Runtime.enable");
await send("Log.enable");
await send("Network.enable");
await send("Page.enable");

await sleep(waitMs);

const evalResult = await send("Runtime.evaluate", {
  expression: `JSON.stringify({
    title: document.title,
    text: document.body.innerText.slice(0, 2500),
    iframes: [...document.querySelectorAll('iframe')].map((f) => ({
      src: (f.getAttribute('src') || '').split('#')[0],
      height: f.style.height,
      width: f.style.width,
    })),
    hasWhop: typeof window.whop,
    hasTracking: typeof window.whop?.track,
    skeleton: document.querySelectorAll('.animate-pulse').length,
  })`,
  returnByValue: true,
});

console.log("=== URL ===");
console.log(url);
console.log("\n=== PAGE ===");
try {
  const parsed = JSON.parse(evalResult.result.value);
  console.log("title:", parsed.title);
  console.log("window.whop:", parsed.hasWhop, "| whop.track:", parsed.hasTracking);
  console.log("skeletons still rendered:", parsed.skeleton);
  console.log("frames:");
  for (const f of parsed.iframes) console.log(`  ${f.height || "?"} x ${f.width || "?"}  ${f.src}`);
  console.log("\n--- text ---");
  console.log(parsed.text);
} catch {
  console.log(evalResult.result.value ?? "(no value)");
}

console.log("\n=== CONSOLE ===");
console.log(consoleLines.length ? consoleLines.slice(0, 40).join("\n") : "(none)");

console.log("\n=== EXCEPTIONS ===");
console.log(exceptions.length ? exceptions.slice(0, 15).join("\n\n") : "(none)");

console.log("\n=== BAD RESPONSES ===");
console.log(badResponses.length ? badResponses.slice(0, 20).join("\n") : "(none)");

console.log("\n=== FAILED REQUESTS ===");
console.log(failedRequests.length ? failedRequests.slice(0, 20).join("\n") : "(none)");

ws.close();
chrome.kill();
process.exit(0);
