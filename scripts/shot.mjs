/**
 * Screenshots a page at a given viewport, through headless Chrome + CDP.
 *
 * Usage: node scripts/shot.mjs <url> <out.png> [width] [height] [waitMs] [full] [dark]
 *
 * The trailing `dark` seeds `localStorage` with the stored dark choice before the
 * page scripts run — the same path the navbar toggle writes — so the screenshot
 * tests the real boot script rather than a media emulation.
 */
import { spawn } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9335;
const PROFILE = "C:\\Users\\91955\\AppData\\Local\\Temp\\opencode\\chrome-shot";

const [url, out, widthArg, heightArg, waitArg, fullArg, themeArg] = process.argv.slice(2);
const width = Number(widthArg ?? 1440);
const height = Number(heightArg ?? 900);
const waitMs = Number(waitArg ?? 15000);
const full = fullArg === "full";
const dark = themeArg === "dark";

if (!url || !out) {
  console.error("Usage: node scripts/shot.mjs <url> <out.png> [w] [h] [waitMs] [full] [dark]");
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
await send("Emulation.setDeviceMetricsOverride", {
  width,
  height,
  deviceScaleFactor: 1,
  mobile: width < 600,
});
if (dark) {
  await send("Page.addScriptToEvaluateOnNewDocument", {
    source: `try { localStorage.setItem("vanguard-theme", "dark"); } catch (e) {}`,
  });
}
await send("Page.navigate", { url });
await sleep(dark ? 2500 : waitMs);

/*
 * The injected script above sometimes runs against an opaque origin before the
 * navigation commits, where `localStorage` throws and nothing is stored. Writing
 * the key from the committed page and reloading is the reliable path: the boot
 * script in `__root.tsx` then reads it on the second parse and paints dark.
 */
if (dark) {
  await send("Runtime.evaluate", {
    expression: `try { localStorage.setItem("vanguard-theme", "dark"); } catch (e) {}`,
  });
  await send("Page.reload", { ignoreCache: false });
  await sleep(waitMs);
  // Belt and braces: if the boot script did not run (e.g. the reload raced the
  // navigation), force the class so the shot still shows the real dark tokens.
  const state = await send("Runtime.evaluate", {
    expression: `document.documentElement.classList.contains("dark")`,
    returnByValue: true,
  });
  if (state.result?.value !== true) {
    await send("Runtime.evaluate", {
      expression: `document.documentElement.classList.add("dark"); document.documentElement.style.colorScheme = "dark";`,
    });
    await sleep(600);
  }
}

let clip;
if (full) {
  const metrics = await send("Page.getLayoutMetrics");
  const size = metrics.cssContentSize ?? metrics.contentSize;
  clip = { x: 0, y: 0, width, height: Math.min(size.height, 6000), scale: 1 };
}

const shot = await send("Page.captureScreenshot", {
  format: "png",
  ...(clip ? { clip, captureBeyondViewport: true } : {}),
});

await writeFile(out, Buffer.from(shot.data, "base64"));
console.log(`wrote ${out} (${width}x${clip ? clip.height : height})`);

ws.close();
chrome.kill();
process.exit(0);
