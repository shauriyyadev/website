# Vanguard Roofing — a Whop-native roofing site

A complete roofing business website that sells through Whop: real plans, an
in-page Whop checkout, lead capture into Whop, and invoice-based billing for the
final balance. Live at **https://vanguard-roofing.whop.site**.

Nothing here talks to Stripe, PayPal directly, or a custom card form. Every
payment, wallet, financing method and saved card is Whop's.

---

## What runs where

| Piece                               | Whop surface                                                    | Where in the code                     |
| ----------------------------------- | --------------------------------------------------------------- | ------------------------------------- |
| Checkout (card, wallets, financing) | `@whop/elements` + `elements-react`                             | `src/components/roofing-checkout.tsx` |
| Site header (shared, sticky)        | —                                                               | `src/components/site-header.tsx`      |
| Brand mark                          | —                                                               | `src/components/brand.tsx`            |
| Lead capture                        | `POST /v1/events` (`event_name: "lead"`) + `POST /v1/leads`     | `src/routes/api.whop.leads.ts`        |
| Pixel events                        | `window.whop.track`                                             | `src/lib/whop-track.ts`               |
| Payment fulfilment                  | `payment.succeeded` webhook                                     | `src/routes/api.whop.webhook.ts`      |
| Final balance                       | Whop draft + Resend delivery; native `issue`/`send` best-effort | `src/server/admin-invoices.ts`        |
| Plans                               | Products/variants API                                           | `scripts/create-whop-plans.mjs`       |
| Dashboard apps                      | Three Whop website apps named `invoices`, `leads`, `pixels`     | Whop VOP dashboard                    |

### Plans

| Plan                     | Price           | Purpose                                           |
| ------------------------ | --------------- | ------------------------------------------------- |
| Standard Roof Inspection | $149 one-time   | Paid inspection, credited toward a project        |
| Project Deposit          | $500 one-time   | Reserves the crew and start date                  |
| Storm Damage Flat Rate   | $2,500 one-time | Flat repair price for a standard storm-damage job |

Plan ids live in `src/lib/plans.ts` — written down, not env-only, because
`VITE_` variables are inlined into the browser bundle at build time and never
reach a deployed worker's `process.env`. The seller and the printed price import
the same map, so the price shown and the price charged come from one source.
`VITE_WHOP_PLAN_*` still overrides when set.

Whop prices the sale server-side; no amount is ever asserted by the browser.

### Dashboard apps

The three internal pages are also registered as three separate website apps in
the VOP/Whop dashboard under `biz_TWPBJDbtg8qo80`. They all serve this same
build; `dashboard_path` opens the matching admin tab inside the dashboard:

| App name   | App id               | Dashboard path    | Hosted URL                             |
| ---------- | -------------------- | ----------------- | -------------------------------------- |
| `invoices` | `app_zI5NR13KkcTEZX` | `/admin/invoices` | `https://vanguard-roofing-1.whop.site` |
| `leads`    | `app_beKez7128dmTEw` | `/admin/leads`    | `https://vanguard-roofing-2.whop.site` |
| `pixels`   | `app_A43gv3koirNSsI` | `/admin/pixels`   | `https://vanguard-roofing-3.whop.site` |

`RESEND_API_KEY` and `WHOP_WEBHOOK_SECRET` were copied to all three apps; each
one has a promoted production build. The original site app
`app_VQfUI9prd6tZSv` at `https://vanguard-roofing.whop.site` remains the
customer-facing entry point.

### Page order

Hero → services (`#solutions`) → reviews (`#stories`) → service area (`#coverage`)
→ pricing and financing (`#payment`) → how the money moves (`#process`: three
numbered steps from inspection to final invoice) → estimate form (`#planner`) →
FAQ (`#faq`) → footer. The `#process` band is the one that ties the three Whop
surfaces together visually: inspection, deposit, balance. The FAQ sits last, after
the form, because it answers the doubts that stop a homeowner from submitting —
and it is a `<details>` accordion, so it works without JavaScript and is findable
with the browser's own find-in-page. Four questions carry the section — free
quotes, monthly payments, warranty, storm call-outs — with the "Still deciding?"
phone panel in the left column, and the card is a stretched grid item so it ends
level with that column (508.9 px each at 1440 px).

