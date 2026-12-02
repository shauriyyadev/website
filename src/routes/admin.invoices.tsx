import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clipboard,
  ExternalLink,
  FileText,
  Loader2,
  Plus,
  Printer,
  RefreshCw,
  Send,
  Trash2,
  UserRound,
} from "lucide-react";
import { AdminButton, AdminError, AdminPage } from "@/components/admin-shell";
import { configuredPaymentProviders, siteConfig } from "@/config/site.config";
import { trackEvent } from "@/lib/track";

/**
 * `/admin/invoices` — quote a job, itemise it and send it.
 *
 * Creating an invoice saves a durable record, returns a public `/invoice/:id`
 * link, emails the customer through Resend when it is configured, and files an
 * `invoice_created` event. Recent invoices can be flipped between Paid and
 * Unpaid without touching the database by hand.
 */

type InvoiceStatus = "Draft" | "Sent" | "Unpaid" | "Paid";

type InvoiceLineItem = {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
};

type Invoice = {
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
  paymentLinks?: Array<{ key: string; name: string; kind: string; url: string }>;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
};

type InvoiceResult = Invoice & {
  publicUrl: string;
  email: { status: string; detail: string; id?: string };
};

type LeadOption = {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  service: string;
};

type DraftItem = {
  key: string;
  description: string;
  quantity: string;
  unitPrice: string;
};

