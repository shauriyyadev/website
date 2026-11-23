/**
 * Internal admin data.
 *
 * The three `/admin` pages are operator tools, not customer surfaces: nothing
 * links to them, they carry `noindex`, and `public/robots.txt` keeps crawlers
 * out. They read two kinds of data:
 *
 *   1. **Whop** — leads and pixel events, fetched live with the app's own
 *      credential. Whop's lead objects need a Whop user id, which anonymous
 *      estimate requests never have, so that list is often short.
 *   2. **This process** — a small in-memory log of what the site actually sent:
 *      every `whop.track` call (mirrored by `POST /api/track`) and every estimate
 *      request that reached `/api/whop/leads`. That is the durable-enough record
 *      for a template, and it makes the admin pages useful even when the pixel
 *      is blocked or Whop has nothing to return yet.
 *
 * The store is per server instance and capped, so it never grows without bound.
 * It is deliberately not a database: swapping this module for one is the only
 * change needed to keep history across deploys.
 */

export type AdminLead = {
  id: string;
  name: string;
  email: string;
  phone: string;
  service: string;
  address: string;
  createdAt: string;
  /** Where the row came from; form-entered data outranks Whop's person name. */
  source?: "estimate" | "local" | "member" | "person";
};

export type AdminEvent = {
  id: string;
  name: string;
  page: string;
  value: string;
  createdAt: string;
};

type Store = { leads: AdminLead[]; events: AdminEvent[] };

/** Survives dev-server module reloads; per instance in production. */
const globalStore = globalThis as unknown as { __vanguardAdmin?: Store };
const store: Store = (globalStore.__vanguardAdmin ??= { leads: [], events: [] });

const MAX_LEADS = 200;
const MAX_EVENTS = 300;

/** The dashboard ignores `lead_...` strings that are not shaped like an id. */
const LEAD_ID = /\b(lead_[A-Za-z0-9]+)/;

export function recordLead(input: Omit<AdminLead, "id" | "createdAt"> & { id?: string }) {
  const id = input.id ?? `lead_${crypto.randomUUID()}`;
  const lead: AdminLead = {
    id,
    name: input.name,
    email: input.email,
    phone: input.phone,
    service: input.service || "Not specified",
    address: input.address,
    createdAt: new Date().toISOString(),
    source: "local",
  };

  store.leads.unshift(lead);
  store.leads.length = Math.min(store.leads.length, MAX_LEADS);
  return lead;
}

export function recordEvent(input: { name: string; page?: string; value?: string }) {
  const event: AdminEvent = {
    id: `evt_${crypto.randomUUID()}`,
    name: input.name.slice(0, 80),
    page: (input.page || "/").slice(0, 200),
    value: (input.value || "").slice(0, 60),
    createdAt: new Date().toISOString(),
  };

  store.events.unshift(event);
  store.events.length = Math.min(store.events.length, MAX_EVENTS);
  return event;
}

export function localLeads(): AdminLead[] {
  return [...store.leads];
}

export function localEvents(): AdminEvent[] {
  return [...store.events];
}

/** `"lead_abc123"` out of any string, so a Whop event id can seed a card. */
export function leadIdFrom(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  return LEAD_ID.exec(value)?.[1];
}