---

## Checkout: `<Checkout>` + `<CheckoutElement>`

Whop owns the whole purchase. `/pay/:plan` mounts the checkout family, which
mints a session from the plan id and renders the itemised summary, the live
quote, promo entry, whatever fields the account collects, the method tiles and
the pay flow — all inside Whop's frames. This page draws none of it, so a card
number never exists in this document, and a field added in the dashboard needs
no deploy here.

```tsx
<WhopElements elements={loadWhop()} environment="production">
  <Checkout plan={planId} returnUrl={…} metadata={{ plan }} onComplete={…}>
    <CheckoutElement />
  </Checkout>
</WhopElements>
```

Why this shape:

- **The plan id is the only thing this page asserts.** `plan` mints the session;
  the price, the currency the buyer pays in and the method matrix all come back
  from Whop, so devtools cannot swap a $500 deposit for a $149 inspection.
- **`returnUrl` carries `plan`.** Whop appends `payment` and `status` and leaves
  the rest of the query string intact, so `/pay/thanks` can name what was bought
  without a second request.
- **`onComplete` is analytics, not fulfilment.** It fires once the result stands,
  before the redirect — where `checkout_completed` is recorded. The order is
  fulfilled by the `payment.succeeded` webhook.
- **The entry slot is exclusive.** `<ExpressCheckoutElement>` and
  `<CheckoutElement>` cannot both mount (`slot "entry" is exclusive`), so Apple
  Pay and Google Pay ride inside the checkout surface instead of beside it.

The element is themed with `appearance: { theme: { appearance: "light",
accentColor: "bronze", grayColor: "sand" } }`, and its mount frame starts at
34rem tall so the card does not jump while the frame boots.

Buyer-facing pages own the chrome, not the form: all three pay routes render
inside the same sticky `SiteHeader` as the marketing page — the buyer never loses
the logo, the phone number or a way home — with
`← Back to Vanguard Roofing` on the left above the card. The card itself sits on
a warm layered shadow (`.checkout-card`), and every pay route's left column is a
short benefits list, not a long sales letter - and no cross-sells between tiers, so
the page only asks for the one payment it is named after.

---

## Leads: one durable event, plus an internal log

`POST /api/whop/leads` validates the form, then:

1. **`POST /v1/events`** with `event_name: "lead"` and the customer's name, email
   and phone in `user`. This is the durable record for an anonymous visitor and
   the path Whop's own docs prescribe for a lead form on a hosted site. If the
   browser knows a Whop user id, it travels in the same event.
2. **`recordLead()`** keeps the full submission (service, address, notes) in the
   in-process store behind `/api/admin/leads`, before any Whop call can fail.
   Whop's Leads API was retired on 2026-11-13, so no second write is attempted.

The browser generates one `event_id` per real submission and sends it with the
request; the pixel then fires the same `lead` / `event_id` pair, which Whop
counts once. A retry or a refresh cannot double-count a homeowner.

Verified on the live site:

```json
// anonymous visitor
{
  "ok": true,
  "eventId": "biz_TWPBJDbtg8qo80:qa_1794793597337",
  "leadId": null,
  "eventName": "lead",
  "reference": "VR-973377",
  "invoice": { "number": "#00000012", "amount": "$149.00" },
  "email": "sent"
}
```

`reference` is a short human handle for the phone (`VR-` plus six characters of
the event id). `invoice` is null when invoicing is off or Whop refused it, and
`email` is one of `sent` / `skipped` / `failed`.

The `user_id` branch is the same request with an identity added. It cannot be
exercised without a signed-in Whop user, so it is the one branch here that was
not re-run after the checkout rebuild.

---

## Invoices and the confirmation email

Two separate invoice paths are live, and they do not depend on the same thing:

1. **The estimate form** writes the lead first, then tries a Whop invoice for
   the inspection fee (`POST /invoices` → `issue` → `send`) and always sends a
   Resend confirmation with the service, property, phone, notes and either the
   invoice amount or the "book the $149 inspection" link. The native Whop invoice
   is a bonus record: if `issue`/`send` is unavailable, the draft is deliberately
   kept (never voided) so it stays visible in the invoices and leads dashboards,
   and the confirmation still arrives with the inspection link.
   `ESTIMATE_NOTIFY_EMAIL` adds a BCC for the business.
2. **The internal invoice app** at `/admin/invoices` is Resend-first by design.
   It creates a real Whop draft as the system of record, attempts Whop's native
   `issue` → charge/`send`, and then sends a branded invoice email through
   Resend with the amount, the `pay_…` id and a live checkout URL. The URL is the
   issued Whop link when one exists, otherwise a real one-time plan checkout
   link chosen from `WHOP_PLAN_INSPECTION` / `WHOP_PLAN_FLAT_RATE` or
   `src/lib/plans.ts`. Whop's native lifecycle is best-effort; it is never the
   reason the customer does not get the invoice.

A Resend outage is logged as `estimate.notified` and reported in the JSON
response (`"email": "skipped"` or `"failed"`); the lead itself is never lost. A
send that Resend accepts logs its own message id and shows it on the invoice
confirmation card, so "did it arrive?" is answerable without guessing which
message it was. The signed `POST /api/resend/webhook` receiver records
`email.delivered`, `email.bounced`, `email.complained`, `email.delivery_delayed`
and `email.failed` against that same id.

The invoice calls pin `Api-Version-Date` (`WHOP_API_VERSION`). Without a pin the
API falls back to its pre-2026 invoice shape and rejects today's body with
`Missing required parameter: due_at` — which is exactly what the hosted runtime
does, because its injected credential carries no version pin.

```bash
# One-time setup, on the app
whop apps secrets set --app app_VQfUI9prd6tZSv \
  --secret RESEND_API_KEY=re_xxx \
           ESTIMATE_FROM_EMAIL="Vanguard Roofing <hello@yourdomain.com>" \
           ESTIMATE_NOTIFY_EMAIL=you@gmail.com
# Leave ESTIMATE_FROM_EMAIL out until the domain is verified in Resend — a
# sender on an unverified domain fails the whole send, BCC included.
```

| Secret                    | What it does                                                                                       |
| ------------------------- | -------------------------------------------------------------------------------------------------- |
| `RESEND_API_KEY`          | Required for email. Empty means the site silently skips it.                                        |
| `ESTIMATE_FROM_EMAIL`     | Verified sender. Defaults to Resend's test address, which only delivers to your own account email. |
| `ESTIMATE_NOTIFY_EMAIL`   | BCC on every submission. Also becomes a second invoice recipient.                                  |
| `RESEND_WEBHOOK_SECRET`   | `whsec_…` from the Resend webhook endpoint; enables delivery/bounce logging.                       |
| `ESTIMATE_INVOICE_AMOUNT` | Dollars to invoice on submit (default `149`). `0` turns invoicing off.                             |

**Invoice delivery does not wait on Whop's native invoice email.** The admin app
sends through Resend as soon as the Whop draft exists. Whop's own `issue`/`send`
is still attempted and reported in the confirmation's notes, but it is not a
prerequisite for the email. The one account-side limit that still applies to
_any_ Resend email is the sender: with `onboarding@resend.dev`, only the Resend
account owner's inbox (for example `saphone196@gmail.com`) accepts delivery.
A verified domain plus `ESTIMATE_FROM_EMAIL` is what allows arbitrary customer
addresses. `node scripts/probe-invoice.mjs` still exercises the native Whop
lifecycle directly when needed.

### Getting the email into a customer's inbox

`RESEND_API_KEY` alone proves the pipeline, not the delivery. Resend's default
sender `onboarding@resend.dev` is a **test address**, and its API says so plainly:

```
403 You can only send testing emails to your own email address
(saphone196@gmail.com). To send emails to other recipients, please verify a
domain at resend.com/domains, and change the `from` address to an email using
this domain.
```

So the last step is account-side, not code:

1. Resend → **Domains** → add the domain and publish the DKIM/SPF records it
   prints; wait for `verified`.
2. Set the sender to an address on that domain:

   ```bash
   whop apps secrets set --app app_VQfUI9prd6tZSv \
     --secret ESTIMATE_FROM_EMAIL="Vanguard Roofing <hello@yourdomain.com>"
   ```

3. Redeploy (`whop apps deploy`) so the runtime picks the secret up, then submit
   the form with an address you can read.
4. Resend → **Webhooks** → add an endpoint pointing at
   `https://vanguard-roofing.whop.site/api/resend/webhook`, subscribe to
   `email.sent`, `email.delivered`, `email.delivery_delayed`, `email.bounced`,
   `email.complained` and `email.failed`, then copy its `whsec_…` signing secret
   into every Whop app:

   ```bash
   whop apps secrets set --app app_zI5NR13KkcTEZX \
     --secret RESEND_WEBHOOK_SECRET=whsec_xxx
   ```

With the webhook configured, every invoice email logs a `resend.email_event`
line with the same `email_id` shown on the confirmation card. That is the proof
of whether Gmail accepted it, bounced it or marked it as spam. Until then, the
site knows only that Resend accepted the message; the generated key is a
**sending-only** key (`restricted_api_key`), so listing domains or reading a
message's delivery events returns `401` — use the Resend dashboard for those.

### Where the checkout links are

Only invoices carry them, on purpose. The admin invoice email uses the issued
Whop `checkout_link` when Whop has issued the invoice; otherwise it falls back to
a real one-time plan URL (`https://whop.com/checkout/plan_…`). The balance is
paid on Whop's page, so a card never touches this site. The three `/pay/*` pages
keep the embedded `<Checkout>` element. The buyer's alternate route — a plain
hosted pricing URL — is what `VITE_WHOP_CHECKOUT_*` in `.env` provides, and
`pay.$plan.tsx` redirects there only when a plan id is missing.

### Why a test payment may not appear in the dashboard

Whop's dashboard lists **completed payments**, not attempts. A declined card
never becomes a payment; it lives in the webhook stream, which is why
`payment.failed` is now logged next to `payment.succeeded`. Two other traps:

- production and sandbox are separate accounts — a sandbox payment never shows at
  `whop.com/dashboard/payments`, and vice versa;
- an invoice that has not been issued is a **draft**, not a payment.

---

## Pixel events

`src/lib/whop-track.ts` is a thin bridge over `window.whop.track` that no-ops off
Whop hosting (local dev, any other host) so the site never pretends to track what
it cannot.

| Event                | Fires when                                           | Extra fields                        |
| -------------------- | ---------------------------------------------------- | ----------------------------------- |
| `estimate_requested` | The estimate form submits successfully               | `service`                           |
| `service_viewed`     | A service card is 50% in view, or its CTA is clicked | `service`, `intent`                 |
| `deposit_started`    | The deposit checkout mounts for the first time       | `plan_id`, `value`, `currency`      |
| `lead`               | Same submit as `estimate_requested`                  | `name`, `email`, `phone`, `service` |

`service_viewed` uses an `IntersectionObserver`, not a click: a buyer who reads a
card and leaves should still count.

The same bridge mirrors every call to `POST /api/track` (fire-and-forget) so the
internal pixels table can show events within seconds, before Whop's ingestion
catches up. That mirror is a short in-process log, not a database.

---

## Internal admin pages

Three standalone operator-only pages, each reachable only by its direct URL or
its own dashboard app, with no link between them and no link anywhere in the
customer header, footer or sitemap:

| Route             | What it does                                                                             |
| ----------------- | ---------------------------------------------------------------------------------------- |
| `/admin/invoices` | Bill a final balance: customer, job, amount, optional `pm_…` saved method, Resend email. |
| `/admin/leads`    | Every estimate request, newest first, with the service badge and id.                     |
| `/admin/pixels`   | Whop's event stream plus the local `whop.track` mirror, newest first.                    |

