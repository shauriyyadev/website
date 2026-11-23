/**
 * Drives the in-page checkout and reports why (or whether) it loaded.
 *
 * Cross-origin iframes are opaque to the main frame, so Element content is read
 * through `Target.attachToTarget` on each OOPIF, and failures are collected from
 * console messages, `Log.entryAdded`, and `Network.loadingFailed` — a form that
 * renders nothing is nearly always an element call rejected in the console.
 *
 * Usage: node scripts/probe-checkout.mjs [url] [waitMs]
 */
import { spawn } from "node:child_process";
import { rm } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";

const CHROME =
  process.env["CHROME_PATH"] ?? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9339;
const PROFILE = "C:\\Users\\91955\\AppData\\Local\\Temp\\opencode\\chrome-checkout";

const url = process.argv[2] ?? "http://localhost:8080/pay/deposit";
const waitMs = Number(process.argv[3] ?? 20000);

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
const consoleLines = [];
const logEntries = [];
const failures = [];
const badResponses = [];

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
    return;
  }

  if (msg.method === "Runtime.consoleAPICalled") {
    const text = (msg.params.args ?? [])
      .map((a) => a.value ?? a.description ?? a.unserializableValue ?? "")
      .join(" ")
      .slice(0, 400);
    if (text) consoleLines.push(`[${msg.params.type}] ${text}`);
  }

  if (msg.method === "Log.entryAdded") {
    const { level, text, url: source } = msg.params.entry;
    logEntries.push(`[${level}] ${text.slice(0, 300)}${source ? ` (${source.slice(0, 80)})` : ""}`);
  }

  if (msg.method === "Network.loadingFailed") {
    const { errorText, blockedReason, type } = msg.params;
    failures.push(`${type ?? "?"} ${errorText}${blockedReason ? ` (${blockedReason})` : ""}`);
  }

  if (msg.method === "Network.responseReceived") {
    const { status, url: responseUrl } = msg.params.response;
    if (status >= 400 && /whop|elements/i.test(responseUrl)) {
      badResponses.push(`${status} ${responseUrl.slice(0, 130)}`);
    }
  }
});

await new Promise((resolve) => ws.addEventListener("open", resolve, { once: true }));
await send("Runtime.enable");
await send("Log.enable");
await send("Network.enable");
await send("Page.enable");
await send("Page.navigate", { url });
await sleep(waitMs);

const frameExpression = `(() => {
  const fields = [...document.querySelectorAll('input, select, textarea')].map((el) => ({
    type: el.getAttribute('type') || el.tagName.toLowerCase(),
    name: el.getAttribute('name') || el.getAttribute('autocomplete') || '',
    label: (el.getAttribute('aria-label') || el.getAttribute('placeholder') || '').trim().slice(0, 50),
  }));
  const buttons = [...document.querySelectorAll('button')].map((el) =>
    (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 50),
  );
  return {
    href: location.href.slice(0, 60),
    text: (document.body.innerText || '').replace(/\\n{2,}/g, '\\n').trim().slice(0, 1200),
    fields,
    buttons,
  };
})()`;

const { targetInfos } = await send("Target.getTargets");
const frames = targetInfos.filter((t) => t.type === "iframe" || t.type === "page");

console.log(`\n=== ${url}`);
for (const frame of frames) {
  let sessionId;
  try {
    ({ sessionId } = await send("Target.attachToTarget", {
      targetId: frame.targetId,
      flatten: true,
    }));
    const { result } = await send(
      "Runtime.evaluate",
      { expression: frameExpression, returnByValue: true },
      sessionId,
    );
    const value = result.value;
    if (!value) continue;
    const name = frame.url.split("/amber/")[1]?.split("/index")[0] ?? frame.url.slice(0, 90);
    console.log(`\n--- frame ${frame.type}: ${name}`);
    console.log(value.text || "(empty)");
    if (value.fields.length) {
      console.log(
        "fields: " +
          value.fields.map((f) => `${f.type}:${f.name || f.label || "?"}`).join(", "),
      );
    }
    if (value.buttons.length) console.log("buttons: " + value.buttons.join(" | "));
  } catch (error) {
    console.log(`\n--- frame ${frame.type} unreadable: ${error.message}`);
  } finally {
    if (sessionId) await send("Target.detachFromTarget", { sessionId }).catch(() => {});
  }
}

const interesting = consoleLines.filter((line) => !/Download the React DevTools/i.test(line));

console.log("\n=== console");
console.log(interesting.slice(0, 40).join("\n") || "(none)");

console.log("\n=== log entries");
console.log(logEntries.slice(0, 25).join("\n") || "(none)");

console.log("\n=== failed requests");
console.log([...new Set(failures)].slice(0, 20).join("\n") || "(none)");

console.log("\n=== whop responses >= 400");
console.log([...new Set(badResponses)].slice(0, 20).join("\n") || "(none)");

ws.close();
chrome.kill();
process.exit(0);
