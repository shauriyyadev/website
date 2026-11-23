/**
 * Whop-side reads for the admin pages, merged with the local log.
 *
 * Whop's list endpoints are tried first because they are the record of truth,
 * but every call is best-effort: a company key that cannot read leads, an API
 * version without the endpoint, or a sandbox account with no data must never
 * turn the admin page into an error screen. Whatever Whop returns is merged
 * with the events and leads this process recorded itself.
 *
 * Payload shapes are read with bracket access throughout: Whop adds fields
 * between API versions, so these rows are `Record<string, unknown>` and every
 * property is optional by definition.
 */
import { getWhopAccountId, WHOP_API_VERSION, whopApi } from "@/server/whop";
import { localEvents, localLeads, type AdminEvent, type AdminLead } from "@/server/admin-store";

type Row = Record<string, unknown>;

const str = (value: unknown): string => (typeof value === "string" ? value.trim() : "");
const obj = (value: unknown): Row =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Row) : {};
const num = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;

/** First non-empty string among several candidate keys. */
function pick(row: Row, ...keys: string[]): string {
  for (const key of keys) {
    const value = str(row[key]);
    if (value) return value;
  }
  return "";
}

function asRows(payload: unknown): Row[] {
  if (Array.isArray(payload)) return payload as Row[];
  if (payload && typeof payload === "object") {
    const record = payload as Row;
    for (const key of ["data", "items", "results", "leads", "events"]) {
      const value = record[key];
      if (Array.isArray(value)) return value as Row[];
    }
  }
  return [];
}

function moneyLabel(value: unknown, currency: unknown): string {
  const amount = num(value);
  if (amount === undefined || amount === 0) return "";
  const code = str(currency).toLowerCase() || "usd";
  return `${amount % 1 === 0 ? amount : amount.toFixed(2)} ${code}`;
}

function mapLead(raw: Row): AdminLead | null {
  const user = obj(raw["user"]);
  const meta = obj(raw["metadata"]);
  const email =
    pick(raw, "email") || pick(raw, "email_address") || pick(user, "email") || pick(meta, "email");
  const name =
    pick(raw, "display_name") || pick(raw, "name") || pick(user, "name") || pick(meta, "name");
  if (!email && !name) return null;

  return {
    // Whop stores the old lead id on the member once leads became members.
    id: pick(meta, "lead_id") || pick(raw, "id", "lead_id") || `lead_${crypto.randomUUID()}`,
    name: name || "Unnamed lead",
    email,
    phone:
      pick(raw, "phone_number") || pick(raw, "phone") || pick(user, "phone") || pick(meta, "phone"),
    service: pick(meta, "service") || pick(raw, "service") || "Not specified",
    address: pick(meta, "address") || pick(raw, "address"),
    createdAt:
      pick(raw, "joined_at") ||
      pick(raw, "most_recent_action_at") ||
      pick(raw, "created_at") ||
      new Date().toISOString(),
    source: "member",
  };
}

function pageOf(raw: Row): string {
  // Whop's `path` drops the hash while `url` keeps it, and this site is one
  // long page with hash sections — show `/…/#solutions`, not `/`.
  const url = pick(raw, "url");
  if (url) {
    try {
      const parsed = new URL(url);
      return `${parsed.pathname}${parsed.hash}`;
    } catch {
      // Fall through to the plain path.
    }
  }

  return pick(raw, "path", "page") || "/";
}

function mapEvent(raw: Row): AdminEvent | null {
  // `whop.track("service_viewed")` arrives as event_name `pixel.custom` with
  // the real name in `custom_name`; page views keep Whop's own `pixel.page` /
  // `page.store.view` names. Showing those names verbatim is what makes the
  // table comparable with the event list in the Whop dashboard.
  const name = pick(raw, "custom_name", "event_name", "name", "event");
  if (!name) return null;

  return {
    id: pick(raw, "id") || `evt_${crypto.randomUUID()}`,
    name,
    page: pageOf(raw),
    value: moneyLabel(raw["value"] ?? raw["amount"] ?? raw["total_usd_amount"], raw["currency"]),
    createdAt: pick(raw, "created_at", "event_time") || new Date().toISOString(),
  };
}

let specLeadsSupported: boolean | null = null;

/**
 * The build brief names `GET /api/v5/company/leads`, and the Whop SDK's
 * `leads.list` calls `GET /api/v1/leads`. Try both once, then remember the
 * answer: on this account v5 is 404 and v1 is 410 (with a message pointing at
 * `/members`), so repeating two dead calls on every refresh would only add lag.
 */
