/**
 * Drives the estimate form in a real browser: fills it, submits it, then reports
 * the network calls to Whop tracking and the confirmation state on screen.
 *
 * Usage: node scripts/probe-form.mjs [url] [waitMs]
 */
import { spawn } from "node:child_process";
import { rm } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9337;
const PROFILE = "C:\\Users\\91955\\AppData\\Local\\Temp\\opencode\\chrome-form";
const url = process.argv[2] ?? "https://vanguard-roofing.whop.site/#planner";
const waitMs = Number(process.argv[3] ?? 18000);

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
const events = [];
const apiCalls = [];
let leadBody = "";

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
    if (r.url.includes("t.whop.tw/conversions") && r.postData) {
      const name = r.postData.match(/"event_name":"([^"]+)"/)?.[1];
      if (name) events.push(name);
      if (name === "lead") leadBody = r.postData.slice(0, 600);
    }
    if (r.url.includes("/api/whop/leads"))
      apiCalls.push({ method: r.method, body: r.postData?.slice(0, 300) });
  }
  if (
    m.method === "Network.responseReceived" &&
    m.params.response.url.includes("/api/whop/leads")
  ) {
    apiCalls.push({ status: m.params.response.status });
  }
});

await new Promise((r) => ws.addEventListener("open", r, { once: true }));
await send("Network.enable");
await send("Page.enable");
await send("Page.navigate", { url });
await sleep(9000);

const fill = await send("Runtime.evaluate", {
  expression: `(() => {
    const set = (sel, val) => {
      const el = document.querySelector(sel);
      if (!el) return sel + ':missing';
      el.value = val;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return sel + ':ok';
    };
    const out = [
      set('input[name="name"]', 'Dana Whitfield'),
      set('input[name="phone"]', '4135550123'),
      set('input[name="email"]', 'dana.whitfield@example.com'),
      set('input[name="address"]', '22 Maple Ridge Rd, Springfield'),
      set('select[name="solution"]', 'Storm Damage Repair'),
      set('textarea[name="notes"]', 'Hail damage on the south slope, claim filed.'),
    ];
    const form = document.querySelector('form');
    if (!form) return out.join(' | ') + ' | form:missing';
    form.requestSubmit();
    return out.join(' | ') + ' | submitted';
  })()`,
  returnByValue: true,
});
console.log("fill:", fill.result.value);

await sleep(waitMs - 9000);

const state = await send("Runtime.evaluate", {
  expression: `document.body.innerText.includes('Estimate request sent') ? 'confirmed' : (document.querySelector('[role="alert"]')?.innerText ?? 'no confirmation yet')`,
  returnByValue: true,
});

console.log("form state:", state.result.value);

// The success card offers a way back to a blank form; clicking it must clear
// every answer, not reopen the form with the previous buyer's details.
const click = await send("Runtime.evaluate", {
  expression: `(() => {
    const link = [...document.querySelectorAll('button')].find((el) =>
      el.textContent.trim() === 'Start a new request',
    );
    if (!link) return 'reset link missing';
    link.click();
    return 'reset link clicked';
  })()`,
  returnByValue: true,
});
await sleep(600);

const reset = await send("Runtime.evaluate", {
  expression: `JSON.stringify({
    successGone: !document.body.innerText.includes('Estimate request sent'),
    values: ['name', 'phone', 'email', 'address', 'notes'].map((name) => {
      const el = document.querySelector('[name="' + name + '"]');
      return el ? el.value : '(missing)';
    }),
    submit: document.querySelector('form button[type="submit"]')?.innerText.trim() ?? '(missing)',
  })`,
  returnByValue: true,
});
console.log("after reset:", click.result.value, reset.result.value);
console.log("api calls:", JSON.stringify(apiCalls, null, 1));
console.log("pixel events:", events.join(", ") || "(none)");
console.log("lead event body:", leadBody || "(none)");

ws.close();
chrome.kill();
process.exit(0);
