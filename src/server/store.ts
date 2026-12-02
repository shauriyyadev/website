/**
 * Zero-configuration local persistence.
 *
 * A single JSON file (`data/db.json` by default) is created on first write.
 * There is no database to install, no connection string and no external
 * service: copy the folder to a VPS, run the server and the CRM works.
 *
 * Writes are serialised through one promise chain so two form submissions
 * cannot overwrite each other. The file is written to a temporary path and
 * renamed, which keeps a crash from leaving half a JSON document behind.
 *
 * For a multi-instance deployment, swap this module for SQLite or Postgres;
 * every route talks to these functions rather than reading the file directly.
 */
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

export type LeadStatus = "New Lead" | "Inspection Scheduled" | "Quote Sent" | "Job Won" | "Closed";

export type Lead = {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  service: string;
  urgency: string;
  notes: string;
  estimateRange: string;
  source: string;
  page: string;
  status: LeadStatus;
  createdAt: string;
  updatedAt: string;
};

export type InvoiceLineItem = {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
};

export type InvoiceStatus = "Draft" | "Sent" | "Unpaid" | "Paid";

export type PaymentLinkKind = "online" | "financing" | "offline";

/**
 * A payment option frozen onto the invoice at creation time. Snapshotting means
 * changing `site.config.ts` later cannot silently change how an already-sent
 * invoice can be paid.
 */
export type PaymentLink = {
  key: string;
  name: string;
  kind: PaymentLinkKind;
  description: string;
  url: string;
  instructions: string;
  methods: string[];
};

export type Invoice = {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  service: string;
  lineItems: InvoiceLineItem[];
  subtotal: number;
  taxRate: number;
  tax: number;
  deposit: number;
  total: number;
  status: InvoiceStatus;
  payUrl: string;
  /** Pricing/instructions captured when the invoice was created. */
  paymentLinks?: PaymentLink[];
  dueDate: string;
  createdAt: string;
  updatedAt: string;
};

export type EventRecord = {
  id: string;
  name: string;
  page: string;
  value: string;
  createdAt: string;
};

export type Db = {
  leads: Lead[];
  invoices: Invoice[];
  events: EventRecord[];
};

export type NewLead = {
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  service?: string;
  urgency?: string;
  notes?: string;
  estimateRange?: string;
  source?: string;
  page?: string;
};

export type NewInvoice = {
  name: string;
  email: string;
  phone?: string;
  address?: string;
  service?: string;
  lineItems: Array<{ description: string; quantity: number; unitPrice: number }>;
  taxRate?: number;
  deposit?: number;
  payUrl?: string;
  paymentLinks?: PaymentLink[];
  dueDate?: string;
};

const DB_PATH = process.env["DATA_FILE"]?.trim()
  ? path.resolve(process.env["DATA_FILE"].trim())
  : path.join(process.cwd(), "data", "db.json");

const EMPTY_DB: Db = { leads: [], invoices: [], events: [] };
const MAX_EVENTS = 1000;

let queue: Promise<unknown> = Promise.resolve();

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function normaliseDb(value: unknown): Db {
  if (!isRecord(value)) return { ...EMPTY_DB };
  return {
    leads: Array.isArray(value["leads"]) ? (value["leads"] as Lead[]) : [],
    invoices: Array.isArray(value["invoices"]) ? (value["invoices"] as Invoice[]) : [],
    events: Array.isArray(value["events"]) ? (value["events"] as EventRecord[]) : [],
  };
}

async function readDb(): Promise<Db> {
  try {
    const raw = await readFile(DB_PATH, "utf8");
    return normaliseDb(JSON.parse(raw) as unknown);
  } catch (cause) {
    if ((cause as NodeJS.ErrnoException).code !== "ENOENT") {
      console.error(
        JSON.stringify({
          at: new Date().toISOString(),
          event: "store.read_failed",
          message: cause instanceof Error ? cause.message : String(cause),
        }),
      );
    }
    return { ...EMPTY_DB, leads: [], invoices: [], events: [] };
  }
}

async function writeDb(db: Db): Promise<void> {
  await mkdir(path.dirname(DB_PATH), { recursive: true });
  const temp = `${DB_PATH}.${process.pid}.tmp`;
  await writeFile(temp, `${JSON.stringify(db, null, 2)}\n`, "utf8");
  await rename(temp, DB_PATH);
}

