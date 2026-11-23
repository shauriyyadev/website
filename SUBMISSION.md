# Submission notes

**Live site:** https://vanguard-roofing.whop.site
**Whop app:** `app_VQfUI9prd6tZSv` · type `website` · domain `vanguard-roofing.whop.site`
**Source:** this repository

---

## One paragraph — the Whop features this site actually uses

This site sells through Whop end to end. Three real one-time plans (a **$149**
inspection, a **$500** project deposit, and a **$2,500** flat-rate storm repair)
are created on the Whop account through the Products/Variants API and sold in Whop's
**in-page checkout**: `<WhopElements>` → `<Checkout plan={…} returnUrl={…}>` →
`<CheckoutElement />` from `@whop/elements-react`. Whop mints the session from the
plan id and renders the whole purchase inside its own frames — the itemised
summary, the live quote, email and whatever fields the account collects, the
method tiles (Apple Pay, Google Pay, card, ACH, crypto) and the pay flow. The page
asserts only the plan id, so the price and the currency a buyer pays in are
Whop's and devtools cannot swap a $500 deposit for a $149 inspection; no card
field, method picker or wallet button exists in this document. `onComplete`
records a `checkout_completed` pixel event before the redirect, and the return
URL carries the plan key so `/pay/thanks` knows what was bought. Financing
methods the account activates (Klarna, Afterpay, Splitit and friends) appear in
that same surface with no financing code. The "Request an Estimate" form writes a
real lead into Whop from the server as a durable **`lead` event** (`POST /v1/events`
with the customer's name, email and phone); Whop retired the separate Leads API on
2026-11-13, so identified visitors are attached through the event instead. Three custom
**`whop.track`** pixel events (`estimate_requested`, `service_viewed` via an
`IntersectionObserver`, `deposit_started` when the deposit checkout mounts) plus a
`lead` conversion send customer details into Whop's Websites reporting, deduped by
a per-submission `event_id`. Three **internal, unlinked admin pages** read the
same data back through the spec-named APIs — `POST /api/invoices`, `GET
/api/leads`, `GET /api/pixels` (with `/api/admin/*` aliases). `/admin/invoices`
creates a real Whop invoice draft, attempts a native issue/charge/send, and
delivers the customer-facing invoice through **Resend** with the amount and a
live Whop checkout link; `/admin/leads` lists Whop's people/members merged with
the site's own request log, and `/admin/pixels` shows Whop's event stream merged
with a local mirror of `whop.track`. Those three pages are also registered in the
VOP dashboard as three separate website apps named `invoices`, `leads` and
`pixels`, each with its admin route as `dashboard_path`.
`scripts/bill-final-balance.mjs` is the command-line equivalent of
the first page, and fulfilment is confirmed only by the signed
**`payment.succeeded` webhook** — never by the browser redirect. Everything is
served from a Whop-hosted Vite app on Cloudflare Workers, where the runtime signs
server-side API calls through `WHOP_API_ORIGIN`, so no key is ever in the browser.

---

## Internal admin pages (not part of the walkthrough)

Direct URLs only — nothing in the customer header, footer or sitemap links to
them, there are no links between the three pages, each carries `noindex,nofollow`,
and `robots.txt` disallows `/admin`:

- `/admin/leads` — estimate requests with service badge, address, id and
  timestamp.
- `/admin/invoices` — create a real Whop draft, attempt a native charge/`send`,
  and email the invoice through Resend with the amount and a live checkout link;
  the confirmation card shows Whop's status, the Resend delivery result and the
  exact Resend message id.
- `/admin/pixels` — last 24 hours of Whop events (TIME / EVENT / PAGE / VALUE),
  refreshed on demand; custom names and page hashes are preserved.

They are unlisted, **not authenticated** — add auth before using them with real
customer data in a multi-user setting. Whop's `/events` read needs a `from`/`to`
window, and server-side lead events can take a while to be attributed; the pages
therefore merge Whop's data with a small in-process log (200 leads / 300 events).
The log resets when the server instance restarts; Whop's people/member/event
records do not.

They are also entered in the Whop/VOP dashboard as three website apps on
`biz_TWPBJDbtg8qo80`, with these exact names and routes:

| Name       | App id               | Dashboard path    | Hosted app URL                         |
| ---------- | -------------------- | ----------------- | -------------------------------------- |
| `invoices` | `app_zI5NR13KkcTEZX` | `/admin/invoices` | `https://vanguard-roofing-1.whop.site` |
| `leads`    | `app_beKez7128dmTEw` | `/admin/leads`    | `https://vanguard-roofing-2.whop.site` |
| `pixels`   | `app_A43gv3koirNSsI` | `/admin/pixels`   | `https://vanguard-roofing-3.whop.site` |

All three run the same promoted build and have `RESEND_API_KEY` and
`WHOP_WEBHOOK_SECRET` set as app secrets; their admin routes each returned `200`
after deploy. The customer-facing app remains `app_VQfUI9prd6tZSv`.

---

## Before recording

Three things make the walkthrough show the full surface. The first two are
dashboard switches, not code.

1. **Activate a financing provider** — Dashboard → Payments → Financing.
   `klarna`, `splitit`, `afterpay_clearpay`, `zip`, `sezzle` and `flex_pay` are
   all `eligible` on this account but none is `active`, so the payment element
   currently offers card, ACH and crypto and no financing option.

2. **Add the webhook** — Dashboard → Developer → Webhooks, URL
   `https://vanguard-roofing.whop.site/api/whop/webhook`, event
   `payment.succeeded`, then
   `whop apps secrets set --app app_VQfUI9prd6tZSv --secret WHOP_WEBHOOK_SECRET=ws_…`
   and redeploy. Without it the endpoint correctly rejects unsigned deliveries.

3. **Record from a US connection if you can.** Whop prices the checkout in the
   buyer's local currency, so an Indian connection shows the $500 deposit in
   rupees instead of dollars. The plan is still $500 USD; a US connection shows
   `$500.00`.

---

## A 3–5 minute recording

| Time      | Show                                                                                                        | Say                                                                                                                                                                                                                           |
| --------- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0:00–0:30 | Home page, scroll the hero                                                                                  | "A roofing business that sells through Whop — no Stripe, no custom card form."                                                                                                                                                |
| 0:30–1:10 | Services section, scroll slowly through the three cards                                                     | "These are the three things we sell. Scrolling past a card fires `service_viewed`."                                                                                                                                           |
| 1:10–1:40 | Reviews marquee, "Where we serve", financing callout, the three-step inspection → deposit → final bill band | "Trust, coverage, the monthly-payment callout, and the exact order money moves: inspection, deposit, balance."                                                                                                                |
| 1:40–2:40 | Estimate form → fill → submit                                                                               | "This posts to my own server route. It writes a `lead` event with the name, email and phone — Whop retired the separate Leads API — then fires `estimate_requested` and `lead` in the pixel."                                 |
| 2:40–3:40 | `/pay/deposit`, scroll the checkout                                                                         | "Whop's own checkout, not a form I built: the summary, the price, Apple Pay and Google Pay, card, and any financing the account activates. The page only names the plan — every price and every buyer field comes from Whop." |
| 3:40–4:20 | Whop dashboard → People / Events; then the Leads list                                                       | "The submission is here with the customer attached, and the Lead object from the same request."                                                                                                                               |
| 4:20–5:00 | Terminal: `node scripts/bill-final-balance.mjs --email … --amount 4200 --send`                              | "The deposit is taken at checkout; the balance is a Whop invoice. If the buyer has a saved method on file it can be charged instead of emailed."                                                                              |

There is no test card here: the plans exist only in production, so a live card
is required to complete a charge. Either way `/pay/thanks` only reports `status`
— it never fulfils an order; the signed webhook does.

---

## What is verified, and what is not

Verified on the live site — in a real headless Chrome, with the console and the
network captured, not inferred from the HTML:

- `/`, `/pay/inspection`, `/pay/deposit`, `/pay/flat-rate`, `/pay/thanks` → `200`;
  the thank-you page renders distinct succeeded / processing / failed copy
- Whop pixel injected (`https://t.whop.tw`), `window.whop.track` present
- All three pay routes render Whop's checkout element: a `checkout/checkout/en`
  frame whose summary reads **Vanguard Roofing Services** with the live quote, an
  **Email** field, the **Card** method with billing details, `Pay with Crypto`, and
  Whop's terms plus "Powered by Whop". The Apple Pay and Google Pay tiles appear
  when the device and the account offer them. The only console output is Whop's
  own — a `postMessage` warning from `cdn.whop.com/elements.js` and PayPal
  availability probes (`400` / `404`) it hides when the account has no PayPal
  connection; this site throws nothing
- Every money control is Whop's: the page draws no pay button, method picker, card
  field or wallet button. The only page-owned control near the form is the back
  link
- All three pay routes keep the full site header: sticky at `top: 0`, 66 px tall,
  the logo, the phone number and the `Free estimate` CTA at every width, the
  phone number from `sm` up (the footer carries it on phones), anchors pointed at
  the homepage, and `← Back to Vanguard Roofing` on the left above the card
- The three tiers are real pages: `$149` inspection, `$500` deposit and the
  `$2,500` storm flat rate (`plan_RSxoQM1BnOqMl`), each with its own short
  benefits column and no cross-sells between tiers
- Layout audit at 390 / 1440 px: no horizontal overflow, card 342 px wide at 390
  and 624 px at 1440, growing to about 1.4k px tall on the deposit checkout — the
  skeleton holds the space while the frame boots
- Light only, on one set of tokens. The theme switch was removed and the inline
  boot script in `__root.tsx` with it, so nothing reads a stored theme and no
  visitor can be stranded in one they can no longer change. The payment sheet
  stays a light island so Whop's light checkout stays readable; it carries a
  layered warm shadow
- Palette contrast measured from the shipped CSS: 18.9:1 body copy, 7.43:1 copper
  on paper, 10.1:1 secondary copy, 7.99:1 lavender pill, 7.54:1 button label,
  3.50:1 field outline — every text pair clears AAA and the outline clears the
  3:1 non-text floor (`node scripts/contrast.mjs`). The dark bands are a deep
  oxblood `oklch(0.21 0.058 27)`, not grey-black: paper on ink 17.61:1, ember on
  ink 12.12:1. The CTA gradient measures 7.86:1 at its light end and 5.40:1 at its
  dark end against the ink label, so the bright button still clears AA
- Brand mark is the supplied artwork, served from
  `/assets/logo-mark-*.png`: load verified (`natural 400 × 277`, live box
  35 × 24 at 390 px / 40 × 28 at 1440 px, locked 1.44 ratio), bare on the paper
  header and bare on the ink footer. `favicon-32.png` (32 px), `favicon.png`
  (96 px), `apple-touch-icon.png` (180 px) and `icon-512.png` carry the same mark
  on an oxblood square, all four cache-busted with `?v=20261117`
- Header is `position: sticky; top: 0; z-index: 50`, 66 px tall (65 px row plus the
  hairline border); logo, phone and `Free estimate` fit one row at 390 px with no
  horizontal overflow. Measured hero at 1440 px: headline 192 px tall (64 px / 1.0
  leading), copy 3 lines starting 16 px under it, estimate CTA top at 471 px and
  bottom at 521 px - the primary action is well inside the first screen at
  1366 × 700, and the stat card sits up beside the punchline
  (`top: -83px`, `right: 19px` at `lg`)
- Interaction states captured with `scripts/hover-shot.mjs` and read back from
  computed styles: primary CTA hover → `brightness(1.09)`, `translateY(-1px)`, a
  radial bloom that lights the **whole face** from the inside (`inset 0 0 22px
10px / 0.42` plus a bottom-centre gradient), with no outer ring and no 1 px edge
  lines; focus → copper ring 2 px + 4 px, legible on paper and ink; lavender pill
  and ghost button get the same full-face interior wash; cards lift 4 px
- The FAQ (`#faq`, after the form) holds four `<details>` answers with a `FAQPage`
  JSON-LD block, joined to the header and footer by real anchors. It opens with no
  JavaScript; the questions cover free quotes, monthly payments, the warranty and
  storm call-outs. The card is a stretched grid item: at 1440 px it measures
  508.9 px against the left column's 508.9 px — equal height by measurement, not by
  eye, with the four rows sharing the height and a licence line closing the base
- All three custom events reach `POST https://t.whop.tw/conversions`:
  `deposit_started` (with `plan_id`, `value`, `currency` on the deposit mount),
  `service_viewed` (on scroll into view, and as the inspection checkout mounts),
  `estimate_requested` (after a real submit). `checkout_completed` is wired to
  `Checkout.onComplete` and cannot fire without a completed charge
- The estimate form, driven end to end: fills, submits,
  `POST /api/whop/leads` → `201 {"ok":true,"eventId":"biz_…:qa_…","reference":"VR-969997","invoice":null,"email":"sent"}`,
  the card flips to **Estimate request sent**, and the pixel sends `lead` with the
  customer's email and phone in `user`
- The admin invoice leg is proven end to end against production: a live
  `POST /api/invoices` with `saphone196@gmail.com` returned `201`
  `{"id":"pay_cjbFqRpIG7ZH98","status":"open","collectionMethod":"send_invoice","payUrl":"https://whop.com/checkout/plan_FQZMFE3Qu8CY0","amount":149,"email":{"status":"sent"}}`.
  The draft is a real Whop `pay_…` record, the email is a real Resend send, and
  the payable link is a live Whop checkout URL. Native `issue`/`send` is attempted
  and reported in the notes, but delivery does not depend on it
- Pressing **Start a new request** on that card reopens a blank form — all five
  answers empty, the submit button back to `Build My Roof Plan`
- `POST /api/whop/webhook` rejects unsigned deliveries
- The three internal pages were opened live at 1440 and 390 px: `/admin/leads`
  (Whop people + members, `lead_…` ids from member metadata), `/admin/pixels`
  (Whop's `/events` with a 24 h window, custom names and hashes preserved, plus
  the local `whop.track` mirror), and `/admin/invoices`. Each is standalone with
  no cross-links, `robots.txt` disallows `/admin`, none of the public surfaces
  links there, and every admin route sends `noindex,nofollow`. `POST /api/invoices` (and its
  `/api/admin/invoices` alias) was exercised against production: validation
  rejects bad input with `400`, and the real call returns `201` with
  `email.status: "sent"` even when Whop's native issue step is unavailable. The
  three dashboard apps were also fetched directly: their `/admin/*` routes each
  returned `200`, and the `invoices` app's own `POST /api/invoices` returned `201`
  with `email.status: "sent"`.
- The `/members?most_recent_actions[]=joined` read returns the account's people;
  `/events` without `from`/`to` answers `400`, which is why the admin API always
  sends a window. The brief's `GET /api/v5/company/leads` returns `404` and the
  SDK's `leads.list` (`GET /api/v1/leads`) returns `410` with Whop's own
  migration message, so `/api/leads` records that once and falls back. Whop's
  one-time invoices return `pay_…` ids plus a `checkout_link`, not the `inv_…`
  id and `collection_method` field in the brief: Whop rejects
  `collection_method` on both create and issue for one-time items, so the card
  reports the method from the action taken (charge vs send)
- The final prompt pass was checked in headless Chrome at 390 and 1440 px: the
  three headers and subtexts match the brief, the invoice button computes a
  violet gradient (`oklch(0.55 0.17 292) → oklch(0.4 0.16 288)`) with the same
  whole-face glow as the site's CTA, the balance field is a real `type="number"`
  input, and none of the admin pages overflow horizontally. A live estimate
  submission still reaches `POST /api/whop/leads` (`201`) and `window.whop.track`
  still sends `page`, `service_viewed`, `identify`, `lead` and
  `estimate_requested`.

Not verified, and why:

- **A completed charge.** The checkout element charges inside Whop's own frame
  from a card a real buyer enters, and the three plans exist only in production,
  so there is no test card to drive; headless Chrome also cannot finish 3DS or a
  wallet sheet. The session mint, the element, the return URL and the pixel
  events are verified; the charge itself is not.
- **A finished Apple Pay sheet.** Headless Chrome cannot present it; wallet
  availability is proven as far as "the Apple Pay and Google Pay tiles render when
  the device reports a wallet".
- **Financing buttons.** All providers are `eligible`, none `active` — a
  dashboard switch, not code.
- **A completed native Whop `issue`/`send`.** The admin invoice email does not
  need it and is verified, but Whop's own invoice delivery still reports
  `Complete account verification before issuing an invoice` on this account. The
  draft remains in Whop and the Resend email carries the amount and a live
  checkout link, so this is not a blocker for sending invoices.
- **Auto-charging an invoice from the admin page.** The `pm_…` field is wired to
  Whop's `/invoices/{id}/charge` with an emailed payable-link fallback, but no
  live saved payment method exists on this account, so the charge branch has not
  been exercised end to end.
- **Durable local lead history.** Whop's people/member/event records persist, but
  the small log behind the admin pages is per server instance and resets on a
  restart. Estimate leads no longer depend on it: the Whop invoice metadata is
  the shared durable record, and a live cross-app submission appeared on the main
  site and the dedicated `leads` app with the same name, phone, job and address.
- **The confirmation email and admin invoice email.** Delivered, not just
  written: `RESEND_API_KEY` is on the app, a live estimate submission returned
  `"email":"sent"` (runtime log message id `01a1f367-…`), and a live
  `POST /api/invoices` returned `"email":{"status":"sent"}`. One limit remains on
  the _account_: with the
  `onboarding@resend.dev` test sender, Resend only accepts the account owner's own
  address — a second live submission to an alias returned
  `403 You can only send testing emails to your own email address…, please verify a
domain at resend.com/domains`. A verified domain plus `ESTIMATE_FROM_EMAIL` is
  what lets real customers receive it. The signed
  `POST /api/resend/webhook` receiver is deployed for `email.delivered`,
  `email.bounced`, `email.complained` and `email.failed`; a Resend endpoint and
  `RESEND_WEBHOOK_SECRET` still have to be added in the Resend dashboard because
  the generated key is sending-only.
- **Visual judgement of Whop's frame.** Its internals are Whop's; the page around
  it was reviewed as screenshots at 390, 768 and 1440 px, and the geometry above
  is measured rather than guessed.