async function whopSpecLeads(): Promise<AdminLead[]> {
  if (specLeadsSupported === false) return [];

  const accountId = await getWhopAccountId();
  if (!accountId) return [];

  const query = `account_id=${encodeURIComponent(accountId)}&first=50`;
  const attempts = [
    () => whopApi<unknown>(`/company/leads?${query}`, { apiPrefix: "/api/v5" }),
    () => whopApi<unknown>(`/leads?${query}`),
  ];

  for (const attempt of attempts) {
    try {
      const payload = await attempt();
      specLeadsSupported = true;
      return asRows(payload).flatMap((raw) => {
        const lead = mapLead(raw);
        return lead ? [lead] : [];
      });
    } catch {
      // Try the next spelling; `/members` is the final fallback below.
    }
  }

  specLeadsSupported = false;
  return [];
}

/** People who joined without buying; their old `lead_…` id now lives in metadata. */
async function whopMembers(): Promise<AdminLead[]> {
  const accountId = await getWhopAccountId();
  if (!accountId) return [];

  try {
    const payload = await whopApi<unknown>(
      `/members?account_id=${encodeURIComponent(accountId)}&most_recent_actions[]=joined&first=50`,
    );
    return asRows(payload).flatMap((raw) => {
      const lead = mapLead(raw);
      return lead ? [lead] : [];
    });
  } catch {
    return [];
  }
}

export async function whopLeads(): Promise<AdminLead[]> {
  const [spec, members] = await Promise.all([whopSpecLeads(), whopMembers()]);
  return [...spec, ...members];
}

/**
 * Visitors Whop has identified (a name or an email attached to their person
 * record), plus joined members. Anonymous page views are skipped: they are the
 * pixels page's job, and they would bury the people who actually asked for a
 * quote. Whop's People API keeps this durable across deploys, unlike the
 * in-process log.
 */
function mapPerson(raw: Row): AdminLead | null {
  const email = pick(raw, "email");
  const name = pick(raw, "name");
  if (!email && !name) return null;

  return {
    id: pick(raw, "id") || `lead_${crypto.randomUUID()}`,
    name: name || "Unnamed visitor",
    email,
    phone: pick(raw, "phone"),
    service: obj(raw["member"])["id"] ? "Customer" : "Website visitor",
    address: "",
    createdAt: pick(raw, "first_seen_at") || pick(raw, "last_seen_at") || new Date().toISOString(),
    source: "person",
  };
}

export async function whopPeople(): Promise<AdminLead[]> {
  const accountId = await getWhopAccountId();
  if (!accountId) return [];

  try {
    const payload = await whopApi<unknown>(
      `/people?account_id=${encodeURIComponent(accountId)}&first=50`,
    );
    return asRows(payload).flatMap((raw) => {
      const person = mapPerson(raw);
      return person ? [person] : [];
    });
  } catch {
    return [];
  }
}

/**
 * Estimate invoices are the durable, account-wide lead log.
 *
 * Every public form submission creates one Whop invoice, and the invoice keeps
 * the typed name, job, phone, address and event id in metadata. Reading those
 * invoices back means the dedicated leads app sees a submission made on the
 * main site even though the two Whop apps run in separate server instances.
 * A voided invoice still counts: the homeowner did submit the request, even if
 * Whop's own invoice email could not be issued at that moment.
 */
export async function whopEstimateInvoices(): Promise<AdminLead[]> {
  const accountId = await getWhopAccountId();
  if (!accountId) return [];

  try {
    const payload = await whopApi<unknown>(
      `/invoices?account_id=${encodeURIComponent(accountId)}` +
        `&order=created_at&direction=desc&first=100`,
      { apiVersion: WHOP_API_VERSION },
    );

    return asRows(payload).flatMap((raw) => {
      const meta = obj(raw["metadata"]);
      if (pick(meta, "source") !== "vanguard-roofing/estimate-form") return [];

      const recipients = raw["recipient_emails"];
      const firstRecipient = Array.isArray(recipients) ? str(recipients[0]) : "";
      const email = pick(raw, "email_address") || firstRecipient || pick(meta, "email");
      // Whop replaces `customer_name` with the existing member's display name;
      // the form text is kept in metadata and is the one the operator typed.
      const name = pick(meta, "name") || pick(raw, "customer_name");
      if (!email && !name) return [];

      const lead: AdminLead = {
        id: pick(meta, "event_id") || pick(raw, "id") || `lead_${crypto.randomUUID()}`,
        name: name || "Unnamed lead",
        email,
        phone: pick(meta, "phone"),
        service: pick(meta, "service") || "Roof Inspection",
        address: pick(meta, "address"),
        createdAt: pick(raw, "created_at") || new Date().toISOString(),
        source: "estimate",
      };
      return [lead];
    });
  } catch {
    return [];
  }
}

