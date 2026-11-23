/**
 * Creates the two Whop plans this site sells, then prints the exact `.env` lines.
 *
 * Usage (from the project root):
 *
 *   node scripts/create-whop-plans.mjs                 # reads .env
 *   WHOP_API_KEY=... node scripts/create-whop-plans.mjs
 *
 * Sandbox or production is taken from VITE_WHOP_ENVIRONMENT / WHOP_ENVIRONMENT,
 * so test first with "sandbox": no real money moves and you can pay with the
 * test card 4242 4242 4242 4242.
 *
 * Safe to re-run: it only creates plans that don't exist yet.
 */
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

const apiKey = env("WHOP_API_KEY");
const isSandbox =
  env("WHOP_ENVIRONMENT") === "sandbox" || env("VITE_WHOP_ENVIRONMENT") === "sandbox";

if (!apiKey) {
  console.error(
    [
      "No WHOP_API_KEY found.",
      "",
      "1. Open the Whop developer dashboard:",
      isSandbox
        ? "   https://sandbox.whop.com/dashboard/developer"
        : "   https://whop.com/dashboard/developer",
      "2. Account API Keys -> Create -> copy the key.",
      "3. Put it in .env as WHOP_API_KEY=... and run this again.",
    ].join("\n"),
  );
  process.exit(1);
}

const { WhopClient, WhopEnvironment } = await import("@whop/sdk");

const client = new WhopClient({
  token: apiKey,
  environment: isSandbox ? WhopEnvironment.Sandbox : WhopEnvironment.Production,
});

const PLANS = [
  {
    planEnv: "VITE_WHOP_PLAN_INSPECTION",
    linkEnv: "VITE_WHOP_CHECKOUT_INSPECTION",
    title: "Standard Roof Inspection",
    price: 149,
    description:
      "On-site roof, attic and flashing inspection with a photo report and repair recommendations within 24 hours. Credited toward any project you book.",
  },
  {
    planEnv: "VITE_WHOP_PLAN_DEPOSIT",
    linkEnv: "VITE_WHOP_CHECKOUT_DEPOSIT",
    title: "Project Deposit",
    price: 500,
    description: "Reserves your crew and start date. Credited in full to your final invoice.",
  },
  {
    planEnv: "VITE_WHOP_PLAN_FLAT_RATE",
    linkEnv: "VITE_WHOP_CHECKOUT_FLAT_RATE",
    title: "Storm Damage Flat Rate",
    price: 2500,
    description:
      "One flat price for a standard storm-damage repair: full tear-off of the damaged slope, decking inspection, underlayment, shingles, and haul-away. Insurance paperwork included.",
  },
];

const account = await client.accounts.me();
console.log(`Environment : ${isSandbox ? "sandbox (test money)" : "production (real money)"}`);
console.log(`Account     : ${account.id}  ${account.title ?? ""}`);

// Reuse the product if it already exists, so re-runs don't pile up duplicates.
const existingProducts = await client.products
  .list({ account_id: account.id })
  .then((page) => page.data ?? [])
  .catch(() => []);

let product = existingProducts.find((item) => item.title === "Vanguard Roofing");
if (!product) {
  product = await client.products.create({
    account_id: account.id,
    title: "Vanguard Roofing",
    headline: "Roofing inspections and project deposits",
  });
  console.log(`Product     : created ${product.id}`);
} else {
  console.log(`Product     : reusing ${product.id}`);
}

const existingPlans = await client.plans
  .list({ account_id: account.id })
  .then((page) => page.data ?? [])
  .catch(() => []);

const results = [];

for (const spec of PLANS) {
  const match = existingPlans.find(
    (plan) => plan.title === spec.title && Number(plan.initial_price) === spec.price,
  );

  const plan =
    match ??
    (await client.plans.create({
      account_id: account.id,
      product_id: product.id,
      title: spec.title,
      description: spec.description,
      billing_type: "one_time",
      initial_price: spec.price,
      currency: "usd",
      unlimited_stock: true,
      visibility: "visible",
    }));

  console.log(`${match ? "Reused " : "Created"}     : ${spec.title} — $${spec.price} → ${plan.id}`);
  results.push([spec.planEnv, spec.linkEnv, plan.id]);
}

console.log("\nPaste these into .env (then restart the dev server):\n");
const checkoutHost = isSandbox ? "https://sandbox.whop.com" : "https://whop.com";
console.log(`WHOP_ENVIRONMENT=${isSandbox ? "sandbox" : "production"}`);
console.log(`VITE_WHOP_ENVIRONMENT=${isSandbox ? "sandbox" : "production"}`);
console.log(`WHOP_ACCOUNT_ID=${account.id}`);
console.log(`VITE_WHOP_ACCOUNT_ID=${account.id}`);
console.log(`WHOP_PRODUCT_ID=${product.id}`);

for (const [planEnv, linkEnv, id] of results) {
  // Plan ids drive the in-page checkout; links are the fallback redirect.
  console.log(`# in-page checkout`);
  console.log(`${planEnv}=${id}`);
  console.log(`# hosted checkout fallback`);
  console.log(`${linkEnv}=${checkoutHost}/checkout/${id}`);
}
