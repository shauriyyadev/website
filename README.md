# Apex Shield Roofing — website + CRM

A production-ready roofing website that also runs the office. It captures estimate
requests, prices roof work, tracks conversion events, builds invoices and gives the
homeowner a printable invoice link — with no SaaS dashboard, no checkout platform and
no external database.

Everything runs on one Node server and one JSON file. Copy the folder to a VPS, run
`npm install && npm run build && npm start`, and the site is live.

- **Front end:** TanStack Start + React 19 + Tailwind CSS 4
- **Persistence:** `data/db.json` (created on first write, override with `DATA_FILE`)
- **Admin:** one password, one signed cookie, three private screens
- **Email:** optional Resend integration; the CRM works without it
- **Payments:** optional Stripe Payment Link per invoice or site-wide

---

## Quick start

```bash
npm install
cp .env.example .env      # optional; the defaults work locally
npm run dev               # http://localhost:8080
```

Production:

```bash
npm run build             # writes a Nitro Node server to .output/
npm start                 # node .output/server/index.mjs
```

The default admin password is `admin123`. Set `ADMIN_PASSWORD` before deploying.
Admin lives at `/admin` and redirects to `/admin/leads`.

---

## What the site includes

### Public storefront

- Sticky utility bar with license, service area, hours and rating
- Sticky header with phone and a persistent **Instant Roof Quote** action
- Mobile bottom bar: **Call Now** and **Instant Roof Quote**
- Split hero with value props, Google rating badge and the instant estimator
- Multi-step estimator (`/` and `/instant-quote`): property size, 1.12x/1.25x pitch, materials, reason, blurred unlock and itemized financing
- Filterable before/after project gallery with tags and time on site
- Certified trust strip: GAF Master Elite, Owens Corning Preferred, BBB A+, HAAG, HomeAdvisor
- Three-step insurance assistance and a `$189/mo` financing banner
- Detailed local review carousel and a coverage map with city links
- Chat concierge ("Ask Sarah") for leaks, hail claims, estimates and financing
- Service pages at `/services/:slug`
- Local landing pages at `/areas/:slug`
- Dynamic `/sitemap.xml` and `/robots.txt`
- JSON-LD for `RoofingContractor`, `Service`, `FAQPage` and `AggregateRating`
- OpenGraph, canonical URLs and per-page metadata

Every form posts a lead, fires an `estimate_requested` event, and can be turned into
an invoice from the CRM.

### Admin CRM

| Route              | Purpose                                                                 |
| ------------------ | ----------------------------------------------------------------------- |
| `/admin/leads`     | KPI cards, search, status dropdown, call links, one-click invoice prefill |
| `/admin/invoices`  | Lead quick-fill, line items, tax/deposit/total, due date, send and print |
| `/admin/pixels`    | Event summary metrics and the `TIME / EVENT / PAGE / VALUE` stream        |
| `/invoice/:id`     | Public printable invoice (no login, `noindex`)                           |

Lead statuses are `New Lead`, `Inspection Scheduled`, `Quote Sent`, `Job Won` and
`Closed`. Status changes persist immediately through `PATCH /api/leads/:id`.

Invoices are numbered `INV-2026-1001`, `INV-2026-1002`, … and support:

- Itemised line items with quantity and unit price
- Tax rate, deposit already paid and computed balance
- Due date and optional Stripe Payment Link
- Public printable/shareable link
- Copy-link action and optional Resend email
- Paid/Unpaid toggle in the recent-invoice list

### Conversion events

The client helper is `trackEvent(name, page, value)` in `src/lib/track.ts`:

```ts
trackEvent("estimate_requested", "/#estimate", "$8,900 – $34,000");
```

Events post to `/api/events` and are stored beside leads and invoices. The required
events are:

`page_view`, `emergency_call_clicked`, `calculator_completed`,
`estimate_requested`, `service_viewed`, `invoice_created`.

`invoice_paid` is recorded server-side when an invoice is marked paid.

---

## Configuration

### Business data — `src/config/site.config.ts`

This is the only file a contractor needs to edit to rebrand the site:

- Company name, initials, phone, email, address, license, insurance, warranty
- Star rating and review count
- Services (name, slug, description, price range, issues, FAQs)
- Service areas (city, slug, ZIPs, climate note, local highlights)
- Calculator materials and pricing
- Reviews and before/after projects
- Global FAQs
- `payments.providers` — US payment routes: Stripe, PayPal/Venmo, Square,
  Authorize.net, Clover, Affirm, Wisetack, Service Finance, GreenSky, ACH, Zelle,
  wire, check and cash. Add a hosted `url` or `instructions` to enable one; blank
  providers stay hidden
- `adminPassword` — demo fallback when `ADMIN_PASSWORD` is not set

Adding a service or area automatically creates its page, footer link and sitemap
entry. No component changes required.

### Environment — `.env`

See `.env.example`. All variables are optional for local development.

| Variable                | Purpose                                                        |
| ----------------------- | -------------------------------------------------------------- |
| `ADMIN_PASSWORD`        | Password for `/admin`                                          |
| `ADMIN_SESSION_SECRET`  | HMAC secret for the seven-day admin cookie                     |
| `DATA_FILE`             | JSON database path (default `./data/db.json`)                  |
| `RESEND_API_KEY`        | Enables lead confirmations and invoice emails                  |
| `ESTIMATE_FROM_EMAIL`   | Verified Resend sender                                         |
| `ESTIMATE_NOTIFY_EMAIL` | BCC address for new leads and invoice notifications            |
| `RESEND_WEBHOOK_SECRET` | Svix secret for delivery events at `/api/resend/webhook`       |
| `STRIPE_SECRET_KEY`     | Enables dynamic Stripe Checkout for the invoice balance        |
| `STRIPE_WEBHOOK_SECRET` | Stripe signing secret for `/api/payments/stripe/webhook`       |
| `WEBHOOK_URL`           | POST destination for every lead as clean JSON (CRM/automation) |

Secrets are server-only. Never prefix them with `VITE_`.

---

## Data model

`data/db.json` contains three arrays:

```json
{
  "leads": [],
  "invoices": [],
  "events": []
}
```

Writes are serialised through a single promise chain and committed with a temp file
rename, so two form submissions cannot overwrite each other and a crash cannot leave
half a JSON document behind. Events are capped at the newest 1,000.

The file is gitignored. Back it up like any other database. For a multi-instance
deployment, replace `src/server/store.ts` with SQLite or Postgres — every route goes
through that module, not the file directly.

---

## API

Public:

- `POST /api/leads` — create a lead and send the optional confirmation email
- `POST /api/events` — record a conversion event
- `GET /api/invoices/:id` — read one invoice for the public invoice page
- `POST /api/payments/stripe/checkout` — create a Stripe Checkout Session for an invoice
- `POST /api/payments/stripe/webhook` — verified Stripe payment webhook
- `POST /api/resend/webhook` — verified Resend delivery webhook

Admin (requires the `apex_admin` cookie):

- `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/session`
- `GET /api/leads`, `PATCH /api/leads/:id`
- `GET /api/events` (alias: `GET /api/pixels`)
- `GET /api/invoices`, `POST /api/invoices`, `PATCH /api/invoices/:id`

Admin mutations return `401` without the cookie. The public invoice endpoint is
read-only and intentionally link-addressable so a homeowner never needs an account.

---

## Email and payments

Both are optional.

**Resend.** Add `RESEND_API_KEY` and a verified `ESTIMATE_FROM_EMAIL`. New leads get
a branded confirmation; new invoices get a line-item email with the public link.
Without a key the invoice is still saved and the result card exposes the copy-link
and printable actions. Subscribe the webhook to `email.sent`, `email.delivered`,
`email.delivery_delayed`, `email.bounced`, `email.complained` and `email.failed` to
log real delivery outcomes.

**Hosted payment routes.** Edit `payments.providers` in
`src/config/site.config.ts`. The template ships with US-suited routes:

| Route                | Kind      | What to configure                                      |
| -------------------- | --------- | ------------------------------------------------------ |
| Stripe               | online    | A Payment Link, or `STRIPE_SECRET_KEY` for dynamic pay |
| PayPal & Venmo       | online    | PayPal.me / hosted checkout link                       |
| Square               | online    | Square payment link                                     |
| Authorize.net        | online    | Hosted payment page / eCheck link                       |
| Clover               | online    | Clover hosted payment link                              |
| Affirm               | financing | Affirm merchant application link                        |
| Wisetack             | financing | Wisetack application link                               |
| Service Finance      | financing | Dealer application link                                 |
| GreenSky             | financing | GreenSky application link                               |
| ACH, Zelle, wire     | offline   | Manual instructions (routing details on request)        |
| Check, cash          | offline   | Manual instructions                                     |

A route only appears on the site and on invoices when its `url` or `instructions`
is non-empty. That means a fresh clone shows ACH, Zelle, wire, check and cash —
never a dead “Pay now” button. The admin invoice builder can snapshot all configured
routes or one selected route, and accepts a per-invoice custom link override.

**Dynamic Stripe Checkout.** Set `STRIPE_SECRET_KEY` and the public invoice grows a
“Pay securely” button. The server creates a Checkout Session for the stored balance,
with no `payment_method_types` override, so cards, Apple Pay, Google Pay and ACH
follow the Stripe Dashboard's US settings. The customer returns to
`/invoice/:id?payment=success`; the page re-reads a few times while the webhook lands.

Set `STRIPE_WEBHOOK_SECRET` and point a Stripe webhook at
`https://your-domain.com/api/payments/stripe/webhook` for
`checkout.session.completed` and `checkout.session.async_payment_succeeded`. Verified
events mark the invoice Paid and write an `invoice_paid` event. The handler checks the
raw-body signature, so do not put a body parser in front of it. For local testing:

```bash
stripe listen --forward-to localhost:8080/api/payments/stripe/webhook
```

**PCI and trust.** Hosted links and Stripe Checkout keep card data off this server.
Never collect card numbers in the lead form, by email, or by text. Financing is always
“subject to lender approval”, and manual instructions should never include full bank
account numbers in the repository.

Invoices store a `paymentLinks` snapshot at creation time. Changing the config later
does not alter how an already-sent invoice can be paid; use the admin custom-link
override when one customer needs a different route.

---

## Project layout

```
src/
  config/site.config.ts     business data and pricing
  routes/                   public pages, admin pages, API handlers
  components/               storefront, forms, admin shell
  server/
    api.ts                  every HTTP handler
    admin-auth.ts           password + signed cookie
    store.ts                JSON persistence and CRM models
    email.ts                optional Resend templates
  lib/track.ts              trackEvent / trackCall
  styles.css                design tokens and shared classes
data/db.json                created at runtime (gitignored)
.output/                    production Node server (gitignored)
```

---

## Rebranding checklist

1. Edit `src/config/site.config.ts` — company block, services, areas, reviews.
2. Replace `public/favicon-32.png`, `public/favicon.png`, `public/apple-touch-icon.png`
   and `public/icon-512.png` if you want a custom mark.
3. Set `siteUrl` to the production domain so canonical URLs, JSON-LD and the sitemap
   are correct.
4. Fill in `payments.providers` with the checkout links and manual instructions you
   actually accept; remove the rest. Add `STRIPE_SECRET_KEY` only for dynamic Stripe.
5. Set `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET` in the host's environment.
6. Point `DATA_FILE` at a persistent volume if the host has an ephemeral filesystem.
7. Run `npm run build`, start the server, and submit the public form once to confirm
   the lead, event and invoice flow.

---

## Scripts

| Command             | Description                                  |
| ------------------- | -------------------------------------------- |
| `npm run dev`       | Vite dev server on port 8080                 |
| `npm run build`     | Production build into `.output/`             |
| `npm start`         | Start the built Node server                  |
| `npm run typecheck` | `tsc --noEmit`                               |
| `npm run lint`      | ESLint                                       |
| `npm run format`    | Prettier                                     |
| `npm run test`      | Vitest route smoke test                      |

`scripts/contrast.mjs` checks the colour pairs used by `styles.css`; `scripts/shot.mjs`
and `scripts/hover-shot.mjs` are local QA screenshot helpers.

---

## License

MIT. See `LICENSE`.
