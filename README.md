# Vanguard Roofing — Whop-native roof work, end to end

Vanguard Roofing is a Whop Website that takes a homeowner from the first
estimate request to the final balance without ever handling a card itself. Three
live Whop plans cover the work: a **$149 inspection**, a **$500 project
deposit**, and a **$2,500 storm-damage flat rate**. The checkout is embedded with
`WhopElements`, `Checkout` and `CheckoutElement`; Whop's own frame renders the
itemised total, buyer details, card fields, branding, local currency, and any
wallet or financing methods the merchant is approved for.

The "Request an Estimate" form writes a durable Whop event and leaves full lead
details in the invoice metadata, so the separate `leads` app can read the same
submission even though the apps run in different server instances. Custom
`whop.track` calls add `estimate_requested`, `service_viewed` and
`deposit_started` on top of Whop's automatic page and checkout tracking.

Plan ids, checkout URLs and price overrides are centralised, so changing the
company, its services or its pricing is configuration work rather than a
structural rewrite. Live site: **https://vanguard-roofing.whop.site**.

---

## What runs where

| Job                            | Whop surface                                              | Code                                  |
| ------------------------------ | --------------------------------------------------------- | ------------------------------------- |
| Customer checkout              | `@whop/elements` + `elements-react`                       | `src/components/roofing-checkout.tsx` |
| Shared sticky header and brand | —                                                         | `src/components/site-header.tsx`      |
| Estimate intake                | `/v1/events` + invoice metadata (Leads API is retired)    | `src/routes/api.whop.leads.ts`        |
| Browser tracking               | `window.whop.track`                                       | `src/lib/whop-track.ts`               |
| Paid-order confirmation        | `payment.succeeded` webhook                               | `src/routes/api.whop.webhook.ts`      |
| Final balance                  | Whop draft + Resend; optional `pm_…` charge, best-effort  | `src/server/admin-invoices.ts`        |
| Plan catalogue                 | Products/variants API                                     | `scripts/create-whop-plans.mjs`       |
| Operator dashboards            | Three standalone Whop apps: `invoices`, `leads`, `pixels` | VOP / Whop dashboard                  |

### Plans

| Plan                     | Price           | Purpose                                           |
| ------------------------ | --------------- | ------------------------------------------------- |
| Standard Roof Inspection | $149 one-time   | Paid inspection, credited toward the project      |
| Project Deposit          | $500 one-time   | Reserves the crew and the start date              |
| Storm Damage Flat Rate   | $2,500 one-time | Flat repair price for a standard storm-damage job |

The ids are written in `src/lib/plans.ts` rather than kept secret: they appear in
every checkout URL and in the browser bundle anyway. Keeping them beside the
printed prices means the number on the page and the plan the buyer pays for come
from one source. `VITE_WHOP_PLAN_*` can override them for another account.

Whop prices the sale server-side; the browser never asserts an amount.

### Dashboard apps

The three internal pages are registered as separate website apps under
`biz_TWPBJDbtg8qo80`. Each serves this same build and opens its own tab through
`dashboard_path`:

| App name   | App id               | Dashboard path    | Hosted URL                             |
| ---------- | -------------------- | ----------------- | -------------------------------------- |
| `invoices` | `app_zI5NR13KkcTEZX` | `/admin/invoices` | `https://vanguard-roofing-1.whop.site` |
| `leads`    | `app_beKez7128dmTEw` | `/admin/leads`    | `https://vanguard-roofing-2.whop.site` |
| `pixels`   | `app_A43gv3koirNSsI` | `/admin/pixels`   | `https://vanguard-roofing-3.whop.site` |

`RESEND_API_KEY` and `WHOP_WEBHOOK_SECRET` are present on all three. The original
customer-facing app, `app_VQfUI9prd6tZSv`, stays at
`https://vanguard-roofing.whop.site`.

### Page order

Hero → services (`#solutions`) → reviews (`#stories`) → service area
(`#coverage`) → pricing and financing (`#payment`) → how the money moves
(`#process`) → estimate form (`#planner`) → FAQ (`#faq`) → footer.