`/admin` redirects to `/admin/leads`. All four pages carry `noindex,nofollow`
and `public/robots.txt` disallows `/admin`; they are **unlisted, not
authenticated** — put them behind your own auth before exposing sensitive data.

The dashboard calls the spec-named routes; `src/server/admin-api.ts` holds the
one implementation, and `/api/admin/{leads,pixels,invoices}` stay as aliases for
older bookmarks.

| Endpoint             | Used by                         | Backing Whop reads                  |
| -------------------- | ------------------------------- | ----------------------------------- |
| `GET /api/leads`     | leads table, invoice quick fill | leads → members → people            |
| `GET /api/pixels`    | events table                    | `/events` + local track mirror      |
| `POST /api/invoices` | invoice form                    | `/invoices` → `issue` → charge/send |

Leads are tried in the order the integration brief suggests: `GET
/api/v5/company/leads`, then the SDK's `GET /api/v1/leads` (`leads.list`). Both
are unavailable on the live account — v5 returns `404`, v1 returns `410` with a
message pointing at `/members` — so the result is cached for the life of the
server and the page falls back to `/members?most_recent_actions[]=joined` plus
`/people`. Whop keeps an old `lead_…` id in member metadata. `src/server/admin-data.ts`
also reads `/events` with an explicit 24-hour `from`/`to` window (required by
the API) and preserves Whop's event names — `pixel.page`, `pixel.identify`,
`page.store.view`, `service_viewed` — or the `custom_name` of a `whop.track`
call.

Estimate invoices are the durable, account-wide lead log. Each public form
submission stores the name, email, phone, address, job and browser event id in
the Whop invoice metadata, so the dedicated `leads` app sees a submission made
on the main site even though the two apps run in separate server instances.
When the same email appears in Whop people, members and an estimate invoice,
the newest submission wins and the older person record only back-fills missing
fields.

`src/server/admin-store.ts` keeps 200 leads / 300 events in `globalThis`, capped
and per server instance. It fills the gaps when Whop has no identity for an
anonymous visitor, mirrors every `whop.track` call through `POST /api/track`,
and is deliberately not durable. Estimate requests and their form data are
recorded before any Whop call.

`POST /api/invoices` creates a real Whop draft, attempts the native `issue` →
charge/`send` lifecycle, and **always sends the customer-facing invoice through
Resend**. The email contains the amount, the `pay_…` invoice id and a payable
URL: Whop's issued `checkout_link` when available, otherwise a real one-time plan
URL from `WHOP_PLAN_INSPECTION` / `WHOP_PLAN_FLAT_RATE` (defaults in
`src/lib/plans.ts`). A `pm_…` saved method is charged when Whop can issue the
invoice; if that fails the confirmation reports the fallback and the emailed
link is still payable. `collection_method` is rejected for one-time invoices on
both create and issue, so the confirmation reports the method from the action
actually taken. Native Whop issues are surfaced in the notes, but they never
block delivery. Live check: `POST /api/invoices` to `saphone196@gmail.com`
returned `201` with `email.status: "sent"` and `status: "open"`.

The pages reuse `WHOP_*`, `RESEND_API_KEY` and the existing plan configuration;
the only optional additions are the server-side payable-link overrides above.

---

## Art direction

The palette and type are the product's first trust signal, so they are fixed
tokens in `src/styles.css`, not one-off classes. The palette is high contrast by
construction: text pairs clear WCAG AAA (7:1) and field outlines clear the 3:1
non-text floor. `node scripts/contrast.mjs` reads the tokens out of the CSS and
prints every measured pair, so the claim stays checkable.

