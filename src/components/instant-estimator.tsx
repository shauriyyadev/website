import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  Check,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { materialByKey, siteConfig } from "@/config/site.config";
import { trackEvent } from "@/lib/track";

type InstantEstimatorProps = {
  id?: string;
  /** Pre-selects a reason/material on service pages. */
  preset?: { reason?: string; material?: string };
  /** Tighter spacing for the home-page hero. */
  compact?: boolean;
  initialFootprint?: number;
};

const STEPS = ["Size", "Pitch", "Material", "Reason", "Unlock"] as const;

const money = (value: number) =>
  value.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

const roundTo = (value: number, step: number) => Math.round(value / step) * step;

/** Standard amortising payment. Used only for the "as low as" figure. */
function monthlyPayment(principal: number, apr: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0;
  const rate = apr / 100 / 12;
  if (rate === 0) return principal / months;
  return (principal * rate) / (1 - Math.pow(1 + rate, -months));
}

function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

export function InstantEstimator({
  id = "instant-estimate",
  preset,
  compact = false,
  initialFootprint,
}: InstantEstimatorProps) {
  const { calculator } = siteConfig;
  const defaultMaterial =
    (preset?.material && materialByKey(preset.material)?.key) ??
    calculator.materials[0]?.key ??
    "architectural";

  const [step, setStep] = useState(0);
  const [footprint, setFootprint] = useState(
    initialFootprint ?? calculator.defaultFootprint,
  );
  const [pitchKey, setPitchKey] = useState(calculator.pitchMultipliers[0]?.key ?? "standard");
  const [materialKey, setMaterialKey] = useState(defaultMaterial);
  const [reason, setReason] = useState(preset?.reason ?? calculator.reasons[0] ?? "Storm or hail damage");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");
  const [contact, setContact] = useState({ name: "", phone: "", address: "", zip: "" });
  const [booking, setBooking] = useState<"closed" | "open" | "sending" | "done">("closed");
  const [bookingError, setBookingError] = useState("");

  const pitch =
    calculator.pitchMultipliers.find((item) => item.key === pitchKey) ??
    calculator.pitchMultipliers[0]!;
  const material = materialByKey(materialKey) ?? calculator.materials[0]!;

  const estimate = useMemo(() => {
    const roofArea = Math.round(footprint * pitch.value);
    const materialCost = roofArea * material.basePerSqFt;
    const tearOff = roofArea * calculator.tearOffPerSqFt;
    const subtotal = materialCost + tearOff + calculator.permitFee;
    const low = roundTo(subtotal * 0.97, 50);
    const high = roundTo(subtotal * 1.12, 50);
    const monthly = monthlyPayment(low, calculator.financing.apr, calculator.financing.months);
    return { roofArea, materialCost, tearOff, permit: calculator.permitFee, low, high, monthly };
  }, [footprint, pitch.value, material.basePerSqFt, calculator]);

  const rangeLabel = `${money(estimate.low)} – ${money(estimate.high)}`;

  useEffect(() => {
    if (step === 4) {
      trackEvent("calculator_completed", "/instant-quote", rangeLabel);
    }
  }, [step, rangeLabel]);

  const canContinue = step < 4;

  function next() {
    setStep((current) => Math.min(4, current + 1));
  }
  function back() {
    setStep((current) => Math.max(0, current - 1));
  }

  async function submitEstimate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const address = String(data.get("address") ?? "").trim();
    const zip = String(data.get("zip") ?? "").trim();
    const phone = String(data.get("phone") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();

    if (!name) return setError("Please add your name.");
    if (!address) return setError("Please add the property address.");
    if (!/^\d{5}$/.test(zip)) return setError("Enter the 5-digit ZIP code.");
    if (digitsOnly(phone).length < 10) return setError("Enter a 10-digit phone number.");

    setState("sending");
    setError("");
    setContact({ name, phone, address, zip });

    const payload = {
      name,
      phone,
      email,
      address,
      zip,
      service: reason === "Metal upgrade" ? "Metal Roofing" : "Roof Replacement",
      urgency: reason === "Active leak" ? "Active leak / emergency" : "Planned",
      estimateRange: rangeLabel,
      notes: [
        `Instant estimator: ${footprint.toLocaleString("en-US")} sq ft footprint`,
        `${pitch.label} (${pitch.value.toFixed(2)}x) → ${estimate.roofArea.toLocaleString("en-US")} sq ft roof area`,
        `Material: ${material.label}`,
        `Reason: ${reason}`,
        `Planning range: ${rangeLabel}`,
        `Financing example: ${money(Math.round(estimate.monthly))}/mo for ${calculator.financing.months} months at ${calculator.financing.apr}% APR`,
      ].join(" · "),
      source: "instant-estimator",
      page: typeof window === "undefined" ? "/instant-quote" : window.location.pathname,
      estimator: {
        footprint,
        pitch: pitch.key,
        pitchMultiplier: pitch.value,
        material: material.key,
        materialLabel: material.label,
        roofArea: estimate.roofArea,
        reason,
        low: estimate.low,
        high: estimate.high,
        monthly: Math.round(estimate.monthly),
      },
    };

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
      if (!response.ok) throw new Error(body.error ?? "We couldn't save that just now.");
      setReference(body.reference ?? "");
      setState("done");
      setStep(4);
      trackEvent("estimate_requested", payload.page, rangeLabel);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong.");
      setState("error");
    }
  }

  async function submitBooking(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (booking === "sending") return;
    const data = new FormData(event.currentTarget);
    setBooking("sending");
    setBookingError("");

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: contact.name,
          phone: contact.phone,
          address: contact.address,
          zip: contact.zip,
          email: "",
          service: "Roof Inspection",
          urgency: "Planned",
          estimateRange: rangeLabel,
          notes: `Inspection requested: ${String(data.get("day") ?? "")}, ${String(
            data.get("window") ?? "",
          )} window. Estimate ref ${reference || "pending"}.`,
          source: "estimator-booking",
          page: typeof window === "undefined" ? "/instant-quote" : window.location.pathname,
        }),
      });
      if (!response.ok) throw new Error("Could not book that window.");
      setBooking("done");
    } catch (cause) {
      setBookingError(cause instanceof Error ? cause.message : "Something went wrong.");
      setBooking("open");
    }
  }

  const nextDays = ["Tomorrow", "This Friday", "Next Monday", "Next Tuesday", "Next Saturday"];

  return (
    <div
      id={id}
      className={`scroll-mt-24 rounded-xl border border-border bg-card text-foreground shadow-[0_28px_70px_-46px_oklch(0.215_0.027_255/55%)] ${
        compact ? "p-4 sm:p-5" : "p-5 sm:p-7"
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[0.625rem] font-extrabold uppercase tracking-[0.15em] text-copper">
            Instant roof estimator
          </p>
          <h2
            className={`mt-1.5 font-display font-extrabold leading-tight tracking-[-0.02em] ${
              compact ? "text-[1.1875rem]" : "text-[1.375rem]"
            }`}
          >
            {state === "done" ? "Your planning range is ready." : "A real number in under a minute."}
          </h2>
        </div>
        <span className="hidden shrink-0 items-center gap-1.5 rounded-full bg-forest-soft px-2.5 py-1 text-[0.625rem] font-bold text-forest sm:inline-flex">
          <ShieldCheck className="h-3 w-3" /> No credit check
        </span>
      </div>

      {/* Progress */}
      <ol className="mt-4 grid grid-cols-5 gap-1.5" aria-label="Estimator progress">
        {STEPS.map((label, index) => (
          <li key={label} className="min-w-0">
            <div
              className={`h-1 rounded-full transition-colors ${
                index <= step ? "bg-copper" : "bg-border"
              }`}
            />
            <p
              className={`mt-1.5 truncate text-[0.5625rem] font-bold uppercase tracking-[0.06em] ${
                index === step ? "text-copper" : "text-muted-foreground"
              }`}
            >
              {label}
            </p>
          </li>
        ))}
      </ol>

      <div className={`${compact ? "mt-4 min-h-[16rem]" : "mt-5 min-h-[18rem]"}`}>
        {/* Step 0 — property size */}
        {step === 0 ? (
          <div>
            <h3 className="font-display text-[0.9375rem] font-bold">How big is the home?</h3>
            <p className="mt-1 text-[0.75rem] leading-relaxed text-muted-foreground">
              Approximate footprint, not roof surface. We apply the pitch multiplier next.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {calculator.propertySizes.map((size) => (
                <button
                  key={size.key}
                  type="button"
                  aria-pressed={footprint === size.sqft}
                  onClick={() => setFootprint(size.sqft)}
                  className={`rounded-lg border p-3 text-left transition ${
                    footprint === size.sqft
                      ? "border-copper bg-copper-soft/60 ring-1 ring-copper/25"
                      : "border-border bg-background hover:border-copper/60"
                  }`}
                >
                  <span className="block text-[0.8125rem] font-extrabold">{size.label}</span>
                  <span className="numeral mt-0.5 block text-[0.6875rem] font-bold text-copper">
                    {size.sqft.toLocaleString("en-US")} sq ft
                  </span>
                  <span className="mt-0.5 block text-[0.625rem] leading-snug text-muted-foreground">
                    {size.copy}
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-4 flex items-baseline justify-between gap-3">
              <label htmlFor={`${id}-footprint`} className="text-[0.75rem] font-bold">
                Or set it precisely
              </label>
              <span className="numeral text-[1rem] font-extrabold text-copper">
                {footprint.toLocaleString("en-US")} sq ft
              </span>
            </div>
            <input
              id={`${id}-footprint`}
              aria-label="Approximate home footprint in square feet"
              type="range"
              min={calculator.footprintMin}
              max={calculator.footprintMax}
              step={calculator.footprintStep}
              value={footprint}
              onChange={(event) => setFootprint(Number(event.target.value))}
              className="mt-3 w-full accent-[var(--copper)]"
            />
            <div className="flex justify-between text-[0.625rem] text-muted-foreground">
              <span>{calculator.footprintMin.toLocaleString("en-US")}</span>
              <span>{calculator.footprintMax.toLocaleString("en-US")} sq ft</span>
            </div>
          </div>
        ) : null}

        {/* Step 1 — pitch */}
        {step === 1 ? (
          <div>
            <h3 className="font-display text-[0.9375rem] font-bold">How steep is the roof?</h3>
            <p className="mt-1 text-[0.75rem] leading-relaxed text-muted-foreground">
              Pitch changes the actual roof surface area. Standard adds 12%, steep adds 25%.
            </p>
            <div className="mt-4 grid gap-2.5">
              {calculator.pitchMultipliers.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  aria-pressed={pitchKey === option.key}
                  onClick={() => setPitchKey(option.key)}
                  className={`flex items-center justify-between gap-3 rounded-lg border p-3.5 text-left transition ${
                    pitchKey === option.key
                      ? "border-copper bg-copper-soft/60 ring-1 ring-copper/25"
                      : "border-border bg-background hover:border-copper/60"
                  }`}
                >
                  <span>
                    <span className="block text-[0.875rem] font-extrabold">{option.label}</span>
                    <span className="mt-0.5 block text-[0.6875rem] text-muted-foreground">
                      {option.copy}
                    </span>
                  </span>
                  <span className="numeral shrink-0 rounded bg-ink px-2 py-1 text-[0.6875rem] font-bold text-paper">
                    {option.value.toFixed(2)}x
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-3 rounded-lg bg-cream px-3 py-2 text-[0.6875rem] leading-relaxed text-muted-foreground">
              {footprint.toLocaleString("en-US")} sq ft footprint × {pitch.value.toFixed(2)} ={" "}
              <strong className="text-foreground">
                {estimate.roofArea.toLocaleString("en-US")} sq ft
              </strong>{" "}
              of roof surface.
            </p>
          </div>
        ) : null}

        {/* Step 2 — material */}
        {step === 2 ? (
          <div>
            <h3 className="font-display text-[0.9375rem] font-bold">Pick a roof system.</h3>
            <p className="mt-1 text-[0.75rem] leading-relaxed text-muted-foreground">
              Installed price per square foot of roof surface, including underlayment.
            </p>
            <div className="mt-3 grid gap-2">
              {calculator.materials.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={materialKey === item.key}
                  onClick={() => setMaterialKey(item.key)}
                  className={`rounded-lg border p-3 text-left transition ${
                    materialKey === item.key
                      ? "border-copper bg-copper-soft/60 ring-1 ring-copper/25"
                      : "border-border bg-background hover:border-copper/60"
                  }`}
                >
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="text-[0.8125rem] font-extrabold">{item.label}</span>
                    <span className="numeral shrink-0 text-[0.75rem] font-bold text-copper">
                      ${item.basePerSqFt.toFixed(2)}/sq ft
                    </span>
                  </span>
                  <span className="mt-0.5 flex flex-wrap gap-x-2 text-[0.625rem] text-muted-foreground">
                    <span>{item.lifespan}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.warranty}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.bestFor}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {/* Step 3 — reason */}
        {step === 3 ? (
          <div>
            <h3 className="font-display text-[0.9375rem] font-bold">What is driving the project?</h3>
            <p className="mt-1 text-[0.75rem] leading-relaxed text-muted-foreground">
              This shapes the crew we send and whether we start with an insurance conversation.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {calculator.reasons.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={reason === option}
                  onClick={() => setReason(option)}
                  className={`rounded-full border px-3 py-2 text-[0.75rem] font-bold transition ${
                    reason === option
                      ? "border-copper bg-copper text-primary-foreground"
                      : "border-border bg-background text-foreground/80 hover:border-copper/60"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
            <div className="mt-4 rounded-lg border border-border/80 bg-cream p-3.5">
              <p className="text-[0.625rem] font-extrabold uppercase tracking-[0.12em] text-copper">
                Your planning range
              </p>
              <p className="numeral mt-1 text-[1.5rem] font-extrabold leading-none">{rangeLabel}</p>
              <p className="mt-1.5 text-[0.6875rem] leading-relaxed text-muted-foreground">
                {material.shortLabel} · {pitch.label.toLowerCase()} ·{" "}
                {footprint.toLocaleString("en-US")} sq ft home. Final scope is confirmed at the free
                inspection.
              </p>
            </div>
          </div>
        ) : null}

        {/* Step 4 — unlock (blurred breakdown + contact) */}
        {step === 4 ? (
          <div>
            {state !== "done" ? (
              <>
                <div className="relative overflow-hidden rounded-lg border border-border/80 bg-cream p-4">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none select-none blur-[6px]"
                  >
                    <p className="text-[0.625rem] font-extrabold uppercase tracking-[0.12em] text-copper">
                      Itemized estimate · {material.shortLabel}
                    </p>
                    <div className="mt-2 space-y-1.5 text-[0.75rem]">
                      <div className="flex justify-between">
                        <span>Roof system ({estimate.roofArea.toLocaleString("en-US")} sq ft)</span>
                        <span className="numeral">{money(Math.round(estimate.materialCost))}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Tear-off, disposal & underlayment</span>
                        <span className="numeral">{money(Math.round(estimate.tearOff))}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Permit, inspection & cleanup</span>
                        <span className="numeral">{money(estimate.permit)}</span>
                      </div>
                      <div className="flex justify-between border-t border-border/70 pt-1.5 font-extrabold">
                        <span>Planning range</span>
                        <span className="numeral">{rangeLabel}</span>
                      </div>
                    </div>
                  </div>
                  <div className="absolute inset-0 grid place-items-center bg-cream/55">
                    <span className="inline-flex items-center gap-2 rounded-full bg-ink px-3.5 py-2 text-[0.6875rem] font-bold text-paper">
                      <Lock className="h-3.5 w-3.5 text-ember" /> Add your details to unlock
                    </span>
                  </div>
                </div>

                <form onSubmit={submitEstimate} className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  <label className="grid gap-1 text-[0.6875rem] font-bold">
                    Name
                    <input
                      required
                      name="name"
                      autoComplete="name"
                      className="field !h-10"
                      placeholder="Dale Mercer"
                    />
                  </label>
                  <label className="grid gap-1 text-[0.6875rem] font-bold">
                    Phone
                    <input
                      required
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      className="field !h-10"
                      placeholder="(214) 000-0000"
                    />
                  </label>
                  <label className="grid gap-1 text-[0.6875rem] font-bold sm:col-span-2">
                    Property address
                    <input
                      required
                      name="address"
                      autoComplete="street-address"
                      className="field !h-10"
                      placeholder="Street address"
                    />
                  </label>
                  <label className="grid gap-1 text-[0.6875rem] font-bold">
                    ZIP
                    <input
                      required
                      name="zip"
                      autoComplete="postal-code"
                      inputMode="numeric"
                      maxLength={5}
                      pattern="\d{5}"
                      className="field !h-10"
                      placeholder="75219"
                    />
                  </label>
                  <label className="grid gap-1 text-[0.6875rem] font-bold">
                    Email <span className="font-normal text-muted-foreground">(optional)</span>
                    <input
                      name="email"
                      type="email"
                      autoComplete="email"
                      className="field !h-10"
                      placeholder="you@email.com"
                    />
                  </label>

                  {error ? (
                    <p
                      role="alert"
                      className="rounded-md bg-destructive/8 px-3 py-2 text-[0.75rem] font-semibold text-destructive sm:col-span-2"
                    >
                      {error}
                    </p>
                  ) : null}

                  <button
                    type="submit"
                    disabled={state === "sending"}
                    className="btn-copper w-full !py-3 sm:col-span-2"
                  >
                    {state === "sending" ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> Unlocking…
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5" /> Unlock my itemized estimate
                      </>
                    )}
                  </button>
                  <p className="text-[0.625rem] leading-relaxed text-muted-foreground sm:col-span-2">
                    No obligation and no credit check. We use these details to send your estimate and
                    confirm the roof scope — never sold or shared.
                  </p>
                </form>
              </>
            ) : (
              <div>
                <div className="rounded-lg border border-forest/30 bg-forest-soft p-4">
                  <p className="flex items-center gap-2 text-[0.75rem] font-extrabold text-forest">
                    <Check className="h-4 w-4" strokeWidth={2.6} /> Estimate unlocked
                    {reference ? <span className="font-medium text-forest/80">· {reference}</span> : null}
                  </p>
                  <p className="numeral mt-2 text-[2rem] font-extrabold leading-none">{rangeLabel}</p>
                  <p className="mt-1 text-[0.6875rem] font-semibold text-forest/90">
                    As low as {money(Math.round(estimate.monthly))}/mo ·{" "}
                    {calculator.financing.months} months at {calculator.financing.apr}% APR
                  </p>
                </div>

                <div className="mt-3 rounded-lg border border-border/80 bg-card p-4">
                  <p className="text-[0.625rem] font-extrabold uppercase tracking-[0.12em] text-copper">
                    Itemized breakdown
                  </p>
                  <dl className="mt-2 space-y-1.5 text-[0.75rem]">
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">
                        {material.label} · {estimate.roofArea.toLocaleString("en-US")} sq ft
                      </dt>
                      <dd className="numeral font-bold">{money(Math.round(estimate.materialCost))}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Tear-off, disposal & underlayment</dt>
                      <dd className="numeral font-bold">{money(Math.round(estimate.tearOff))}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Permit, inspection & cleanup</dt>
                      <dd className="numeral font-bold">{money(estimate.permit)}</dd>
                    </div>
                    <div className="flex justify-between gap-3 border-t border-border/70 pt-1.5">
                      <dt className="font-extrabold">Planning range</dt>
                      <dd className="numeral font-extrabold">{rangeLabel}</dd>
                    </div>
                  </dl>
                  <p className="mt-2 text-[0.5625rem] leading-relaxed text-muted-foreground">
                    {calculator.financing.note} Subject to lender approval. Final price depends on
                    decking, access and inspection findings.
                  </p>
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setBooking("open")}
                    className="btn-copper !py-3 text-[0.75rem]"
                  >
                    <CalendarCheck className="h-3.5 w-3.5" /> Book my inspection
                  </button>
                  <a
                    href={`tel:${siteConfig.company.phoneHref}`}
                    className="btn-outline-copper !py-3 text-[0.75rem]"
                  >
                    Call {siteConfig.company.phoneDisplay}
                  </a>
                </div>

                {booking !== "closed" ? (
                  <div id="book" className="mt-3 scroll-mt-24 rounded-lg border border-border/80 bg-cream p-4">
                    {booking === "done" ? (
                      <p className="flex items-start gap-2 text-[0.75rem] font-semibold text-forest">
                        <Check className="mt-0.5 h-4 w-4 shrink-0" /> Inspection request received. We
                        will call to confirm the window.
                      </p>
                    ) : (
                      <form onSubmit={submitBooking} className="grid gap-2">
                        <p className="text-[0.625rem] font-extrabold uppercase tracking-[0.12em] text-copper">
                          Book a free inspection
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="grid gap-1 text-[0.625rem] font-bold">
                            Day
                            <select name="day" className="field !h-9">
                              {nextDays.map((day) => (
                                <option key={day}>{day}</option>
                              ))}
                            </select>
                          </label>
                          <label className="grid gap-1 text-[0.625rem] font-bold">
                            Window
                            <select name="window" className="field !h-9">
                              <option>Morning (8–11)</option>
                              <option>Midday (11–2)</option>
                              <option>Afternoon (2–5)</option>
                            </select>
                          </label>
                        </div>
                        <input type="hidden" name="name" value={contact.name} />
                        <input type="hidden" name="phone" value={contact.phone} />
                        <input type="hidden" name="address" value={contact.address} />
                        <input type="hidden" name="zip" value={contact.zip} />
                        <p className="text-[0.625rem] leading-relaxed text-muted-foreground">
                          We will use the name and phone from your estimate. No payment is required
                          to book.
                        </p>
                        {bookingError ? (
                          <p role="alert" className="text-[0.6875rem] font-semibold text-destructive">
                            {bookingError} Call {siteConfig.company.phoneDisplay} and we will book it
                            by hand.
                          </p>
                        ) : null}
                        <button
                          type="submit"
                          disabled={booking === "sending"}
                          className="btn-copper !py-2.5 text-[0.6875rem]"
                        >
                          {booking === "sending" ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Booking…
                            </>
                          ) : (
                            <>
                              Request this window <ArrowRight className="h-3 w-3" />
                            </>
                          )}
                        </button>
                      </form>
                    )}
                  </div>
                ) : null}

                <button
                  type="button"
                  onClick={() => {
                    setState("idle");
                    setStep(0);
                    setBooking("closed");
                  }}
                  className="link-quiet mt-3 text-[0.6875rem] font-bold text-muted-foreground"
                >
                  Start a new estimate
                </button>
              </div>
            )}
          </div>
        ) : null}
      </div>

      {canContinue ? (
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-border/70 pt-3">
          <button
            type="button"
            onClick={back}
            disabled={step === 0}
            className="inline-flex min-h-10 items-center gap-1.5 text-[0.75rem] font-bold text-muted-foreground disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>
          <div className="flex items-center gap-3">
            <span className="hidden text-[0.625rem] text-muted-foreground sm:block">
              {step === 3 ? "One step to your number" : "Live estimate"}
            </span>
            <button type="button" onClick={next} className="btn-copper !px-5 !py-2.5 text-[0.75rem]">
              {step === 3 ? (
                <>
                  <Sparkles className="h-3.5 w-3.5" /> Reveal my estimate
                </>
              ) : (
                <>
                  Next <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