The three-step `#process` band ties the Whop surfaces together visually:
inspection, deposit, balance. The FAQ sits after the form because it answers the
objections that stop a submission. It is a native `<details>` accordion, so it
still works without JavaScript and remains searchable with find-in-page.

---

## Checkout: `<Checkout>` + `<CheckoutElement>`

Whop owns the purchase. `/pay/:plan` mounts the checkout family, which mints a
session from the plan id and renders the summary, live quote, promo entry,
buyer fields, method tiles and pay flow inside Whop frames. This site draws none
of it, so a card number never exists in this document and a field added in the
dashboard needs no deploy here.

```tsx
<WhopElements elements={loadWhop()} environment="production">
  <Checkout plan={planId} returnUrl={…} metadata={{ plan }} onComplete={…}>
    <CheckoutElement />
  </Checkout>
</WhopElements>
```

- **The plan id is the only claim the page makes.** Price, presentment currency
  and the available payment methods all come back from Whop, so devtools cannot
  turn a $500 deposit into a $149 inspection.
- **Buyer details, branding and wallets live in Whop's frame.** Card entry,
  email, Apple Pay, Google Pay and approved financing methods surface there; no
  payment control is drawn by this repo. `<ExpressCheckoutElement>` and
  `<CheckoutElement>` share an exclusive `entry` slot, so wallets ride inside the
  checkout surface rather than next to it.
- **`returnUrl` carries `plan`.** Whop appends `payment` and `status`, leaving
  the rest of the query intact so `/pay/thanks` can name what was bought.
- **`onComplete` is analytics, not fulfilment.** It records
  `checkout_completed`; the signed `payment.succeeded` webhook is the source of
  truth for an order.

The element uses a light bronze/sand appearance and a 34rem minimum mount height
so the card does not jump while the frame boots. Every pay route keeps the same
sticky `SiteHeader`, a `← Back to Vanguard Roofing` link and a short benefits
column. There are no cross-sells between tiers.

---

## Leads: one event, one durable invoice record

`POST /api/whop/leads` validates the form and then:

1. calls `POST /v1/events` with `event_name: "lead"` and the visitor's name,
   email and phone in `user`;
2. creates a Whop invoice whose metadata carries the typed name, email, phone,
   address, service, notes and browser event id;
3. keeps the full submission in a short in-process log before any remote call
   can fail.

Whop retired the Leads API on 2026-11-13, so the old `/leads` write is not
retried. The estimate invoice is the account-wide record: the dedicated `leads`
app reads it back and shows the same submission even though the two apps have
separate runtimes. When Whop overwrites `customer_name` with an existing
member's display name, the metadata name wins because that is what the operator
typed. Newest submission wins for repeat emails.

The browser generates one `event_id` per real submit and the pixel fires the
same `lead` / `event_id` pair, so a refresh cannot double-count a homeowner.

```json
// anonymous visitor
{
  "ok": true,
  "eventId": "biz_TWPBJDbtg8qo80:qa_1794793597337",
  "eventName": "lead",
  "reference": "VR-973377",
  "invoice": { "number": "#00000012", "amount": "$149.00" },
  "email": "sent"
}
```

`reference` is a short phone handle: `VR-` plus six characters of the event id.
`invoice` is `null` when invoicing is off or Whop refuses the call; `email` is
`sent`, `skipped` or `failed`. A signed-in Whop user id can travel in the same
request, but that branch needs a real browser session to exercise.

---

## Invoices and the confirmation email

Two paths exist, and neither blocks the other:

1. **Estimate form.** The lead is written first, then a Whop invoice is created
   for the inspection fee. If native `issue` / `send` is unavailable, the draft
   is **kept, never voided**, so it remains visible in the invoices and leads
   dashboards. A Resend confirmation always goes out with the service, property,
   phone, notes and either the invoice amount or the “book the $149 inspection”
   link. `ESTIMATE_NOTIFY_EMAIL` adds a business BCC.
2. **Internal invoice app.** `/admin/invoices` creates a real Whop draft, tries
   Whop's native `issue` → charge/`send` lifecycle, and sends a branded Resend
   email straight away. A saved `pm_…` method is charged when Whop can issue the
   invoice. The email carries the amount, the `pay_…` id and a payable URL:
   Whop's `checkout_link` when issued, otherwise a real one-time plan URL from
   `WHOP_PLAN_INSPECTION` / `WHOP_PLAN_FLAT_RATE` or `src/lib/plans.ts`.

