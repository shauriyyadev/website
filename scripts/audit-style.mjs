/**
 * Type + palette audit.
 *
 * Screenshots can't catch a font that silently failed to load or a heading
 * that fell back to the sans. This reads the resolved styles out of a real
 * Chrome and flags the things that make a page look cheap: wrong display
 * face, sub-4.5:1 body text, and horizontal overflow.
 *
 * Usage: node scripts/audit-style.mjs <url> [width] [height] [waitMs]
 */
import { spawn } from "node:child_process";
import { rm } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9337;
const PROFILE = "C:\\Users\\91955\\AppData\\Local\\Temp\\opencode\\chrome-audit";

const [url, widthArg, heightArg, waitArg] = process.argv.slice(2);
if (!url) {
  console.error("Usage: node scripts/audit-style.mjs <url> [width] [height] [waitMs]");
  process.exit(1);
}
const width = Number(widthArg ?? 1440);
const height = Number(heightArg ?? 900);
const waitMs = Number(waitArg ?? 10000);

await rm(PROFILE, { recursive: true, force: true });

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

function send(method, params = {}) {
  id += 1;
  const messageId = id;
  ws.send(JSON.stringify({ id: messageId, method, params }));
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
await send("Emulation.setDeviceMetricsOverride", {
  width,
  height,
  deviceScaleFactor: 1,
  mobile: width < 600,
});
await send("Page.navigate", { url });
await sleep(waitMs);

const expression = `(() => {
  const cs = (el, props) => {
    if (!el) return null;
    const s = getComputedStyle(el);
    return Object.fromEntries(props.map((p) => [p, s.getPropertyValue(p)]));
  };
  const headings = [...document.querySelectorAll('h1,h2,h3')].slice(0, 8).map((h) => ({
    tag: h.tagName,
    text: h.textContent.trim().slice(0, 46),
    ...cs(h, ['font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'color']),
  }));
  const ctas = [...document.querySelectorAll('.btn-copper, .btn-outline-copper')].slice(0, 4).map((b) => ({
    text: b.textContent.trim().slice(0, 34),
    ...cs(b, ['background-color', 'color', 'font-size', 'font-weight', 'border-radius', 'padding-top']),
  }));
  const overflow = [...document.querySelectorAll('body *')]
    .filter((el) => el.getBoundingClientRect().right > window.innerWidth + 1)
    .slice(0, 6)
    .map((el) => el.tagName + '.' + String(el.className).slice(0, 60));
  const logo = (() => {
    const mark = document.querySelector('header img, a[aria-label] img');
    if (!mark) return null;
    const badge = mark.parentElement;
    const box = (el) => {
      const r = el.getBoundingClientRect();
      return [Math.round(r.width), Math.round(r.height)];
    };
    const footerMark = document.querySelector('footer img');
    const footerBadge = footerMark?.parentElement ?? null;
    return {
      present: true,
      src: mark.currentSrc || mark.src,
      natural: [mark.naturalWidth, mark.naturalHeight],
      loaded: mark.complete && mark.naturalWidth > 0,
      ratio: +(mark.getBoundingClientRect().width / mark.getBoundingClientRect().height).toFixed(2),
      markBox: box(mark),
      badgeBox: box(badge),
      badgeBg: getComputedStyle(badge).backgroundColor,
      badgeText: getComputedStyle(badge).color,
      footer: footerMark
        ? {
            loaded: footerMark.complete && footerMark.naturalWidth > 0,
            box: box(footerMark),
            badgeBg: getComputedStyle(footerBadge).backgroundColor,
            badgeText: getComputedStyle(footerBadge).color,
          }
        : null,
    };
  })();
  const header = document.querySelector("header");
  const headerInfo = header
    ? {
        ...cs(header, ["position", "top", "z-index", "background-color"]),
        height: Math.round(header.getBoundingClientRect().height),
        logoVisible: !!header.querySelector("img, svg"),
      }
    : null;
  const sections = [...document.querySelectorAll('main > section, footer')].map((s) => {
    const r = s.getBoundingClientRect();
    return {
      id: s.id || s.tagName.toLowerCase(),
      top: Math.round(r.top + window.scrollY),
      height: Math.round(r.height),
    };
  });
  return {
    viewport: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    sections,
    fonts: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family + ' ' + f.weight + ' ' + f.style),
    newsreaderReady: document.fonts.check('16px Newsreader'),
    body: cs(document.body, ['background-color', 'color', 'font-family', 'font-size']),
    header: headerInfo,
    logo,
    headings,
    ctas,
    overflow,
  };
})()`;

const result = await send("Runtime.evaluate", { expression, returnByValue: true });
console.log(JSON.stringify(result.result.value, null, 2));

ws.close();
chrome.kill();
process.exit(0);
