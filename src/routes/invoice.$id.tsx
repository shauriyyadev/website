import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, Check, Clipboard, Loader2, Phone, Printer } from "lucide-react";
import { BrandLockup } from "@/components/brand";
import { fullAddress, siteConfig } from "@/config/site.config";

/**
 * Public, printable invoice.
 *
 * The link contains only the invoice id, which is unguessable enough for a
 * customer-facing document and deliberately not indexed. Creating a customer
 * account just to read an invoice would add friction to the one page a homeowner
 * needs to open.
 */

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
  status: "Draft" | "Sent" | "Unpaid" | "Paid";
  payUrl: string;
  dueDate: string;
  createdAt: string;
};

export const Route = createFileRoute("/invoice/$id")({
  head: () => ({
    meta: [
      { title: `Invoice · ${siteConfig.company.name}` },
      { name: "robots", content: "noindex,nofollow" },
      { name: "description", content: `Roofing invoice from ${siteConfig.company.name}.` },
    ],
  }),
  component: InvoicePage,
});

const money = (value: number) =>
  value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

function statusLabel(status: Invoice["status"]): string {
  if (status === "Paid") return "Paid in full";
  if (status === "Unpaid") return "Payment due";
  if (status === "Sent") return "Awaiting payment";
  return "Draft";
}

function statusTone(status: Invoice["status"]): string {
  if (status === "Paid") return "border-[oklch(0.72_0.1_155/45%)] bg-[oklch(0.96_0.035_158)] text-[oklch(0.36_0.09_158)]";
  if (status === "Unpaid") return "border-[oklch(0.74_0.15_28/45%)] bg-[oklch(0.97_0.03_28)] text-[oklch(0.45_0.16_28)]";
  if (status === "Sent") return "border-[oklch(0.75_0.11_70/45%)] bg-[oklch(0.97_0.04_80)] text-[oklch(0.43_0.1_65)]";
  return "border-border bg-secondary text-secondary-foreground";
}