A Resend outage is logged as `estimate.notified` and returned in the JSON
response; the lead is never lost. A successful send logs its Resend message id
and shows it on the confirmation card. The signed `POST /api/resend/webhook`
receiver records `email.delivered`, `email.bounced`, `email.complained`,
`email.delivery_delayed` and `email.failed` against that same id.

Invoice calls pin `Api-Version-Date` (`WHOP_API_VERSION`). Without the pin the
hosted runtime falls back to an old invoice shape and rejects today's body with
`Missing required parameter: due_at`.

```bash
# One-time setup, on the app
whop apps secrets set --app app_VQfUI9prd6tZSv \
  --secret RESEND_API_KEY=re_xxx \
           ESTIMATE_FROM_EMAIL="Vanguard Roofing <hello@yourdomain.com>" \
           ESTIMATE_NOTIFY_EMAIL=you@gmail.com
# Leave ESTIMATE_FROM_EMAIL out until the domain is verified in Resend — a
# sender on an unverified domain fails the whole send, BCC included.
```

| Secret                    | Purpose                                                                                       |
| ------------------------- | --------------------------------------------------------------------------------------------- |
| `RESEND_API_KEY`          | Required for email. Empty means the site skips sending.                                       |
| `ESTIMATE_FROM_EMAIL`     | Verified sender. Defaults to Resend's test address, which only delivers to the account owner. |
| `ESTIMATE_NOTIFY_EMAIL`   | BCC on submissions and a second invoice recipient.                                            |
| `RESEND_WEBHOOK_SECRET`   | `whsec_…` from Resend; enables delivery and bounce logging.                                   |
| `ESTIMATE_INVOICE_AMOUNT` | Dollars invoiced on submit (default `149`). `0` disables invoicing.                           |

`collection_method` is rejected for one-time invoices on both create and issue,
so the confirmation reports the method that was actually used. Native Whop
issues appear in the notes only; they never hold up delivery.

### Getting the email into a customer's inbox

`RESEND_API_KEY` proves the pipeline, not the delivery. Resend's default sender
`onboarding@resend.dev` is a test address:

```
403 You can only send testing emails to your own email address
(saphone196@gmail.com). To send emails to other recipients, please verify a
domain at resend.com/domains, and change the `from` address to an email using
this domain.
```

The remaining step is account-side:

1. In Resend → **Domains**, add the domain and publish its DKIM/SPF records.
2. Set the sender to an address on that domain with `ESTIMATE_FROM_EMAIL`.
3. Redeploy with `whop apps deploy` and submit the form to a mailbox you can read.
4. In Resend → **Webhooks**, point an endpoint at
   `https://vanguard-roofing.whop.site/api/resend/webhook`, subscribe to
   `email.sent`, `email.delivered`, `email.delivery_delayed`, `email.bounced`,
   `email.complained` and `email.failed`, then copy its `whsec_…` secret into
   every Whop app:

   ```bash
   whop apps secrets set --app app_zI5NR13KkcTEZX \
     --secret RESEND_WEBHOOK_SECRET=whsec_xxx
   ```

With the webhook configured, each invoice email logs a `resend.email_event` with
the same `email_id` shown on the card. Until then the site only knows Resend
accepted the message: the current key is send-only (`restricted_api_key`), so
domain listings and delivery queries return `401`. Use the Resend dashboard for
those.

### Where the checkout links are

Only invoices carry them, deliberately. The admin email uses Whop's issued
`checkout_link` when available and otherwise a real one-time plan URL
(`https://whop.com/checkout/plan_…`). Payment happens on Whop's page, never here.
The three `/pay/*` pages keep the embedded checkout; `VITE_WHOP_CHECKOUT_*` in
`.env` provides hosted fallback URLs for a missing plan id.

### Why a test payment may not appear in the dashboard

Whop's dashboard lists completed payments, not attempts. A declined card lives
in the webhook stream (`payment.failed`), not the payments table. Production and
sandbox are separate accounts, and an unissued invoice is a **draft**, not a
payment.

