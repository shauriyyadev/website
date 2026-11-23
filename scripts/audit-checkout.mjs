/**
 * Measures the checkout layout in a real browser at several widths.
 *
 * The assistant cannot look at screenshots, so this reports the numbers that
 * reveal a broken layout instead: horizontal overflow, a zero-height element
 * frame (Whop's fields failing to render), wallet buttons that collapsed, and
 * the vertical order of the form.
 *
 * Usage: node scripts/audit-checkout.mjs [url] [waitMs]
 */
import { spawn } from "node:child_process";
import { rm } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";

const CHROME =
  process.env["CHROME_PATH"] ?? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9341;
const PROFILE = "C:\\Users\\91955\\AppData\\Local\\Temp\\opencode\\chrome-audit-checkout";

const url = process.argv[2] ?? "https://vanguard-roofing.whop.site/pay/deposit";
const waitMs = Number(process.argv[3] ?? 22000);
const widths = [390, 768, 1440];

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

const expression = `(() => {
  const box = (el) => {
    const r = el.getBoundingClientRect();
    return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
  };
  const iframes = [...document.querySelectorAll('iframe')]
    .map((el) => ({ title: (el.getAttribute('title') || el.getAttribute('name') || el.src.slice(0, 46)).slice(0, 46), box: box(el) }))
    .filter((f) => f.box[2] > 0 || f.box[3] > 0);
  const buttons = [...document.querySelectorAll('form button')].map((el) => ({
    text: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 28),
    box: box(el),
    disabled: el.disabled,
  }));
  const headings = [...document.querySelectorAll('form h1, form h2, form h3')].map((el) => ({
    text: el.textContent.trim().slice(0, 30),
    y: Math.round(el.getBoundingClientRect().y),
  }));
  return {
    viewport: innerWidth,
    overflowX: document.documentElement.scrollWidth > innerWidth + 1,
    scrollWidth: document.documentElement.scrollWidth,
    formWidth: document.querySelector('form') ? box(document.querySelector('form'))[2] : null,
    iframes,
    buttons,
    headings: headings.sort((a, b) => a.y - b.y),
    cardHeight: (() => {
      const card = document.querySelector('form')?.closest('.rounded-xl');
      return card ? box(card)[3] : null;
    })(),
  };
})()`;

for (const width of widths) {
  await send("Emulation.setDeviceMetricsOverride", {
    width,
    height: 900,
    deviceScaleFactor: 1,
    mobile: width < 600,
  });
  await sleep(2500);
  const { result } = await send("Runtime.evaluate", { expression, returnByValue: true });
  const value = result.value;
  console.log(`\n=== width ${width}`);
  console.log(
    `overflowX=${value.overflowX} scrollWidth=${value.scrollWidth} form=${value.formWidth} cardH=${value.cardHeight}`,
  );
  console.log("headings: " + value.headings.map((h) => `${h.text}@${h.y}`).join(" | "));
  console.log("buttons:");
  for (const b of value.buttons) {
    console.log(`  ${b.disabled ? "disabled " : "enabled  "}${b.text.padEnd(28)} ${b.box.join("x")}`);
  }
  console.log("frames:");
  for (const f of value.iframes) {
    const [x, y, w, h] = f.box;
    console.log(`  ${h < 20 ? "TINY " : "     "}${String(w).padStart(4)}x${String(h).padEnd(4)} @${x},${y}  ${f.title}`);
  }

  // What Whop's own frames do internally. A frame shorter than its content
  // means the buyer has to scroll a tiny box to reach a payment method, which
  // the outer measurements cannot show.
  const { targetInfos } = await send("Target.getTargets");
  for (const target of targetInfos.filter((t) => t.type === "iframe")) {
    if (!/payments\/(payment|address)/.test(target.url)) continue;
    let sessionId;
    try {
      ({ sessionId } = await send("Target.attachToTarget", {
        targetId: target.targetId,
        flatten: true,
      }));
      const inner = await send(
        "Runtime.evaluate",
        {
          expression: `JSON.stringify({
            inner: innerHeight,
            doc: document.documentElement.scrollHeight,
            labels: [...document.querySelectorAll('button, [role="radio"]')]
              .map((el) => (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 22))
              .filter(Boolean),
          })`,
          returnByValue: true,
        },
        sessionId,
      );
      const m = JSON.parse(inner.result.value);
      const kind = target.url.includes("/payment") ? "payment" : "address";
      console.log(
        `  inner ${kind}: inner=${m.inner} doc=${m.doc} labels=${JSON.stringify(m.labels.slice(0, 8))}`,
      );
    } catch (error) {
      console.log(`  inner unreadable: ${error.message}`);
    } finally {
      if (sessionId) await send("Target.detachFromTarget", { sessionId }).catch(() => {});
    }
  }
}

ws.close();
chrome.kill();
process.exit(0);