function InvoicePage() {
  const { id } = Route.useParams();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let live = true;

    async function load() {
      try {
        const response = await fetch(`/api/invoices/${encodeURIComponent(id)}`, {
          cache: "no-store",
        });
        const body = (await response.json().catch(() => ({}))) as {
          invoice?: Invoice;
          error?: string;
        };
        if (!live) return;
        if (response.status === 404) {
          setState("missing");
          return;
        }
        if (!response.ok || !body.invoice) {
          setState("error");
          return;
        }
        setInvoice(body.invoice);
        setState("ready");
      } catch {
        if (live) setState("error");
      }
    }

    void load();
    return () => {
      live = false;
    };
  }, [id]);

  if (state === "loading") {
    return (
      <div className="grid min-h-screen place-items-center bg-background px-4">
        <p className="flex items-center gap-2 text-[0.8125rem] font-semibold text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-copper" /> Loading invoice…
        </p>
      </div>
    );
  }

  if (state === "missing" || state === "error" || !invoice) {
    return (
      <div className="grid min-h-screen place-items-center bg-background px-4">
        <div className="max-w-sm text-center">
          <BrandLockup className="justify-center" />
          <h1 className="display-md mt-6">This invoice is not available.</h1>
          <p className="mt-2 text-[0.8125rem] leading-relaxed text-muted-foreground">
            Check the link, or call {siteConfig.company.phoneDisplay} and we will resend it.
          </p>
          <a href="/" className="btn-copper mt-6">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to the website
          </a>
        </div>
      </div>
    );
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt("Copy the invoice link", window.location.href);
    }
  }

  return (
    <div className="min-h-screen bg-cream text-foreground">
      <header className="print:hidden">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <BrandLockup />
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-2 text-[0.6875rem] font-bold transition-colors hover:border-copper/50 hover:text-copper"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Website
            </a>
            <button
              type="button"
              onClick={() => void copyLink()}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-2 text-[0.6875rem] font-bold transition-colors hover:border-copper/50 hover:text-copper"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Clipboard className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy link"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-[0.6875rem] font-bold text-paper transition-colors hover:bg-ink-2"
            >
              <Printer className="h-3.5 w-3.5" /> Print / save PDF
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pb-16 sm:px-6">
        <article className="overflow-hidden rounded-xl border border-border/80 bg-card shadow-[0_30px_80px_-58px_oklch(0.21_0.058_27/60%)] print:rounded-none print:border-0 print:shadow-none">
          <div className="flex flex-wrap items-start justify-between gap-6 border-b border-border/70 bg-background px-6 py-7 sm:px-9">
            <div>
              <BrandLockup />
              <p className="mt-4 text-[0.75rem] leading-relaxed text-muted-foreground">
                {fullAddress}
                <br />
                {siteConfig.company.phoneDisplay} · {siteConfig.company.email}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[0.625rem] font-extrabold uppercase tracking-[0.14em] text-copper">
                Invoice
              </p>
              <p className="numeral mt-1 text-[1.25rem] font-semibold">{invoice.id}</p>
              <span
                className={`mt-2 inline-flex items-center rounded-full border px-2.5 py-0.5 text-[0.625rem] font-bold ${statusTone(invoice.status)}`}
              >
                {statusLabel(invoice.status)}
              </span>
            </div>
          </div>

          <div className="grid gap-6 border-b border-border/70 px-6 py-6 sm:grid-cols-2 sm:px-9">
            <div>
              <p className="text-[0.625rem] font-extrabold uppercase tracking-[0.14em] text-muted-foreground">
                Bill to
              </p>
              <p className="mt-2 text-[0.9375rem] font-bold">{invoice.name}</p>
              {invoice.address ? (
                <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted-foreground">
                  {invoice.address}
                </p>
              ) : null}
              <p className="mt-1 text-[0.8125rem] text-muted-foreground">
                {invoice.email}
                {invoice.phone ? ` · ${invoice.phone}` : ""}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-[0.625rem] font-extrabold uppercase tracking-[0.14em] text-muted-foreground">
                Details
              </p>
              <p className="mt-2 text-[0.8125rem] text-muted-foreground">
                Due <strong className="text-foreground">{invoice.dueDate}</strong>
              </p>
              <p className="mt-1 text-[0.8125rem] text-muted-foreground">
                Work: <strong className="text-foreground">{invoice.service}</strong>
              </p>
            </div>
          </div>

          <div className="px-6 py-6 sm:px-9">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-border/80 text-[0.5625rem] font-bold uppercase tracking-[0.13em] text-muted-foreground">
                  <th scope="col" className="pb-2">
                    Description
                  </th>
                  <th scope="col" className="pb-2 text-center">
                    Qty
                  </th>
                  <th scope="col" className="pb-2 text-right">
                    Rate
                  </th>
                  <th scope="col" className="pb-2 text-right">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {invoice.lineItems.map((item) => (
                  <tr key={item.id} className="border-b border-border/60">
                    <td className="py-3 pr-3 text-[0.8125rem] leading-relaxed">{item.description}</td>
                    <td className="py-3 text-center text-[0.8125rem] text-muted-foreground">
                      {item.quantity}
                    </td>
                    <td className="numeral py-3 text-right text-[0.8125rem] text-muted-foreground">
                      {money(item.unitPrice)}
                    </td>
                    <td className="numeral py-3 text-right text-[0.8125rem] font-semibold">
                      {money(item.quantity * item.unitPrice)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="ml-auto mt-5 max-w-xs">
              <dl className="space-y-1.5 text-[0.8125rem]">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Subtotal</dt>
                  <dd className="numeral font-semibold">{money(invoice.subtotal)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Tax ({invoice.taxRate}%)</dt>
                  <dd className="numeral font-semibold">{money(invoice.tax)}</dd>
                </div>
                {invoice.deposit > 0 ? (
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Deposit paid</dt>
                    <dd className="numeral font-semibold">−{money(invoice.deposit)}</dd>
                  </div>
                ) : null}
              </dl>
              <div className="mt-3 flex items-end justify-between gap-4 border-t border-border/80 pt-3">
                <dt className="text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                  {invoice.status === "Paid" ? "Paid" : "Balance due"}
                </dt>
                <dd className="numeral text-[1.75rem] font-semibold leading-none">
                  {money(invoice.total)}
                </dd>
              </div>
            </div>

            {invoice.payUrl ? (
              <div className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border border-copper/30 bg-copper-soft/40 p-4 print:hidden">
                <div className="min-w-0">
                  <p className="text-[0.75rem] font-bold">Pay this invoice online</p>
                  <p className="mt-0.5 text-[0.6875rem] leading-relaxed text-muted-foreground">
                    Secure checkout. The amount is fixed by the contractor.
                  </p>
                </div>
                <a
                  href={invoice.payUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-copper ml-auto !py-2.5 text-[0.75rem]"
                >
                  Pay {money(invoice.total)}
                </a>
              </div>
            ) : null}

            <div className="mt-6 border-t border-border/70 pt-4 text-[0.6875rem] leading-relaxed text-muted-foreground">
              <p>
                Questions about this invoice? Call{" "}
                <a href={`tel:${siteConfig.company.phoneHref}`} className="font-bold text-copper">
                  <Phone className="mr-1 inline h-3 w-3" />
                  {siteConfig.company.phoneDisplay}
                </a>{" "}
                or email{" "}
                <a href={`mailto:${siteConfig.company.email}`} className="font-bold text-copper">
                  {siteConfig.company.email}
                </a>
                .
              </p>
              <p className="mt-2">
                {siteConfig.company.name} · License {siteConfig.company.license} ·{" "}
                {siteConfig.company.insurance} · {siteConfig.company.warranty}
              </p>
            </div>
          </div>
        </article>

        <p className="mt-4 text-center text-[0.625rem] text-muted-foreground print:hidden">
          Invoice {invoice.id} · Created{" "}
          {new Date(invoice.createdAt).toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
          })}
        </p>
      </main>
    </div>
  );
}