export async function whopEvents(): Promise<AdminEvent[]> {
  const accountId = await getWhopAccountId();
  if (!accountId) return [];

  // `/events` rejects an account-wide query without a window, so ask for the
  // same 24 hours the page claims to show.
  const to = new Date();
  const from = new Date(to.getTime() - 24 * 3_600_000);

  try {
    const payload = await whopApi<unknown>(
      `/events?account_id=${encodeURIComponent(accountId)}` +
        `&from=${encodeURIComponent(from.toISOString())}` +
        `&to=${encodeURIComponent(to.toISOString())}&first=100`,
    );
    return asRows(payload).flatMap((raw) => {
      const event = mapEvent(raw);
      return event ? [event] : [];
    });
  } catch {
    return [];
  }
}

const newestFirst = <T extends { createdAt: string }>(a: T, b: T) =>
  Date.parse(b.createdAt) - Date.parse(a.createdAt);

const GENERIC_SERVICE = new Set(["Not specified", "Website visitor", "Customer"]);

/**
 * Form-entered rows outrank Whop's identity rows. A person record can know the
 * same email under an old display name ("Sarthak") while the invoice metadata
 * holds the name typed on the latest estimate request.
 */
const SOURCE_PRIORITY: Record<NonNullable<AdminLead["source"]>, number> = {
  estimate: 4,
  local: 3,
  member: 2,
  person: 1,
};

const leadTime = (lead: AdminLead): number => {
  const value = Date.parse(lead.createdAt);
  return Number.isFinite(value) ? value : 0;
};

const leadRank = (lead: AdminLead): number =>
  SOURCE_PRIORITY[lead.source ?? "person"] * 1_000_000_000_000 + leadTime(lead);

type LeadField = "name" | "email" | "phone" | "address" | "service";

/** Highest-priority, then newest, non-empty value for one field. */
function firstByPriority(leads: AdminLead[], field: LeadField): string {
  const ranked = [...leads].sort((a, b) => leadRank(b) - leadRank(a));
  return (
    ranked.map((lead) => lead[field]).find((value) => typeof value === "string" && value.trim()) ??
    ""
  );
}

/**
 * One row per email. The date comes from the newest record, but form-entered
 * fields win over Whop's stale person details; a real job title also wins over
 * generic labels like "Website visitor".
 */
function mergeLeadGroups(groups: AdminLead[][]): AdminLead[] {
  const grouped = new Map<string, AdminLead[]>();

  for (const lead of groups.flat()) {
    const key = lead.email.trim().toLowerCase() || lead.id;
    const bucket = grouped.get(key);
    if (bucket) bucket.push(lead);
    else grouped.set(key, [lead]);
  }

  return [...grouped.values()].map((leads) => {
    const ranked = [...leads].sort((a, b) => leadRank(b) - leadRank(a));
    const top = ranked[0]!;
    const newest = [...leads].sort((a, b) => leadTime(b) - leadTime(a))[0] ?? top;
    const realServices = ranked
      .map((lead) => lead.service)
      .filter((service) => service && !GENERIC_SERVICE.has(service));

    return {
      ...newest,
      id: newest.id || top.id,
      name: firstByPriority(leads, "name") || "Unnamed lead",
      email: newest.email || firstByPriority(leads, "email"),
      phone: firstByPriority(leads, "phone"),
      service: realServices[0] || firstByPriority(leads, "service") || "Not specified",
      address: firstByPriority(leads, "address"),
      createdAt: newest.createdAt || top.createdAt,
      ...(top.source ? { source: top.source } : {}),
    };
  });
}

/**
 * Estimate invoices first (the durable form record), then Whop people/members,
 * then this process's log. The same email is shown once with its most recent
 * details; an invoice submission still wins even when the apps are separate.
 */
export async function mergedLeads(): Promise<{ items: AdminLead[]; fromWhop: number }> {
  const [invoices, members, people] = await Promise.all([
    whopEstimateInvoices(),
    whopLeads(),
    whopPeople(),
  ]);
  const local = localLeads();
  const remoteGroups = [invoices, members, people];
  const remote = mergeLeadGroups(remoteGroups);

  return {
    items: mergeLeadGroups([...remoteGroups, local]).sort(newestFirst),
    fromWhop: remote.length,
  };
}

export async function mergedEvents(): Promise<{ items: AdminEvent[]; fromWhop: number }> {
  const remote = await whopEvents();
  const seen = new Set(remote.map((event) => `${event.name}|${event.createdAt}`));

  const local = localEvents().filter((event) => !seen.has(`${event.name}|${event.createdAt}`));
  return { items: [...remote, ...local].sort(newestFirst).slice(0, 100), fromWhop: remote.length };
}
