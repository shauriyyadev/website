import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Loader2 } from "lucide-react";
import { AdminButton, AdminError, AdminShell } from "@/components/admin-shell";
import { trackWhenReady } from "@/lib/whop-track";

/**
 * `/admin/invoices` — bill the balance once a job is signed off.
 *
 * The form posts to `/api/invoices`, which creates the Whop draft, attempts the
 * native charge/send lifecycle, and emails the branded invoice through Resend
 * with the amount and a live checkout link. The confirmation card reflects what
 * actually happened.
 */

const JOB_TITLES = [
  "Roof Repair — Final Balance",
  "Roof Replacement — Final Balance",
  "Roof Inspection",
] as const;

type InvoiceResult = {
  id: string;
  status: string;
  collectionMethod: string;
  payUrl: string | null;
  amount: number;
  jobTitle: string;
  email: { status: string; detail: string; id?: string };
  notes: string[];
};

type LeadOption = {
  id: string;
  name: string;
  email: string;
  service: string;
};

export const Route = createFileRoute("/admin/invoices")({
  validateSearch: (search: Record<string, unknown>) => ({
    name: typeof search["name"] === "string" ? search["name"].slice(0, 120) : "",
    email: typeof search["email"] === "string" ? search["email"].slice(0, 200) : "",
  }),
  head: () => ({
    meta: [
      { title: "Making invoices · Vanguard Roofing (internal)" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: InvoicesPage,
});

function InvoicesPage() {
  const search = Route.useSearch();

  const [name, setName] = useState(search.name);
  const [email, setEmail] = useState(search.email);
  const [jobTitle, setJobTitle] = useState<string>("Roof Inspection");
  const [balance, setBalance] = useState("149");
  const [paymentMethodId, setPaymentMethodId] = useState("");

  const [leads, setLeads] = useState<LeadOption[]>([]);
  const [state, setState] = useState<"idle" | "sending">("idle");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<InvoiceResult | null>(null);

  useEffect(() => {
    let live = true;

    fetch("/api/leads")
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { items?: LeadOption[] } | null) => {
        if (live && body?.items) setLeads(body.items.slice(0, 8));
      })
      .catch(() => {});

    return () => {
      live = false;
    };
  }, []);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;

    setState("sending");
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          jobTitle,
          amount: Number(balance),
          paymentMethodId,
        }),
      });

      const body = (await response.json().catch(() => ({}))) as InvoiceResult & { error?: string };
      if (!response.ok) throw new Error(body.error ?? "Whop rejected that invoice.");

      setResult(body);
      trackWhenReady("invoice_created", {
        invoice_id: body.id,
        value: body.amount,
        currency: "usd",
      });
      if (body.status === "paid") trackWhenReady("invoice_paid", { invoice_id: body.id });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setState("idle");
    }
  }

  return (
    <AdminShell
      title="Bill final balance"
      subtitle={
        <>
          Enter a name and email to send a $149 inspection invoice; change the job and balance below
          for a final bill. Leave 'Saved payment method ID' blank to email a payable invoice through
          Resend instead of auto-charging.
        </>
      }
    >
      <div className="rounded-xl border border-border/80 bg-card p-5 shadow-[0_18px_40px_-34px_oklch(0.21_0.058_27/45%)] sm:p-7">
        <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
          {leads.length > 0 ? (
            <label className="block sm:col-span-2">
              <span className="block text-[0.75rem] font-bold text-foreground">
                Quick fill from recent leads
              </span>
              <select
                className="field mt-1.5 block w-full"
                defaultValue=""
                onChange={(event) => {
                  const lead = leads.find((item) => item.id === event.target.value);
                  if (!lead) return;
                  setName(lead.name);
                  setEmail(lead.email);
                  if (lead.service.toLowerCase().includes("inspection")) {
                    setJobTitle("Roof Inspection");
                  }
                }}
              >
                <option value="">Choose a lead…</option>
                {leads.map((lead) => (
                  <option key={lead.id} value={lead.id}>
                    {lead.name} · {lead.email}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <label className="block">
            <span className="block text-[0.75rem] font-bold text-foreground">Customer name</span>
            <input
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Dale Mercer"
              className="field mt-1.5 block w-full"
            />
          </label>

          <label className="block">
            <span className="block text-[0.75rem] font-bold text-foreground">Customer email</span>
            <input
              required
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@email.com"
              className="field mt-1.5 block w-full"
            />
          </label>

          <label className="block">
            <span className="block text-[0.75rem] font-bold text-foreground">Job title</span>
            <select
              value={jobTitle}
              onChange={(event) => setJobTitle(event.target.value)}
              className="field mt-1.5 block w-full"
            >
              {JOB_TITLES.map((title) => (
                <option key={title} value={title}>
                  {title}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-[0.75rem] font-bold text-foreground">
              Remaining balance (USD)
            </span>
            <input
              required
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={balance}
              onChange={(event) => setBalance(event.target.value.replace(/[^0-9.]/g, ""))}
              placeholder="2500"
              className="field mt-1.5 block w-full"
            />
          </label>

          <label className="block sm:col-span-2">
            <span className="block text-[0.75rem] font-bold text-foreground">
              Saved payment method ID (from <code>setup_intent.succeeded</code>)
            </span>
            <input
              value={paymentMethodId}
              onChange={(event) => setPaymentMethodId(event.target.value.trim())}
              placeholder="pm_xxxxxxx (optional)"
              className="field mt-1.5 block w-full"
            />
            <span className="mt-1.5 block text-[0.6875rem] leading-relaxed text-muted-foreground">
              Leave blank to email a payable invoice link instead of auto-charging.
            </span>
          </label>

          <button
            type="submit"
            disabled={state === "sending"}
            className="btn-copper btn-purple justify-self-start sm:col-span-2"
          >
            {state === "sending" ? (
              <>
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> Creating…
              </>
            ) : (
              "Create & send invoice"
            )}
          </button>
        </form>

        {error ? <AdminError>{error}</AdminError> : null}
      </div>

      {result ? (
        <div className="mt-5 rounded-xl border border-border/80 bg-card p-5 shadow-[0_18px_40px_-34px_oklch(0.21_0.058_27/45%)]">
          <p className="flex items-center gap-2 text-[0.875rem] font-bold text-foreground">
            <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-copper" />
            Invoice {result.id} created
          </p>
          <dl className="mt-3 space-y-1.5 text-[0.8125rem] leading-relaxed text-muted-foreground">
            <div className="flex gap-2">
              <dt className="font-bold">Status:</dt>
              <dd>{result.status}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="font-bold">Collection method:</dt>
              <dd>{result.collectionMethod}</dd>
            </div>
            <div className="flex flex-wrap gap-x-2">
              <dt className="font-bold">Pay online link:</dt>
              <dd>
                {result.payUrl ? (
                  <a
                    href={result.payUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="break-all text-copper underline underline-offset-2 hover:text-copper-hover"
                  >
                    {result.payUrl}
                  </a>
                ) : (
                  <span>
                    Not returned by the API — Whop emails the payable link separately for{" "}
                    {result.id}.
                  </span>
                )}
              </dd>
            </div>
            <div className="flex gap-2">
              <dt className="font-bold">Email:</dt>
              <dd>{result.email.detail}</dd>
            </div>
            {result.email.id ? (
              <div className="flex flex-wrap gap-2">
                <dt className="font-bold">Email ID:</dt>
                <dd className="break-all">
                  <code>{result.email.id}</code>
                </dd>
              </div>
            ) : null}
            {result.email.status === "sent" ? (
              <p className="pt-1 text-[0.6875rem] leading-relaxed text-muted-foreground/80">
                Search your inbox, Spam and Promotions for “Invoice {result.id}”. Resend accepted
                the message under the ID above; Gmail sometimes files test-sender mail away from the
                main inbox.
              </p>
            ) : null}
          </dl>
          {result.notes.length > 0 ? (
            <ul className="mt-3 space-y-1 border-t border-border/70 pt-3 text-[0.75rem] leading-relaxed text-muted-foreground">
              {result.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap gap-2">
        <AdminButton
          onClick={() => {
            setResult(null);
            setError(null);
            setJobTitle("Roof Inspection");
            setBalance("149");
            setPaymentMethodId("");
          }}
        >
          Reset form
        </AdminButton>
      </div>
    </AdminShell>
  );
}