export const Route = createFileRoute("/admin/invoices")({
  validateSearch: (search: Record<string, unknown>) => ({
    lead: typeof search["lead"] === "string" ? search["lead"].slice(0, 80) : "",
  }),
  head: () => ({
    meta: [
      { title: `Invoices · ${siteConfig.company.name}` },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: InvoicesPage,
});

const money = (value: number) =>
  value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const emailLooksValid = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

/** Snapshot list for the picker; blank providers are already filtered out. */
const availablePaymentProviders = configuredPaymentProviders();

function defaultDueDate(): string {
  return new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10);
}

function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function statusTone(status: InvoiceStatus): string {
  if (status === "Paid")
    return "border-[oklch(0.72_0.1_155/45%)] bg-[oklch(0.96_0.035_158)] text-[oklch(0.36_0.09_158)]";
  if (status === "Unpaid")
    return "border-[oklch(0.74_0.15_28/45%)] bg-[oklch(0.97_0.03_28)] text-[oklch(0.45_0.16_28)]";
  if (status === "Sent")
    return "border-[oklch(0.75_0.11_70/45%)] bg-[oklch(0.97_0.04_80)] text-[oklch(0.43_0.1_65)]";
  return "border-border bg-secondary text-secondary-foreground";
}

function InvoicesPage() {
  const search = Route.useSearch();
  const nextKey = useRef(2);
  const appliedLead = useRef("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [service, setService] = useState("Roofing");
  const [items, setItems] = useState<DraftItem[]>([
    { key: "line-1", description: "", quantity: "1", unitPrice: "" },
  ]);
  const [taxRate, setTaxRate] = useState("0");
  const [deposit, setDeposit] = useState("0");
  const [dueDate, setDueDate] = useState("");
  const [paymentProvider, setPaymentProvider] = useState("all");
  const [payUrl, setPayUrl] = useState("");

  const [leads, setLeads] = useState<LeadOption[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [invoicesState, setInvoicesState] = useState<"loading" | "ready" | "error">("loading");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<InvoiceResult | null>(null);
  const [copied, setCopied] = useState("");
  const [busyInvoice, setBusyInvoice] = useState("");

  useEffect(() => {
    setDueDate(defaultDueDate());
  }, []);

  const loadLeads = useCallback(async () => {
    try {
      const response = await fetch("/api/leads", { cache: "no-store" });
      if (!response.ok) return;
      const body = (await response.json()) as { items?: LeadOption[] };
      setLeads((body.items ?? []).slice(0, 12));
    } catch {
      // Quick fill is a convenience; the form still works without it.
    }
  }, []);

  const loadInvoices = useCallback(async () => {
    setInvoicesState("loading");
    try {
      const response = await fetch("/api/invoices", { cache: "no-store" });
      const body = (await response.json().catch(() => ({}))) as {
        items?: Invoice[];
        error?: string;
      };
      if (!response.ok) throw new Error(body.error ?? "Could not load invoices.");
      setInvoices(body.items ?? []);
      setInvoicesState("ready");
    } catch {
      setInvoicesState("error");
    }
  }, []);

  useEffect(() => {
    void loadLeads();
    void loadInvoices();
  }, [loadLeads, loadInvoices]);

  const applyLead = useCallback((lead: LeadOption) => {
    setName(lead.name);
    setEmail(lead.email);
    setPhone(lead.phone);
    setAddress(lead.address);
    setService(lead.service);

    const match = siteConfig.services.find((item) => item.name === lead.service);
    setItems([
      {
        key: `line-${nextKey.current++}`,
        description: `${lead.service} — final balance`,
        quantity: "1",
        unitPrice: match ? String(match.startingPrice) : "",
      },
    ]);
    setResult(null);
    setError(null);
    setCopied("");
  }, []);

  useEffect(() => {
    if (!search.lead || appliedLead.current === search.lead) return;
    const lead = leads.find((item) => item.id === search.lead);
    if (!lead) return;
    appliedLead.current = search.lead;
    applyLead(lead);
  }, [search.lead, leads, applyLead]);

  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, item) => {
      const quantity = Math.max(0, Number(item.quantity) || 0);
      const unitPrice = Math.max(0, Number(item.unitPrice) || 0);
      return sum + quantity * unitPrice;
    }, 0);
    const rate = Math.max(0, Number(taxRate) || 0);
    const tax = subtotal * (rate / 100);
    const depositValue = Math.max(0, Number(deposit) || 0);
    return {
      subtotal: Math.round(subtotal * 100) / 100,
      tax: Math.round(tax * 100) / 100,
      total: Math.max(0, Math.round((subtotal + tax - depositValue) * 100) / 100),
    };
  }, [items, taxRate, deposit]);

  function updateItem(key: string, patch: Partial<DraftItem>) {
    setItems((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  }

  function addItem() {
    setItems((current) => [
      ...current,
      { key: `line-${nextKey.current++}`, description: "", quantity: "1", unitPrice: "" },
    ]);
  }

  function removeItem(key: string) {
    setItems((current) =>
      current.length === 1 ? current : current.filter((item) => item.key !== key),
    );
  }

  function resetForm() {
    setName("");
    setEmail("");
    setPhone("");
    setAddress("");
    setService("Roofing");
    setItems([{ key: `line-${nextKey.current++}`, description: "", quantity: "1", unitPrice: "" }]);
    setTaxRate("0");
    setDeposit("0");
    setDueDate(defaultDueDate());
    setPaymentProvider("all");
    setPayUrl("");
    setResult(null);
    setError(null);
    setCopied("");
    appliedLead.current = "";
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;

    setError(null);
    setResult(null);

    if (!name.trim()) {
      setError("Add the customer name.");
      return;
    }
    if (!emailLooksValid(email.trim())) {
      setError("Add a valid customer email so the invoice can be sent.");
      return;
    }

    const lineItems = items
      .map((item) => ({
        description: item.description.trim(),
        quantity: Math.max(0, Number(item.quantity) || 0),
        unitPrice: Math.max(0, Number(item.unitPrice) || 0),
      }))
      .filter((item) => item.description && item.quantity > 0);

    if (lineItems.length === 0) {
      setError("Add at least one line item with a description and quantity.");
      return;
    }

    setSending(true);

    try {
      const response = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          address: address.trim(),
          service: service.trim() || "Roofing",
          lineItems,
          taxRate: Number(taxRate) || 0,
          deposit: Number(deposit) || 0,
          dueDate,
          paymentProvider,
          payUrl: payUrl.trim(),
        }),
      });

      const body = (await response.json().catch(() => ({}))) as InvoiceResult & { error?: string };
      if (!response.ok) throw new Error(body.error ?? "The invoice could not be created.");

      setResult(body);
      trackEvent("invoice_created", "/admin/invoices", `${body.id} · ${money(body.total)}`);
      void loadInvoices();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setSending(false);
    }
  }

  async function togglePaid(invoice: Invoice) {
    if (busyInvoice) return;

    const nextStatus: InvoiceStatus = invoice.status === "Paid" ? "Unpaid" : "Paid";
    setBusyInvoice(invoice.id);
    setError(null);

    try {
      const response = await fetch(`/api/invoices/${encodeURIComponent(invoice.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        invoice?: Invoice;
        error?: string;
      };
      if (!response.ok || !body.invoice) {
        throw new Error(body.error ?? "Could not update that invoice.");
      }
      const saved = body.invoice;
      setInvoices((current) => current.map((item) => (item.id === saved.id ? saved : item)));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusyInvoice("");
    }
  }

  function publicUrlFor(id: string): string {
    const path = `/invoice/${encodeURIComponent(id)}`;
    return typeof window === "undefined" ? path : `${window.location.origin}${path}`;
  }

  async function copyLink(url: string, id: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(id);
      window.setTimeout(() => setCopied(""), 2200);
    } catch {
      window.prompt("Copy the invoice link", url);
    }
  }

  return (
    <AdminPage
      title="Invoices"
      subtitle={
        <>
          Build a fixed-price invoice, send it, and share a printable public link. Pick which
          configured payment routes travel with the invoice — cards, wallets, ACH, financing, Zelle,
          check or cash. A custom hosted link can override the selection for one customer.
        </>
      }
      actions={
        <AdminButton onClick={() => void loadInvoices()} disabled={invoicesState === "loading"}>
          {invoicesState === "loading" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          Refresh
        </AdminButton>
      }
    >
      <div className="rounded-xl border border-border/80 bg-card p-5 shadow-[0_18px_40px_-34px_oklch(0.21_0.058_27/45%)] sm:p-7">
        <form onSubmit={onSubmit} className="grid gap-5">
          <div>
            <p className="flex items-center gap-2 text-[0.625rem] font-bold uppercase tracking-[0.14em] text-copper">
              <UserRound className="h-3.5 w-3.5" /> Customer
            </p>

            {leads.length > 0 ? (
              <label className="mt-3 block">
                <span className="block text-[0.75rem] font-bold">
                  Quick fill from a recent lead
                </span>
                <select
                  value=""
                  onChange={(event) => {
                    const lead = leads.find((item) => item.id === event.target.value);
                    if (lead) applyLead(lead);
                  }}
                  className="field mt-1.5 block w-full"
                >
                  <option value="">Choose a lead…</option>
                  {leads.map((lead) => (
                    <option key={lead.id} value={lead.id}>
                      {lead.name} · {lead.email || lead.phone} · {lead.service}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1.5 text-[0.75rem] font-bold">
                Customer name
                <input
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Dale Mercer"
                  className="field"
                />
              </label>
              <label className="grid gap-1.5 text-[0.75rem] font-bold">
                Customer email
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@email.com"
                  className="field"
                />
              </label>
              <label className="grid gap-1.5 text-[0.75rem] font-bold">
                Phone
                <input
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="(555) 000-0000"
                  className="field"
                />
              </label>
              <label className="grid gap-1.5 text-[0.75rem] font-bold">
                Property address
                <input
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  placeholder="Street, city, ZIP"
                  className="field"
                />
              </label>
            </div>
          </div>

          <div className="border-t border-border/70 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-[0.625rem] font-bold uppercase tracking-[0.14em] text-copper">
                <FileText className="h-3.5 w-3.5" /> Line items
              </p>
              <AdminButton onClick={addItem}>
                <Plus className="h-3.5 w-3.5" /> Add line
              </AdminButton>
            </div>

            <div className="mt-3 space-y-2.5">
              {items.map((item, index) => (
                <div
                  key={item.key}
                  className="grid gap-2 rounded-lg border border-border/70 bg-background p-3 sm:grid-cols-[1fr_5rem_7rem_auto] sm:items-end"
                >
                  <label className="grid gap-1 text-[0.625rem] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                    Description
                    <input
                      value={item.description}
                      onChange={(event) =>
                        updateItem(item.key, { description: event.target.value })
                      }
                      placeholder={
                        index === 0 ? "Architectural shingle replacement" : "Additional work"
                      }
                      className="field !h-10 font-normal normal-case tracking-normal"
                    />
                  </label>
                  <label className="grid gap-1 text-[0.625rem] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                    Qty
                    <input
                      type="number"
                      min="0"
                      step="1"
                      inputMode="numeric"
                      value={item.quantity}
                      onChange={(event) => updateItem(item.key, { quantity: event.target.value })}
                      className="field !h-10 font-normal"
                    />
                  </label>
                  <label className="grid gap-1 text-[0.625rem] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                    Unit price
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      value={item.unitPrice}
                      onChange={(event) => updateItem(item.key, { unitPrice: event.target.value })}
                      placeholder="0.00"
                      className="field !h-10 font-normal"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => removeItem(item.key)}
                    disabled={items.length === 1}
                    aria-label="Remove line item"
                    className="grid h-10 w-10 place-items-center rounded-lg border border-border text-muted-foreground transition-colors hover:border-destructive/50 hover:text-destructive disabled:opacity-35"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 border-t border-border/70 pt-5 lg:grid-cols-[1fr_18rem]">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1.5 text-[0.75rem] font-bold">
                Job / service
                <input
                  value={service}
                  onChange={(event) => setService(event.target.value)}
                  placeholder="Roof Replacement"
                  className="field"
                />
              </label>
              <label className="grid gap-1.5 text-[0.75rem] font-bold">
                Due date
                <input
                  type="date"
                  value={dueDate}
                  onChange={(event) => setDueDate(event.target.value)}
                  className="field"
                />
              </label>
              <label className="grid gap-1.5 text-[0.75rem] font-bold">
                Tax rate (%)
                <input
                  type="number"
                  min="0"
                  max="50"
                  step="0.01"
                  inputMode="decimal"
                  value={taxRate}
                  onChange={(event) => setTaxRate(event.target.value)}
                  className="field"
                />
              </label>
              <label className="grid gap-1.5 text-[0.75rem] font-bold">
                Deposit already paid
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={deposit}
                  onChange={(event) => setDeposit(event.target.value)}
                  className="field"
                />
              </label>
              <label className="grid gap-1.5 text-[0.75rem] font-bold sm:col-span-2">
                Payment options on this invoice
                <select
                  value={paymentProvider}
                  onChange={(event) => setPaymentProvider(event.target.value)}
                  className="field"
                >
                  <option value="all">
                    All configured routes ({availablePaymentProviders.length})
                  </option>
                  <option value="none">No payment options</option>
                  {availablePaymentProviders.map((provider) => (
                    <option key={provider.key} value={provider.key}>
                      {provider.name} — {provider.kind}
                    </option>
                  ))}
                </select>
                <span className="text-[0.625rem] font-normal leading-relaxed text-muted-foreground">
                  Routes come from <code>siteConfig.payments.providers</code>. A provider appears
                  only after you add a hosted checkout link or manual instructions there.
                </span>
              </label>
              <label className="grid gap-1.5 text-[0.75rem] font-bold sm:col-span-2">
                Optional custom payment link
                <input
                  value={payUrl}
                  onChange={(event) => setPayUrl(event.target.value)}
                  placeholder="https://buy.stripe.com/… or https://checkout.square.site/…"
                  className="field"
                />
                <span className="text-[0.625rem] font-normal leading-relaxed text-muted-foreground">
                  Overrides the selected route and becomes the primary link in the invoice email.
                  Leave blank to use the configured routes. Dynamic Stripe checkout, when enabled by
                  the server, is offered on the public invoice automatically.
                </span>
              </label>
            </div>

            <div className="rounded-xl border border-copper/25 bg-copper-soft/35 p-4">
              <p className="text-[0.625rem] font-extrabold uppercase tracking-[0.13em] text-copper">
                Invoice total
              </p>
              <dl className="mt-3 space-y-1.5 text-[0.8125rem]">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Subtotal</dt>
                  <dd className="numeral font-semibold">{money(totals.subtotal)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">
                    Tax ({Math.max(0, Number(taxRate) || 0)}%)
                  </dt>
                  <dd className="numeral font-semibold">{money(totals.tax)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Deposit paid</dt>
                  <dd className="numeral font-semibold">
                    −{money(Math.max(0, Number(deposit) || 0))}
                  </dd>
                </div>
              </dl>
              <div className="mt-3 flex items-end justify-between gap-3 border-t border-copper/20 pt-3">
                <p className="text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                  Balance due
                </p>
                <p className="numeral text-[1.5rem] font-semibold leading-none">
                  {money(totals.total)}
                </p>
              </div>
            </div>
          </div>

          {error ? <AdminError>{error}</AdminError> : null}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={sending}
              className="btn-copper !py-3.5 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {sending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Creating invoice…
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" /> Create & send invoice
                </>
              )}
            </button>
            <AdminButton onClick={resetForm}>Reset form</AdminButton>
            <p className="text-[0.6875rem] leading-relaxed text-muted-foreground">
              {availablePaymentProviders.length > 0
                ? `${availablePaymentProviders.length} payment routes are configured.`
                : "No payment routes are configured yet; the invoice still works as a printable bill."}
            </p>
          </div>
        </form>
      </div>

      {result ? (
        <div className="mt-5 rounded-xl border border-copper/35 bg-card p-5 shadow-[0_18px_40px_-34px_oklch(0.21_0.058_27/45%)] sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-2 text-[0.875rem] font-bold">
                <CheckCircle2 className="h-4 w-4 text-copper" />
                Invoice {result.id} created
              </p>
              <p className="mt-1 text-[0.75rem] text-muted-foreground">
                {result.name} · due {result.dueDate} · {money(result.total)}
              </p>
            </div>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[0.625rem] font-bold ${statusTone(result.status)}`}
            >
              {result.status}
            </span>
          </div>

          <dl className="mt-4 space-y-2 text-[0.8125rem] leading-relaxed text-muted-foreground">
            <div className="flex flex-wrap gap-x-2">
              <dt className="font-bold text-foreground">Public link:</dt>
              <dd className="break-all">
                <a
                  href={result.publicUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-copper underline underline-offset-2 hover:text-copper-hover"
                >
                  {result.publicUrl}
                </a>
              </dd>
            </div>
            <div className="flex flex-wrap gap-x-2">
              <dt className="font-bold text-foreground">Email:</dt>
              <dd>{result.email.detail}</dd>
            </div>
            {result.paymentLinks?.length ? (
              <div className="flex flex-wrap gap-x-2">
                <dt className="font-bold text-foreground">Payment options:</dt>
                <dd>{result.paymentLinks.map((link) => link.name).join(", ")}</dd>
              </div>
            ) : null}
            {result.email.id ? (
              <div className="flex flex-wrap gap-x-2">
                <dt className="font-bold text-foreground">Resend ID:</dt>
                <dd className="break-all">
                  <code>{result.email.id}</code>
                </dd>
              </div>
            ) : null}
          </dl>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void copyLink(result.publicUrl, result.id)}
              className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-[0.75rem] font-bold text-paper transition-colors hover:bg-ink-2"
            >
              {copied === result.id ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Clipboard className="h-3.5 w-3.5" />
              )}
              {copied === result.id ? "Link copied" : "Copy invoice link"}
            </button>
            <a
              href={result.publicUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-[0.75rem] font-bold transition-colors hover:border-copper/50 hover:text-copper"
            >
              <Printer className="h-3.5 w-3.5" /> Open printable invoice
            </a>
            <AdminButton onClick={resetForm}>
              <Plus className="h-3.5 w-3.5" /> New invoice
            </AdminButton>
          </div>
        </div>
      ) : null}

      <div className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="display-md text-[1.25rem]">Recent invoices</h2>
          <p className="text-[0.6875rem] text-muted-foreground">
            {invoices.length} saved invoice{invoices.length === 1 ? "" : "s"} · stored in{" "}
            <code>data/db.json</code>
          </p>
        </div>

        {invoicesState === "error" ? (
          <AdminError>Could not read the invoice list. Refresh or sign in again.</AdminError>
        ) : null}

        {invoices.length === 0 && invoicesState === "ready" ? (
          <div className="mt-4 rounded-xl border border-dashed border-border bg-card px-6 py-10 text-center">
            <p className="text-sm font-bold">No invoices yet.</p>
            <p className="mx-auto mt-1.5 max-w-sm text-[0.8125rem] leading-relaxed text-muted-foreground">
              Fill the form above or open a lead and use “Create invoice”. The first invoice will be
              numbered <code>INV-{new Date().getFullYear()}-1001</code>.
            </p>
          </div>
        ) : null}

        <div className="mt-4 space-y-2.5">
          {invoices.slice(0, 12).map((invoice) => {
            const url = publicUrlFor(invoice.id);
            return (
              <div
                key={invoice.id}
                className="rounded-xl border border-border/80 bg-card p-4 sm:flex sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-mono text-[0.75rem] font-bold">{invoice.id}</p>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[0.625rem] font-bold ${statusTone(invoice.status)}`}
                    >
                      {invoice.status}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-[0.8125rem] font-semibold">{invoice.name}</p>
                  <p className="mt-0.5 text-[0.6875rem] text-muted-foreground">
                    {money(invoice.total)} · due {invoice.dueDate} · created{" "}
                    {formatWhen(invoice.createdAt)}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 sm:mt-0 sm:justify-end">
                  <button
                    type="button"
                    onClick={() => void copyLink(url, invoice.id)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-[0.6875rem] font-bold transition-colors hover:border-copper/50 hover:text-copper"
                  >
                    {copied === invoice.id ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Clipboard className="h-3 w-3" />
                    )}
                    {copied === invoice.id ? "Copied" : "Copy link"}
                  </button>
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-[0.6875rem] font-bold transition-colors hover:border-copper/50 hover:text-copper"
                  >
                    <ExternalLink className="h-3 w-3" /> View
                  </a>
                  <button
                    type="button"
                    onClick={() => void togglePaid(invoice)}
                    disabled={busyInvoice === invoice.id}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[0.6875rem] font-bold transition-colors disabled:opacity-60 ${
                      invoice.status === "Paid"
                        ? "border border-[oklch(0.72_0.1_155/45%)] bg-[oklch(0.96_0.035_158)] text-[oklch(0.36_0.09_158)]"
                        : "bg-ink text-paper hover:bg-ink-2"
                    }`}
                  >
                    {busyInvoice === invoice.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : invoice.status === "Paid" ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <Check className="h-3 w-3" />
                    )}
                    {invoice.status === "Paid" ? "Mark unpaid" : "Mark paid"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-4 text-[0.6875rem] leading-relaxed text-muted-foreground">
          Need to invoice a lead without retyping?{" "}
          <Link to="/admin/leads" className="font-bold text-copper hover:underline">
            Open Leads <ArrowRight className="inline h-3 w-3" />
          </Link>{" "}
          and use the invoice button on any card.
        </p>
      </div>
    </AdminPage>
  );
}
