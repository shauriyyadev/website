import { useState } from "react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { siteConfig } from "@/config/site.config";
import { trackEvent } from "@/lib/track";

type QuoteFormProps = {
  source?: string;
  page?: string;
  initialService?: string;
  initialEstimate?: string;
  compact?: boolean;
};

export function QuoteForm({
  source = "website",
  page,
  initialService,
  initialEstimate,
  compact = false,
}: QuoteFormProps) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = {
      name: String(data.get("name") ?? ""),
      phone: String(data.get("phone") ?? ""),
      email: String(data.get("email") ?? ""),
      address: String(data.get("address") ?? ""),
      service: String(data.get("service") ?? ""),
      urgency: String(data.get("urgency") ?? "Planned"),
      estimateRange: String(data.get("estimateRange") ?? initialEstimate ?? ""),
      notes: String(data.get("notes") ?? ""),
      source,
      page: page || (typeof window === "undefined" ? "/" : window.location.pathname),
    };

    setState("sending");
    setError("");

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
        reference?: string;
      };
      if (!response.ok) throw new Error(body.error ?? "We couldn't send that just now.");

      trackEvent(
        "estimate_requested",
        payload.page,
        payload.estimateRange || payload.service || "Roof estimate",
      );
      setReference(body.reference ?? "");
      form.reset();
      setState("done");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong.");
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex h-full flex-col items-center justify-center rounded-xl border border-border/80 bg-card px-6 py-12 text-center"
      >
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-copper-soft text-copper-soft-foreground ring-1 ring-inset ring-copper/15">
          <Check className="h-5 w-5" strokeWidth={2.5} />
        </span>
        <h3 className="display-md mt-5 text-[1.25rem]">Request received</h3>
        <p className="mt-2 max-w-xs text-[0.8125rem] leading-relaxed text-muted-foreground">
          {reference ? (
            <>
              Your reference is <strong className="text-foreground">{reference}</strong>. A project
              manager will call within one business day.
            </>
          ) : (
            "A project manager will call within one business day."
          )}
        </p>
        <button
          type="button"
          onClick={() => setState("idle")}
          className="link-quiet mt-5 text-[0.8125rem] font-bold text-copper"
        >
          Send another request
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className={`grid gap-4 ${compact ? "" : "sm:grid-cols-2"}`}>
      <label className="grid gap-1.5 text-[0.75rem] font-bold">
        Your name
        <input required name="name" autoComplete="name" className="field" placeholder="Dale Mercer" />
      </label>
      <label className="grid gap-1.5 text-[0.75rem] font-bold">
        Phone
        <input
          required
          name="phone"
          type="tel"
          autoComplete="tel"
          className="field"
          placeholder="(555) 000-0000"
        />
      </label>
      <label className="grid gap-1.5 text-[0.75rem] font-bold">
        Email
        <input
          name="email"
          type="email"
          autoComplete="email"
          className="field"
          placeholder="you@email.com"
        />
      </label>
      <label className="grid gap-1.5 text-[0.75rem] font-bold">
        Property address
        <input
          name="address"
          autoComplete="street-address"
          className="field"
          placeholder="Street, city, ZIP"
        />
      </label>
      <label className="grid gap-1.5 text-[0.75rem] font-bold">
        Service needed
        <select name="service" defaultValue={initialService ?? "Roof Inspection"} className="field">
          {siteConfig.services.map((service) => (
            <option key={service.slug} value={service.name}>
              {service.name}
            </option>
          ))}
          <option value="Not sure yet">Not sure yet — help me decide</option>
        </select>
      </label>
      <label className="grid gap-1.5 text-[0.75rem] font-bold">
        Urgency
        <select name="urgency" defaultValue="Planned" className="field">
          <option>Planned</option>
          <option>Within 30 days</option>
          <option>Active leak / emergency</option>
        </select>
      </label>
      <input type="hidden" name="estimateRange" value={initialEstimate ?? ""} />
      <label className={`grid gap-1.5 text-[0.75rem] font-bold ${compact ? "" : "sm:col-span-2"}`}>
        Anything we should know?
        <textarea
          name="notes"
          rows={compact ? 2 : 3}
          className="field field-area"
          placeholder="Recent storm date, ceiling stain, target start month…"
        />
      </label>

      {state === "error" && error ? (
        <p
          role="alert"
          className="rounded-lg bg-destructive/8 px-4 py-3 text-[0.8125rem] font-semibold leading-relaxed text-destructive ring-1 ring-inset ring-destructive/20 sm:col-span-2"
        >
          {error} Call{" "}
          <a href={`tel:${siteConfig.company.phoneHref}`} className="underline">
            {siteConfig.company.phoneDisplay}
          </a>{" "}
          and we'll take it down by hand.
        </p>
      ) : null}

      <button
        type="submit"
        disabled={state === "sending"}
        className="btn-copper w-full !py-4 disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2"
      >
        {state === "sending" ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Sending…
          </>
        ) : (
          <>
            Get my free estimate <ArrowRight className="h-3.5 w-3.5" />
          </>
        )}
      </button>
      <p className="text-[0.6875rem] leading-relaxed text-muted-foreground sm:col-span-2">
        No obligation. We never sell or share your information. Emergency? Call{" "}
        <a href={`tel:${siteConfig.company.phoneHref}`} className="font-bold text-copper">
          {siteConfig.company.phoneDisplay}
        </a>
        .
      </p>
    </form>
  );
}