| Role          | Token              | Value                                    | Use                                    |
| ------------- | ------------------ | ---------------------------------------- | -------------------------------------- |
| Canvas        | `--paper`          | `oklch(0.99 0.005 84)`                   | page and fields                        |
| Second canvas | `--cream`          | `oklch(0.945 0.016 80)`                  | the reviews and FAQ bands              |
| Structure     | `--ink`            | `oklch(0.21 0.058 27)`                   | hero, payment panel, footer, process   |
| Accent        | `--copper`         | `oklch(0.455 0.118 45)`                  | links, rules, prices (7.43:1 on paper) |
| Accent hover  | `--copper-hover`   | `oklch(0.385 0.104 44)`                  | link hover; `--copper-deep` for press  |
| Detail        | `--copper-glow`    | `oklch(0.7 0.12 72)`                     | brass hairlines and fine marks only    |
| CTA surface   | `--cta-from/to`    | `oklch(0.745 0.175 60)` → `0.655 0.2 38` | the bright primary button gradient     |
| CTA label     | `--cta-foreground` | `oklch(0.19 0.045 35)`                   | deep ink on amber — 5.4:1 at worst     |
| CTA pill      | `--pill`           | `oklch(0.958 0.04 282)`                  | the service-card lavender pill         |

The CTA is deliberately **brighter than `--copper`**: copper is tuned for small
text on paper, and a button painted in it reads muted at phone size. Bright amber
needs a dark label to stay legal, so the primary button carries `--cta-foreground`
rather than paper white — 7.9:1 at the top of the gradient, 5.4:1 at the bottom.

Display type is **Newsreader** (a transitional serif, 300–600) for headlines,
prices and review quotes; **Manrope** carries UI and body copy. Numerals use
`font-variant-numeric: tabular-nums` and stay sans, so the serif keeps its voice
instead of becoming decoration on every number. The hero's `display-xl` sets
leading to 1.0 and caps at 64 px: a three-line punchline measures 192 px, about
16 px shorter than the original 68 px setting, which pulls the copy and the CTA
up with it.