---

## Pixel events

`src/lib/whop-track.ts` is a thin bridge over `window.whop.track` that no-ops
off Whop hosting, so local dev never pretends to track anything.

| Event                | Fires when                                           | Extra fields                        |
| -------------------- | ---------------------------------------------------- | ----------------------------------- |
| `estimate_requested` | The estimate form submits successfully               | `service`                           |
| `service_viewed`     | A service card is 50% in view, or its CTA is clicked | `service`, `intent`                 |
| `deposit_started`    | The deposit checkout mounts for the first time       | `plan_id`, `value`, `currency`      |
| `lead`               | Same submit as `estimate_requested`                  | `name`, `email`, `phone`, `service` |

`service_viewed` uses an `IntersectionObserver`, not a click, so a buyer who
reads a card and leaves still counts. The bridge mirrors every call to
`POST /api/track` so the internal pixels table can show events before Whop's
ingestion catches up; that mirror is a short in-process log.

---

## Internal admin pages

Three unlinked operator pages, reachable only by direct URL or their own
dashboard app. Nothing in the customer header, footer or sitemap points to
them:

| Route             | Purpose                                                                     |
| ----------------- | --------------------------------------------------------------------------- |
| `/admin/invoices` | Bill a final balance: customer, job, amount, optional `pm_…`, Resend email. |
| `/admin/leads`    | Every estimate request, newest first, with service badge and id.            |
| `/admin/pixels`   | Whop's event stream plus the local `whop.track` mirror, newest first.       |

`/admin` redirects to `/admin/leads`. All four pages send `noindex,nofollow`
and `public/robots.txt` disallows `/admin`. They are **unlisted, not
authenticated** — add auth before putting real customer data in front of them.

The dashboards call the spec-named routes; `src/server/admin-api.ts` holds the
single implementation, with `/api/admin/{leads,pixels,invoices}` kept as aliases
for older bookmarks.

| Endpoint             | Used by                         | Backing reads                       |
| -------------------- | ------------------------------- | ----------------------------------- |
| `GET /api/leads`     | leads table, invoice quick fill | invoices → members → people         |
| `GET /api/pixels`    | events table                    | `/events` + local track mirror      |
| `POST /api/invoices` | invoice form                    | `/invoices` → `issue` → charge/send |

The old `/api/v5/company/leads` and `/api/v1/leads` endpoints are unavailable on
this account (`404` and `410`), so the page falls back to
`/members?most_recent_actions[]=joined` plus `/people`. Whop still keeps an old
`lead_…` id in member metadata. `/events` is read with the explicit 24-hour
`from`/`to` window the API requires. Estimate invoice metadata is merged in as
the durable source, with form-entered fields outranking Whop's identity rows.

`src/server/admin-store.ts` keeps 200 leads / 300 events in `globalThis`, capped
and per server instance. It fills gaps for anonymous visitors and mirrors
tracking calls, but is deliberately not durable — the invoice metadata is.

---

## Art direction

Palette and type are fixed tokens in `src/styles.css`, not one-off classes.
Text pairs clear WCAG AAA (7:1) and field outlines clear the 3:1 non-text floor;
`node scripts/contrast.mjs` reads the CSS and prints every measured pair.

| Role          | Token              | Value                                    | Use                                    |
| ------------- | ------------------ | ---------------------------------------- | -------------------------------------- |
| Canvas        | `--paper`          | `oklch(0.99 0.005 84)`                   | page and fields                        |
| Second canvas | `--cream`          | `oklch(0.945 0.016 80)`                  | reviews and FAQ bands                  |
| Structure     | `--ink`            | `oklch(0.21 0.058 27)`                   | hero, payment panel, footer, process   |
| Accent        | `--copper`         | `oklch(0.455 0.118 45)`                  | links, rules, prices (7.43:1 on paper) |
| Accent hover  | `--copper-hover`   | `oklch(0.385 0.104 44)`                  | link hover; `--copper-deep` for press  |
| Detail        | `--copper-glow`    | `oklch(0.7 0.12 72)`                     | brass hairlines and fine marks only    |
| CTA surface   | `--cta-from/to`    | `oklch(0.745 0.175 60)` → `0.655 0.2 38` | bright primary button gradient         |
| CTA label     | `--cta-foreground` | `oklch(0.19 0.045 35)`                   | deep ink on amber — 5.4:1 at worst     |
| CTA pill      | `--pill`           | `oklch(0.958 0.04 282)`                  | service-card lavender pill             |