/** Read-after-write safe: waits for every queued mutation first. */
async function withDb<T>(mutator: (db: Db) => T): Promise<T> {
  const run = queue.then(async () => {
    const db = await readDb();
    const result = mutator(db);
    await writeDb(db);
    return result;
  });

  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function snapshot(): Promise<Db> {
  await queue;
  return readDb();
}

const clean = (value: unknown, max: number): string =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const id = (prefix: string): string =>
  `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;

function nextInvoiceId(db: Db): string {
  const year = new Date().getFullYear();
  const prefix = `INV-${year}-`;
  const highest = db.invoices.reduce((max, invoice) => {
    if (!invoice.id.startsWith(prefix)) return max;
    const numeric = Number(invoice.id.slice(prefix.length));
    return Number.isFinite(numeric) ? Math.max(max, numeric) : max;
  }, 1000);
  return `${prefix}${highest + 1}`;
}

export function createLead(input: NewLead): Promise<Lead> {
  return withDb((db) => {
    const now = new Date().toISOString();
    const lead: Lead = {
      id: id("lead"),
      name: clean(input.name, 120) || "Unnamed homeowner",
      phone: clean(input.phone, 40),
      email: clean(input.email, 200),
      address: clean(input.address, 300),
      service: clean(input.service, 120) || "Roof Inspection",
      urgency: clean(input.urgency, 60) || "Planned",
      notes: clean(input.notes, 2000),
      estimateRange: clean(input.estimateRange, 80),
      source: clean(input.source, 40) || "website",
      page: clean(input.page, 200) || "/",
      status: "New Lead",
      createdAt: now,
      updatedAt: now,
    };

    db.leads.unshift(lead);
    return lead;
  });
}

export async function listLeads(): Promise<Lead[]> {
  const db = await snapshot();
  return [...db.leads];
}

export async function getLead(leadId: string): Promise<Lead | undefined> {
  const db = await snapshot();
  return db.leads.find((lead) => lead.id === leadId);
}

export function updateLead(
  leadId: string,
  patch: { status?: LeadStatus },
): Promise<Lead | undefined> {
  return withDb((db) => {
    const lead = db.leads.find((item) => item.id === leadId);
    if (!lead) return undefined;
    if (patch.status) lead.status = patch.status;
    lead.updatedAt = new Date().toISOString();
    return lead;
  });
}

export function createEvent(name: string, page: string, value: string): Promise<EventRecord> {
  return withDb((db) => {
    const event: EventRecord = {
      id: id("evt"),
      name: clean(name, 80) || "unknown",
      page: clean(page, 200) || "/",
      value: clean(value, 120),
      createdAt: new Date().toISOString(),
    };
    db.events.unshift(event);
    db.events.length = Math.min(db.events.length, MAX_EVENTS);
    return event;
  });
}

export async function listEvents(): Promise<EventRecord[]> {
  const db = await snapshot();
  return [...db.events];
}

export function recordInvoiceEvent(
  name: "invoice_created" | "invoice_paid",
  invoice: { id: string; total: number },
): Promise<EventRecord> {
  return createEvent(
    name,
    "/admin/invoices",
    `$${invoice.total.toLocaleString("en-US")} · ${invoice.id}`,
  );
}

export function createInvoice(input: NewInvoice): Promise<Invoice> {
  return withDb((db) => {
    const now = new Date().toISOString();
    const lineItems: InvoiceLineItem[] = input.lineItems
      .map((item) => ({
        id: id("line"),
        description: clean(item.description, 240) || "Roofing work",
        quantity: Math.max(0, Math.min(999, Number(item.quantity) || 0)),
        unitPrice: Math.max(0, Math.round((Number(item.unitPrice) || 0) * 100) / 100),
      }))
      .filter((item) => item.quantity > 0);

    const subtotal =
      Math.round(lineItems.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0) * 100) /
      100;
    const taxRate = Math.max(0, Math.min(50, Number(input.taxRate) || 0));
    const tax = Math.round(subtotal * (taxRate / 100) * 100) / 100;
    const deposit = Math.max(0, Math.round((Number(input.deposit) || 0) * 100) / 100);
    const total = Math.max(0, Math.round((subtotal + tax - deposit) * 100) / 100);
    const dueDate =
      clean(input.dueDate, 40) || new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10);

    const paymentLinks: PaymentLink[] = (input.paymentLinks ?? [])
      .map((link) => ({
        key: clean(link.key, 40) || "custom",
        name: clean(link.name, 80) || "Pay online",
        kind: link.kind,
        description: clean(link.description, 200),
        url: clean(link.url, 1000),
        instructions: clean(link.instructions, 500),
        methods: Array.isArray(link.methods)
          ? link.methods
              .map((method) => clean(method, 80))
              .filter(Boolean)
              .slice(0, 8)
          : [],
      }))
      .filter((link) => link.url || link.instructions);

    const invoice: Invoice = {
      id: nextInvoiceId(db),
      name: clean(input.name, 120) || "Customer",
      email: clean(input.email, 200),
      phone: clean(input.phone, 40),
      address: clean(input.address, 300),
      service: clean(input.service, 120) || "Roofing",
      lineItems,
      subtotal,
      taxRate,
      tax,
      deposit,
      total,
      status: "Draft",
      payUrl: clean(input.payUrl, 500) || paymentLinks.find((link) => link.url)?.url || "",
      paymentLinks,
      dueDate,
      createdAt: now,
      updatedAt: now,
    };

    db.invoices.unshift(invoice);
    return invoice;
  });
}

export async function listInvoices(): Promise<Invoice[]> {
  const db = await snapshot();
  return [...db.invoices];
}

export async function getInvoice(invoiceId: string): Promise<Invoice | undefined> {
  const db = await snapshot();
  return db.invoices.find((invoice) => invoice.id === invoiceId);
}

export function markInvoiceStatus(
  invoiceId: string,
  status: InvoiceStatus,
): Promise<Invoice | undefined> {
  return withDb((db) => {
    const invoice = db.invoices.find((item) => item.id === invoiceId);
    if (!invoice) return undefined;
    invoice.status = status;
    invoice.updatedAt = new Date().toISOString();
    return invoice;
  });
}

export function markInvoiceSent(invoiceId: string): Promise<Invoice | undefined> {
  return markInvoiceStatus(invoiceId, "Sent");
}

export { DB_PATH };
