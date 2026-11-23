/**
 * Captures an element in a forced interaction state so the hover / press /
 * focus treatments can be looked at, not just asserted.
 *
 * Usage:
 *   node scripts/hover-shot.mjs <url> <selector> <out.png> [state] [width] [height] [waitMs]
 *
 * state: hover (default) | active | focus
 *
 * `active` holds the mouse button down before the frame is taken, so the :active
 * rule is what gets captured. `focus` calls element.focus({ focusVisible: true })
 * through the protocol instead of moving the mouse.
 */
import { spawn } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9337;
const PROFILE = "C:\\Users\\91955\\AppData\\Local\\Temp\\opencode\\chrome-hover";

const [url, selector, out, stateArg, widthArg, heightArg, waitArg] = process.argv.slice(2);
const state = stateArg ?? "hover";
const width = Number(widthArg ?? 1440);
const height = Number(heightArg ?? 900);
const waitMs = Number(waitArg ?? 9000);

if (!url || !selector || !out) {
  console.error("Usage: node scripts/hover-shot.mjs <url> <selector> <out.png> [state] [w] [h] [waitMs]");
  process.exit(1);
}

await rm(PROFILE, { recursive: true, force: true });
await mkdir(path.dirname(path.resolve(out)), { recursive: true });

const chrome = spawn(
  CHROME,
  [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    "--hide-scrollbars",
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
  console.error("no debugging socket");
  process.exit(1);
}

const target = await (
  await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })
).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();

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
  }
});

await new Promise((r) => ws.addEventListener("open", r, { once: true }));
await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setFocusEmulationEnabled", { enabled: true });
await send("Emulation.setDeviceMetricsOverride", {
  width,
  height,
  deviceScaleFactor: 1,
  mobile: width < 600,
});
await send("Page.navigate", { url });
await sleep(waitMs);

/** Scroll the target into view, then report its viewport box. */
async function locate() {
  const { result } = await send("Runtime.evaluate", {
    expression: `(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return null;
      el.scrollIntoView({ block: "center", behavior: "instant" });
      const r = el.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height };
    })()`,
    returnByValue: true,
  });
  return result.value;
}

const box = await locate();
if (!box) {
  chrome.kill();
  console.error(`selector not found: ${selector}`);
  process.exit(1);
}
await sleep(500);

const x = Math.round(box.x);
const y = Math.round(box.y);

if (state === "focus") {
  await send("Runtime.evaluate", {
    expression: `document.querySelector(${JSON.stringify(selector)}).focus()`,
  });
} else {
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, buttons: 0 });
  await sleep(220);
  if (state === "active") {
    await send("Input.dispatchMouseEvent", {
      type: "mousePressed",
      x,
      y,
      button: "left",
      buttons: 1,
      clickCount: 1,
    });
  }
}

await sleep(600);

const shot = await send("Page.captureScreenshot", { format: "png" });
await writeFile(out, Buffer.from(shot.data, "base64"));

const style = await send("Runtime.evaluate", {
  expression: `(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    const cs = getComputedStyle(el);
    return {
      box: [Math.round(el.getBoundingClientRect().width), Math.round(el.getBoundingClientRect().height)],
      background: cs.backgroundColor,
      color: cs.color,
      border: cs.borderTopColor,
      transform: cs.transform,
      shadow: cs.boxShadow,
    };
  })()`,
  returnByValue: true,
});

console.log(`wrote ${out} (${state})`);
console.log(JSON.stringify(style.result.value, null, 2));

ws.close();
chrome.kill();
process.exit(0);