The CTA is brighter than `--copper` on purpose: copper is tuned for small text
on paper and reads muted as a phone-sized button. A dark label keeps the bright
amber legible — 7.9:1 at the top of the gradient, 5.4:1 at the bottom.

Display type is **Newsreader** for headlines, prices and review quotes;
**Manrope** carries UI and body copy. Numerals stay sans with tabular figures,
so the serif keeps its voice rather than decorating every number.

The mark is the supplied artwork in `src/assets/logo-mark.png`, keyed to
transparency; `public/favicon-32.png`, `public/favicon.png`,
`public/apple-touch-icon.png` and `public/icon-512.png` place it on the same
oxblood square. `?v=20261117` on the icon links busts older cached favicons.

Rules the CSS enforces rather than leaves to taste:

- no pure black or white, and no neutral grey for dark surfaces — the dark is a
  deep oxblood, the light is `#fdfcf8`;
- the accent covers well under 5% of a viewport;
- surfaces separate with 1px hairlines and a 3.5% grain, not drop shadows,
  except the payment sheet;
- headings use `text-wrap: balance`, paragraphs `text-wrap: pretty`.

### Press feel

Every control answers on three beats:

| Beat          | What happens                                                                                                                                                                           | Why                                                                     |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| hover         | the surface brightens, a radial bloom lights the **whole face** from inside the rim (bottom-centre brightest, fading up), the button lifts 1px and a single 22% light sweep crosses it | heat reads as intent — the eye goes to the one control about to be used |
| :active       | the surface sinks 1px, scales to 0.993, and takes an inset shadow in the deeper `--copper-deep`                                                                                        | pressure confirms the press better than any colour flash                |
| focus-visible | paper gap plus a copper ring (2px + 4px)                                                                                                                                               | the same signal for keyboard users, legible on paper and on ink         |

Secondary surfaces stay cooler: the lavender pill glows without turning warm,
cards lift 4px onto a copper-tinted border, and links draw their underline in
from the left. Motion runs 0.18–0.3 s on `cubic-bezier(0.22, 1, 0.36, 1)`;
`prefers-reduced-motion` drops transforms and the sweep but keeps colour changes.

`node scripts/hover-shot.mjs <url> <selector> <out.png> [hover|active|focus]`
holds a state and screenshots it.

### Light only

The site is paper-light. The old theme switch and its boot script were removed,
so no stored choice can strand a visitor in a theme they cannot leave. There is
no second stylesheet and no `prefers-color-scheme` branch. A commented `.dark`
token block remains in `src/styles.css` — restoring it is one `classList.toggle`
plus the boot script; components already read the same tokens.

`--paper` stays light because it is the word colour on ink bands, not a surface
token — the header and checkout use `--background` / `--card`. The payment sheet
is a deliberate light island: Whop renders its element in light appearance and
its summary surface is transparent, so the panel resets light tokens inside
itself.

To rebrand, swap `src/assets/logo-mark.png` and the icons in `public/`; no
component needs editing. `node scripts/audit-style.mjs <url>` prints resolved
fonts, heading/CTA styles, logo dimensions and any horizontal overflow.

---

## API authentication on Whop hosting

The runtime injects `WHOP_API_ORIGIN` and `WHOP_ACCOUNT_ID` and signs server-side
fetches with the app's own key, which is why lead capture works on a fresh deploy
with no secret set. `src/server/whop.ts` has two transports:

- **Hosted** — `fetch(\`${WHOP_API_ORIGIN}/api/v1/…\`)`, signed by the proxy.
- **Elsewhere** — `WHOP_API_KEY` as a bearer token against sandbox or production.

```bash
whop apps secrets set --app app_VQfUI9prd6tZSv --secret WHOP_API_KEY=apik_xxx
```

That is only needed for local development or a non-Whop host. A sandbox key is
rejected by `api.whop.com` with `401`; payments locally need a production key.

