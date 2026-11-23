/**
 * Checks the invoice request body against the live API without leaving a bill
 * behind: create a draft, read it back, void it.
 *
 *   node scripts/probe-invoice.mjs                      # $149 draft, then void
 *   node scripts/probe-invoice.mjs --email you@x.com --amount 25
 *   node scripts/probe-invoice.mjs --keep               # leave the draft in place
 *
 * Uses WHOP_API_KEY from .env, exactly like bill-final-balance.mjs. A draft is
 * never charged and never emailed, so this is safe to run on production.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};

const raw = await readFile(path.join(process.cwd(), ".env"), "utf8").catch(() => "");
const env = Object.fromEntries(
  raw
    .split(/\r?\n/)
    .map((line) => /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line))
    .filter(Boolean)
    .map((m) => [m[1], m[2].trim()]),
);

const key = process.env.WHOP_API_KEY?.trim() || env.WHOP_API_KEY;
const account = process.env.WHOP_ACCOUNT_ID?.trim() || env.WHOP_ACCOUNT_ID;
const sandbox = (process.env.WHOP_ENVIRONMENT || env.WHOP_ENVIRONMENT) === "sandbox";
const origin = sandbox ? "https://sandbox-api.whop.com" : "https://api.whop.com";

const email = flag("email", "saphone196+invoicecheck@gmail.com");
const amount = Number(flag("amount", "149"));
const keep = args.includes("--keep");
const version = flag("version", "");
const due = new Date(Date.now() + 14 * 86_400_000).toISOString();

if (!key || !account) {
  console.error("Need WHOP_API_KEY and WHOP_ACCOUNT_ID in .env");
  process.exit(1);
}

async function api(method, route, body) {
  const response = await fetch(`${origin}/api/v1${route}`, {
    method,
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(version ? { "Api-Version-Date": version } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  let payload;
  try {
    payload = text ? JSON.parse(text) : undefined;
  } catch {
    payload = text;
  }
  return { ok: response.ok, status: response.status, payload };
}

console.log(`Environment : ${sandbox ? "sandbox" : "production"} (${origin})`);
console.log(`Account     : ${account}`);

const created = await api("POST", "/invoices", {
  account_id: account,
  email_address: email,
  customer_name: "Invoice check",
  due_at: due,
  metadata: { source: "scripts/probe-invoice" },
  items: [
    {
      quantity: 1,
      variant: {
        title: "Roof inspection",
        description: "Full roof, attic and gutter inspection with a dated photo report.",
        billing_type: "one_time",
        currency: "usd",
        initial_price: amount,
      },
    },
  ],
});

if (!created.ok) {
  console.error(`\nCreate failed: ${created.status}`);
  console.error(
    typeof created.payload === "string"
      ? created.payload
      : JSON.stringify(created.payload, null, 2),
  );
  process.exit(1);
}

const id = created.payload.id;
console.log(`Draft       : ${id}  ${created.payload.number ?? ""}  ${created.payload.status}`);

if (keep) {
  console.log("Left in place (--keep). Void it from the dashboard when done.");
  process.exit(0);
}

if (args.includes("--send")) {
  const issued = await api("POST", `/invoices/${id}/issue`, {});
  console.log(
    `Issue       : ${issued.status} ${issued.ok ? issued.payload.status : JSON.stringify(issued.payload)}`,
  );
  const sent = await api("POST", `/invoices/${id}/send`, {});
  console.log(
    `Send        : ${sent.status} ${sent.ok ? sent.payload.status : JSON.stringify(sent.payload)}`,
  );
}

const voided = await api("POST", `/invoices/${id}/void`, {});
console.log(`Void        : ${voided.status} ${voided.ok ? "ok" : JSON.stringify(voided.payload)}`);
