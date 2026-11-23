/**
 * Bills the final balance on a job — the second half of the deposit → job →
 * invoice flow.
 *
 * The deposit is taken at checkout. If the buyer's card was saved with a setup
 * intent, that saved method (`payt_...`) can be charged here without them
 * lifting a finger; otherwise the invoice is sent for manual payment.
 *
 * Usage:
 *
 *   node scripts/bill-final-balance.mjs \
 *     --email homeowner@example.com \
 *     --amount 4200 \
 *     --description "Final balance — full tear-off and re-roof, 14 Elm St"
 *
 *   # Charge the card saved at deposit checkout:
 *   node scripts/bill-final-balance.mjs --email ... --amount 4200 \
 *     --payment-method payt_xxxxxxxxx --charge-now
 *
 *   # Email it and let them pay:
 *   node scripts/bill-final-balance.mjs --email ... --amount 4200 --send
 *
 * Flags:
 *   --email <addr>            Required. Resolves or creates the Whop member.
 *   --amount <usd>            Required. Remaining balance in dollars.
 *   --description <text>      Line item shown on the invoice and its PDF.
 *   --name <text>             Customer name for an email-only member.
 *   --payment-method <payt_>  Card saved at deposit checkout.
 *   --due <iso>               When payment is due (default: 14 days out).
 *   --charge-now              Charge the saved method as soon as it is issued.
 *   --send                    Email the invoice to the customer.
 *   --dry-run                 Print what would happen, create nothing.
 *
 * Sandbox or production comes from WHOP_ENVIRONMENT, exactly like the site.
 */

/** What a setup intent at deposit checkout buys you: a saved `payt_` to bill later. */
const SETUP_INTENT_NOTE = `
Card on file

The deposit checkout can save the buyer's payment method instead of (or as well
as) charging it, using a setup intent:

  import { WhopClient } from "@whop/sdk";
  const client = new WhopClient({ token: process.env.WHOP_API_KEY });

  const setup = await client.setupIntents.create({
    account_id: process.env.WHOP_ACCOUNT_ID,
    confirmation_token: "ctok_...",   // minted by the payment elements in setup mode
    currency: "usd",
    metadata: { plan: "deposit", job: "14-elm-st" },
  });

  // Poll the setup until it has no next step, then read the saved method:
  //   setup.payment_method?.id  ->  payt_...
  // Pass that id to --payment-method below.
`;

import { readFile } from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const ENV_FILE = path.join(ROOT, ".env");

async function loadDotEnv() {
  try {
    const raw = await readFile(ENV_FILE, "utf8");
    const out = {};
    for (const line of raw.split(/\r?\n/)) {
      const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
      if (!match) continue;
      let value = (match[2] ?? "").trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      out[match[1]] = value;
    }
    return out;
  } catch {
    return {};
  }
}

const dotEnv = await loadDotEnv();
const env = (name) => (process.env[name] ?? dotEnv[name] ?? "").trim();

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token?.startsWith("--")) continue;

    const key = token.slice(2);
    const next = argv[i + 1];

    if (!next || next.startsWith("--")) {
      args[key] = true;
    } else {
      args[key] = next;
      i += 1;
    }
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));

if (args["help"] || args["h"]) {
  console.log(SETUP_INTENT_NOTE);
  process.exit(0);
}

const email = typeof args["email"] === "string" ? args["email"].trim() : "";
const amountRaw = typeof args["amount"] === "string" ? Number(args["amount"]) : NaN;
const description =
  typeof args["description"] === "string" ? args["description"] : "Final balance — roofing project";
const customerName = typeof args["name"] === "string" ? args["name"] : undefined;
const paymentMethod =
  typeof args["payment-method"] === "string" ? args["payment-method"] : undefined;
const dueAt =
  typeof args["due"] === "string"
    ? args["due"]
    : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Pass the customer's email with --email you@example.com");
  process.exit(1);
}

if (!Number.isFinite(amountRaw) || amountRaw <= 0) {
  console.error("Pass the remaining balance in dollars with --amount 4200");
  process.exit(1);
}

const apiKey = env("WHOP_API_KEY");
if (!apiKey) {
  console.error(
    [
      "No WHOP_API_KEY found.",
      "",
      "Sandbox:     https://sandbox.whop.com/dashboard/developer",
      "Production:  https://whop.com/dashboard/developer",
      "",
      "Account API Keys -> Create -> copy into .env as WHOP_API_KEY.",
    ].join("\n"),
  );
  process.exit(1);
}

const accountId = env("WHOP_ACCOUNT_ID") || env("VITE_WHOP_ACCOUNT_ID");
if (!accountId) {
  console.error("Set WHOP_ACCOUNT_ID (biz_...) in .env — run create-whop-plans.mjs to print it.");
  process.exit(1);
}

const isSandbox =
  env("WHOP_ENVIRONMENT") === "sandbox" || env("VITE_WHOP_ENVIRONMENT") === "sandbox";

const draft = {
  account_id: accountId,
  email_address: email,
  ...(customerName ? { customer_name: customerName } : {}),
  ...(paymentMethod ? { payment_method_id: paymentMethod } : {}),
  due_at: dueAt,
  items: [
    {
      quantity: 1,
      variant: {
        title: "Final balance",
        description,
        billing_type: "one_time",
        currency: "usd",
        initial_price: amountRaw,
      },
    },
  ],
};

if (args["dry-run"]) {
  console.log(`Environment : ${isSandbox ? "sandbox (test money)" : "production (real money)"}`);
  console.log(`Account     : ${accountId}`);
  console.log(`Would create an invoice for ${email} — $${amountRaw.toFixed(2)}`);
  console.log(JSON.stringify(draft, null, 2));
  process.exit(0);
}

const { WhopClient, WhopEnvironment } = await import("@whop/sdk");

const client = new WhopClient({
  token: apiKey,
  environment: isSandbox ? WhopEnvironment.Sandbox : WhopEnvironment.Production,
});

console.log(`Environment : ${isSandbox ? "sandbox (test money)" : "production (real money)"}`);

let invoice;
try {
  invoice = await client.invoices.create(draft);
} catch (cause) {
  console.error("\nCould not create the invoice:");
  console.error(cause instanceof Error ? cause.message : String(cause));
  process.exit(1);
}

console.log(`Invoice     : ${invoice.id}  (${invoice.status})`);
console.log(`Total       : $${amountRaw.toFixed(2)}  due ${dueAt}`);
console.log(`Customer    : ${email}`);

try {
  if (paymentMethod && args["charge-now"]) {
    // Issuing a draft that carries a saved method charges it.
    const issued = await client.invoices.issue({ id: invoice.id });
    console.log(`Charged     : ${paymentMethod} — invoice now ${issued.status}`);
  } else if (args["send"]) {
    const sent = await client.invoices.send({ id: invoice.id });
    console.log(`Sent        : invoice ${sent.id} emailed to ${email} — now ${sent.status}`);
  } else {
    console.log("\nLeft as a draft. Re-run with --charge-now (saved card) or --send (email).");
  }
} catch (cause) {
  console.error("\nThe invoice exists but the next step failed:");
  console.error(cause instanceof Error ? cause.message : String(cause));
  console.error(`Retry from the dashboard: ${invoice.id}`);
  process.exit(1);
}

console.log(
  `\nDashboard   : ${isSandbox ? "https://sandbox.whop.com" : "https://whop.com"}/dashboard/payments/invoices`,
);