---

## Local development

```bash
npm install
cp .env.example .env   # fill in plan ids; API key only if you need leads locally
npm run dev            # http://localhost:8080
```

`.env` is read by the server; `VITE_`-prefixed values reach the browser. Restart
the dev server after editing it — Vite 8 copies `process.env` over the file on an
in-process restart, so a newly added key can otherwise stay empty.

## Deploy

```bash
whop apps deploy --app app_VQfUI9prd6tZSv
```

The Whop Vite plugin packs `dist/client` + `dist/server` into the uploaded
archive, so `vite build` must emit both. `vite.config.ts` sets `nitro: false` and
points TanStack Start's server entry at `src/index.ts`
(`dist/server/index.js`). Bun must be on `PATH` because the Whop CLI runs
`bun run build`. Retry transient `DEPLOY_FAILED` / `fetch failed` responses.

## Scripts

| Command                                                              | Purpose                                                                                                |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `node scripts/create-whop-plans.mjs`                                 | Creates the three plans and prints the `.env` block                                                    |
| `node scripts/probe-invoice.mjs`                                     | Exercises the live invoice body, then voids that probe invoice                                         |
| `node scripts/bill-final-balance.mjs --help`                         | Lists invoice options, including charging a saved method                                               |
| `node scripts/bill-final-balance.mjs --email … --amount 4200 --send` | Emails a final balance as a Whop invoice                                                               |
| `node scripts/inspect-page.mjs <url>`                                | Loads a page in headless Chrome and prints console errors and frames                                   |
| `node scripts/inspect-frames.mjs <url> [waitMs]`                     | Prints text and inputs inside each cross-origin Element frame                                          |
| `node scripts/probe-checkout.mjs <url> [waitMs]`                     | Reports why a checkout did or did not render                                                           |
| `node scripts/audit-checkout.mjs <url> [waitMs]`                     | Measures the checkout at 390 / 768 / 1440: overflow, method tiles, frame size                          |
| `node scripts/probe-pixel.mjs <url> [waitMs] [w] [h]`                | Scrolls the page and prints every Whop tracking request                                                |
| `node scripts/probe-form.mjs [url]`                                  | Fills and submits the estimate form, then checks success card, reset link, API status and pixel events |
| `node scripts/shot.mjs <url> <out.png> [w] [h]`                      | Screenshots a page at a given viewport                                                                 |
| `node scripts/contrast.mjs`                                          | Reads the palette from `styles.css` and prints WCAG ratios                                             |
| `node scripts/audit-style.mjs <url> [w] [h]`                         | Prints resolved fonts, heading/CTA styles and horizontal overflow                                      |

---

## Known platform behaviour (not bugs in this site)

- **Presentment currency.** Whop converts where it can. The deposit reads
  `$500.00` from a US connection and rupees from India; the plan is still $500
  USD and `<Checkout>` exposes no currency option.
- **Financing needs activation.** Klarna, Afterpay, Splitit, Zip, Sezzle and
  Flex Pay are `eligible` but not `active` on this account. Activate one in the
  dashboard and it appears in the checkout with no code change.
- **PayPal probes in the console.** The element asks Whop whether PayPal exists
  for the account. With no connection those probes return `400` / `404`, so the
  console shows red lines while the UI correctly hides PayPal.
- **Wallets need a verified domain.** `vanguard-roofing.whop.site` is verified
  for payment methods (`apple_pay.state: "ready"`), which is why wallets render
  there and not on `localhost`.
- **No sandbox plans.** The three plans exist only in production, so a sandbox
  checkout 404s. `.env` points every surface at production.
- **A charge needs a real method.** The element charges inside Whop's frame;
  there is no test card in production, and headless Chrome cannot finish 3DS or
  a wallet sheet. The session, element, return URL and pixels are verified; the
  charge itself is not.

---

## Built with

TanStack Start, TypeScript, React, Tailwind CSS and `@whop/elements`.

---

## License

[MIT](./LICENSE) © 2026 Vanguard Roofing (shauriyyadev).

This public repository contains source and documentation only. Secrets
(`.env`, API keys, webhook secrets) are excluded by `.gitignore`; see
`.env.example` for the configuration template.