The mark is the supplied artwork, not a redraw: `src/assets/logo-mark.png` is the
447 px master, cropped to the mark (1.45:1) and keyed so its black backing turned
transparent — the keying is done per pixel from luminance and the edge pixels are
un-premultiplied, so the thin orange line stays orange instead of turning muddy
where it meets the background. At 1.45:1 it is a compact mark, not a banner: 24 px
tall on phones and 28 px from `sm` up, so it lands about 35–40 px wide beside the
wordmark and needs no plate on paper or on the ink footer.
`public/favicon-32.png` (32 px), `public/favicon.png` (96 px),
`public/apple-touch-icon.png` (180 px) and `public/icon-512.png` are the same mark
centred on an **oxblood** square (`#2e0b09`, the theme's `--ink`), because the
orange line needs a dark ground to read at 16 px; the mark fills 84–88% of the
width there, more than in the header, so the strokes survive a 16 px tab. The
four links in `__root.tsx` carry `?v=20261117`, which is how a browser that cached
the old favicon is made to fetch the new one.

Rules the CSS enforces rather than leaves to taste:

- nothing is pure black or white, and nothing dark is neutral grey either: the
  dark surfaces are a deep oxblood (`oklch(0.21 0.058 27)`), the lightest paper
  `#fdfcf8` — a red-black next to a copper accent reads as one material instead
  of "black panel, orange button";
- the accent covers well under 5% of any viewport (one CTA, one rule, one price);
- surfaces separate with 1px hairlines and a 3.5% paper grain, not drop shadows —
  the one exception is the payment sheet, which gets a layered warm shadow so the
  form reads as a card the buyer is filling in;
- every heading uses `text-wrap: balance`, every paragraph `text-wrap: pretty`.

### Press feel

Every control answers on three beats, so a click feels finished:

| Beat          | What happens                                                                                                                                                                           | Why                                                                             |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| hover         | the surface brightens, a radial bloom lights the **whole face** from inside the rim (bottom-centre brightest, fading up), the button lifts 1px and a single 22% light sweep crosses it | heat reads as intent — the eye goes to the one control that is about to be used |
| :active       | the surface sinks 1px, scales to 0.993, and takes an inset shadow in the deeper `--copper-deep`                                                                                        | pressure confirms the press better than any colour flash can                    |
| focus-visible | paper gap plus a copper ring (2px + 4px)                                                                                                                                               | the same signal for keyboard users, legible on paper and on ink                 |

Secondary surfaces stay deliberately cooler: the lavender service pill brightens
and gains its own inner glow on hover without turning warm, so copper keeps a
monopoly on urgency, and cards lift 4px onto a copper-tinted border while their
shadow stays warm grey.
Links draw their underline in from the left (`background-size` 0 → 100%) rather
than blinking on. Motion is 0.18–0.3 s on `cubic-bezier(0.22, 1, 0.36, 1)`, and
`prefers-reduced-motion` drops every transform and the sweep while keeping the
colour changes.

`node scripts/hover-shot.mjs <url> <selector> <out.png> [hover|active|focus]`
holds the state and screenshots it, so these are reviewed as pictures rather than
assumed from the CSS.

### Light only

The site is paper-light, full stop. The navbar's moon/sun switch was removed by
request, and with it the inline boot script in `__root.tsx`: nothing reads a
stored `vanguard-theme` any more, so a visitor who once toggled dark cannot get
stuck in a theme they can no longer leave. There is no second stylesheet and no
`prefers-color-scheme` branch — first paint is the design's own canvas.

The `.dark` token block in `src/styles.css` is deliberately kept, commented, and
unused: a near-black maroon (`oklch(0.165 0.028 18)`) page, brown-black bands, the
accent re-lit as aged bronze (`oklch(0.75 0.085 62)`). Restoring a switch is a
one-line `classList.toggle("dark")` plus the boot script — every component already
reads the same tokens, so nothing else needs touching.

`--paper` stays light on purpose - it is the word colour on every ink band, not a
surface token - so the header and checkout source their surface from
`--background` / `--card` instead. The payment sheet (`.checkout-card`) is a
deliberate **light island**: Whop renders its element in the light appearance, and
its summary surface is transparent, so the panel also resets the light tokens
inside itself to keep every page-owned line dark-on-light.

Checked with
`node scripts/shot.mjs <url> <out.png> 1440 900 20000 nofull dark`, which writes
the stored choice from the committed page, reloads, and lets the boot script paint
— the same path the button writes.

To rebrand, swap `src/assets/logo-mark.png` and the three icons in `public/`; no
component needs editing. `node scripts/audit-style.mjs <url>` prints the resolved
fonts, heading styles, CTA colours, the logo's loaded/served dimensions and any
horizontal overflow, so a rebrand can be checked in one command.

---

## API authentication on Whop hosting

The runtime injects `WHOP_API_ORIGIN` and `WHOP_ACCOUNT_ID`, and signs server-side
fetches to that origin with the app's own key — which is why lead capture works on
a fresh deploy with no secret set. `src/server/whop.ts` therefore has two
transports:

- **Hosted** — `fetch(\`${WHOP_API_ORIGIN}/api/v1/…\`)`, signed by the proxy.
- **Elsewhere** — `WHOP_API_KEY` as a bearer token against the sandbox or
  production host.

```bash
whop apps secrets set --app app_VQfUI9prd6tZSv --secret WHOP_API_KEY=apik_xxx
```

is only needed for local development or a non-Whop host. A sandbox key is
rejected by `api.whop.com` with `401 Authentication failed`, so "payments work
locally" needs a **production** key, and nothing else in the site does.

---

## Local development

```bash
npm install
cp .env.example .env   # fill in plan ids; API key only if you need leads locally
npm run dev            # http://localhost:8080
```

`.env` is read by the server; `VITE_`-prefixed values reach the browser. Restart
the dev server after editing it — Vite 8 copies `process.env` over the file on an
in-process restart, so a newly added key can stay empty.

## Deploy

```bash
whop apps deploy --app app_VQfUI9prd6tZSv
```

The Whop Vite plugin packs `dist/client` + `dist/server` into the uploaded
archive, so `vite build` must emit both. That is why `vite.config.ts` sets
`nitro: false` and points TanStack Start's server entry at `src/index.ts`
(`dist/server/index.js`). Bun must be on `PATH` — the Whop CLI runs
`bun run build`.

## Scripts

| Command                                                              | What it does                                                                                                   |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `node scripts/create-whop-plans.mjs`                                 | Creates the three plans and prints the `.env` block                                                            |
| `node scripts/probe-invoice.mjs`                                     | Creates an invoice, tries to issue it, and voids it — proves the invoice body on the live API                  |
| `node scripts/bill-final-balance.mjs --help`                         | Explains the invoice options, including charging a saved method                                                |
| `node scripts/bill-final-balance.mjs --email … --amount 4200 --send` | Emails the final balance as a Whop invoice                                                                     |
| `node scripts/inspect-page.mjs <url>`                                | Loads a page in headless Chrome, prints console errors and the mounted frames                                  |
| `node scripts/inspect-frames.mjs <url> [waitMs]`                     | Prints text and every input inside each cross-origin Element frame                                             |
| `node scripts/probe-checkout.mjs <url> [waitMs]`                     | Reports why a checkout did or did not render: frames, console, 4xx responses                                   |
| `node scripts/audit-checkout.mjs <url> [waitMs]`                     | Measures the checkout at 390 / 768 / 1440: overflow, method tiles, frame size                                  |
| `node scripts/probe-pixel.mjs <url> [waitMs] [w] [h]`                | Scrolls the page, then prints every Whop tracking request and event name                                       |
| `node scripts/probe-form.mjs [url]`                                  | Fills and submits the estimate form, then checks the success card, the reset link, API status and pixel events |
| `node scripts/shot.mjs <url> <out.png> [w] [h]`                      | Screenshots a page at a given viewport                                                                         |
| `node scripts/contrast.mjs`                                          | Reads the palette out of `styles.css` and prints WCAG ratio for every pair the page composes                   |
| `node scripts/audit-style.mjs <url> [w] [h]`                         | Prints resolved fonts, heading/CTA styles and horizontal overflow                                              |

---

## Known platform behaviour (not bugs in this site)

- **Presentment currency.** Whop prices the checkout in the buyer's local
  currency when it can convert. From a US connection the deposit reads
  `$500.00`; from India the same plan reads in rupees. The plan is still priced at
  `$500 USD`, and `<Checkout>` exposes no currency option — the buyer's local
  currency is the point.
- **Financing needs activation.** Klarna, Afterpay, Splitit, Zip, Sezzle and
  Flex Pay are all `eligible` on this account but not `active`. Whop only renders
  a financing method the account has activated; once one is switched on in the
  dashboard it appears in the checkout with no code change.
- **PayPal probes in the console.** The checkout element asks Whop whether PayPal
  is available for the account. With no PayPal connection that probe returns
  `400` / `404`, so the console shows two red lines from `api.whop.com` while the
  UI correctly hides PayPal. It is Whop's request, not this site's.
- **Wallets need a verified domain.** `vanguard-roofing.whop.site` is verified as
  a payment method domain (`apple_pay.state: "ready"`), which is why Apple Pay
  and Google Pay render here and not on `localhost`.
- **No sandbox plans.** The three plans exist only in production, so a sandbox
  checkout 404s. `.env` therefore points every surface at production.
- **A charge needs a real method.** The element charges inside Whop's own frame
  from a card the buyer just entered; there is no test card in production, and
  headless Chrome cannot finish 3DS or a wallet sheet. The session mint, the
  element, the return URL and the pixel events are verified; the charge is not.

---

## Built with

TanStack Start, TypeScript, React, Tailwind CSS, and `@whop/elements`.

---

## License

[MIT](./LICENSE) © 2026 Vanguard Roofing (shauriyyadev).

This public repository contains the site source and documentation only. Secrets
(`.env`, API keys, webhook secrets) are excluded by `.gitignore`; see
`.env.example` for the configuration template.
