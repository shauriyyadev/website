import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  Loader2,
  MessageSquare,
  Phone,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { siteConfig } from "@/config/site.config";
import { trackEvent } from "@/lib/track";

type Action = { label: string; href: string; kind: "call" | "link" };
type Message = {
  id: number;
  role: "sarah" | "user";
  text: string;
  actions?: Action[];
};

const QUICK_REPLIES = [
  { key: "leak", label: "My roof is leaking", reply: "Active leak" },
  { key: "hail", label: "Hail / insurance claim", reply: "Hail or insurance" },
  { key: "cost", label: "What will it cost?", reply: "Cost question" },
  { key: "finance", label: "Financing options", reply: "Financing" },
];

const OPENING: Message = {
  id: 1,
  role: "sarah",
  text: `Hi, I'm Sarah with ${siteConfig.company.name}. I help Dallas-area homeowners sort out leaks, hail claims and real roof numbers. What's going on with your roof?`,
};

export function ChatConcierge() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([OPENING]);
  const [mode, setMode] = useState<"chat" | "contact" | "sent">("chat");
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [transcript, setTranscript] = useState<string[]>(["Sarah: opening"]);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const frame = window.setTimeout(() => inputRef.current?.focus(), 80);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(frame);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open, mode]);

  function push(next: Omit<Message, "id">) {
    setMessages((current) => [...current, { ...next, id: current.length + 1 }]);
  }

  function handleQuickReply(key: string) {
    const quick = QUICK_REPLIES.find((item) => item.key === key);
    if (!quick) return;
    push({ role: "user", text: quick.label });
    setTranscript((current) => [...current, `Visitor: ${quick.label}`]);

    const phone = siteConfig.company.phoneDisplay;
    const call: Action = {
      label: `Call ${phone}`,
      href: `tel:${siteConfig.company.phoneHref}`,
      kind: "call",
    };

    if (key === "leak") {
      push({
        role: "sarah",
        text: "Don't wait on that one. The 24/7 line reaches a real project manager, and temporary protection starts at $295 — credited toward the permanent repair. Put a bucket under the drip and stay off the roof.",
        actions: [call, { label: "Start an emergency repair", href: "/services/emergency-leak-repair", kind: "link" }],
      });
    } else if (key === "hail") {
      push({
        role: "sarah",
        text: "Hail claims are won on documentation. We photograph every slope, mark test squares and meet your adjuster on the roof so the scope matches the damage. Want the storm page or a person?",
        actions: [
          { label: "Storm & hail process", href: "/services/storm-hail-damage", kind: "link" },
          call,
        ],
      });
    } else if (key === "cost") {
      push({
        role: "sarah",
        text: "You can get a real planning range in under a minute — size, pitch, material and reason. No signup wall, and checking financing does not touch your credit score.",
        actions: [{ label: "Open instant estimate", href: "/instant-quote", kind: "link" }],
      });
    } else {
      push({
        role: "sarah",
        text: `Example payments start around $${siteConfig.calculator.financing.sampleMonthly}/mo on approved credit, and the estimator shows the term and APR before you decide. Want to see your own number?`,
        actions: [
          { label: "See my monthly range", href: "/instant-quote", kind: "link" },
          { label: "Ask about financing", href: "/#financing", kind: "link" },
        ],
      });
    }
    setTranscript((current) => [...current, `Sarah: reply to ${quick.label}`]);
  }

  function handleSend(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = input.trim();
    if (!value) return;
    push({ role: "user", text: value });
    setTranscript((current) => [...current, `Visitor: ${value}`]);
    setInput("");
    push({
      role: "sarah",
      text: "Got it. The fastest path is a quick call or the instant estimator — but if you leave a name and number I'll have a project manager reach out. No obligation.",
    });
    setMode("contact");
  }

  async function submitLead(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const phone = String(data.get("phone") ?? "").trim();
    if (!name || phone.replace(/\D/g, "").length < 10) {
      setError("Add your name and a 10-digit phone number.");
      return;
    }

    setSending(true);
    setError("");
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email: "",
          address: "",
          service: "Roof Inspection",
          urgency: "Chat inquiry",
          estimateRange: "",
          notes: `Chat concierge lead. Transcript: ${transcript.join(" | ")}`,
          source: "chat-concierge",
          page: typeof window === "undefined" ? "/" : window.location.pathname,
        }),
      });
      if (!response.ok) throw new Error("Could not send that.");
      setMode("sent");
      push({
        role: "sarah",
        text: `Thanks, ${name.split(" ")[0]}. A project manager will call you shortly. If water is actively coming in, use the 24/7 line now.`,
        actions: [
          {
            label: `Call ${siteConfig.company.phoneDisplay}`,
            href: `tel:${siteConfig.company.phoneHref}`,
            kind: "call",
          },
        ],
      });
      trackEvent("estimate_requested", "/chat-concierge", "chat lead");
    } catch {
      setError("That didn't send. Call us and we'll take it by hand.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      {!open ? (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            trackEvent("chat_opened", typeof window === "undefined" ? "/" : window.location.pathname);
          }}
          aria-haspopup="dialog"
          aria-expanded={open}
          className="fixed bottom-20 right-4 z-[60] flex items-center gap-2.5 rounded-full border border-paper/15 bg-ink py-2.5 pl-2.5 pr-4 text-left text-paper shadow-[0_18px_36px_-18px_oklch(0.2_0.03_255/70%)] transition hover:bg-ink-2 lg:bottom-6 lg:right-6"
        >
          <span className="relative grid h-9 w-9 place-items-center rounded-full bg-copper font-display text-[0.8125rem] font-extrabold text-primary-foreground">
            S
            <span
              aria-hidden="true"
              className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-ink bg-forest"
            />
          </span>
          <span className="leading-tight">
            <span className="block text-[0.75rem] font-extrabold">Ask Sarah</span>
            <span className="block text-[0.625rem] font-medium text-paper/60">
              Roofing &amp; Insurance Specialist
            </span>
          </span>
          <MessageSquare aria-hidden="true" className="ml-1 h-4 w-4 text-ember" />
        </button>
      ) : null}

      {open ? (
        <div
          role="dialog"
          aria-label="Ask Sarah — roofing and insurance chat"
          className="fixed bottom-20 right-4 z-[60] flex max-h-[min(78vh,34rem)] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-xl border border-border bg-card text-foreground shadow-[0_30px_70px_-30px_oklch(0.2_0.03_255/65%)] lg:bottom-6 lg:right-6"
        >
          <div className="flex items-center gap-3 bg-ink px-4 py-3 text-paper">
            <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full bg-copper font-display text-[0.8125rem] font-extrabold text-primary-foreground">
              S
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-ink bg-forest"
              />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[0.8125rem] font-extrabold leading-tight">Ask Sarah</p>
              <p className="text-[0.625rem] text-paper/65">Roofing &amp; Insurance Specialist</p>
            </div>
            <span className="hidden items-center gap-1 rounded-full bg-paper/10 px-2 py-1 text-[0.5625rem] font-bold uppercase tracking-[0.08em] text-paper/70 sm:inline-flex">
              <ShieldCheck className="h-3 w-3 text-forest" /> Local
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="grid h-8 w-8 place-items-center rounded-md text-paper/70 transition hover:bg-paper/10 hover:text-paper"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div ref={logRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-background px-3 py-3">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-lg px-3 py-2 text-[0.75rem] leading-[1.55] ${
                    message.role === "user"
                      ? "bg-ink text-paper"
                      : "border border-border/80 bg-card text-foreground/90"
                  }`}
                >
                  {message.text}
                  {message.actions?.length ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {message.actions.map((action) =>
                        action.kind === "call" ? (
                          <a
                            key={action.label}
                            href={action.href}
                            className="inline-flex items-center gap-1 rounded-md bg-copper px-2.5 py-1.5 text-[0.6875rem] font-extrabold text-primary-foreground"
                          >
                            <Phone className="h-3 w-3" /> {action.label}
                          </a>
                        ) : (
                          <a
                            key={action.label}
                            href={action.href}
                            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1.5 text-[0.6875rem] font-bold text-foreground transition hover:border-copper hover:text-copper"
                          >
                            {action.label} <ArrowRight className="h-3 w-3" />
                          </a>
                        ),
                      )}
                    </div>
                  ) : null}
                </div>
              </div>
            ))}

            {mode === "contact" ? (
              <form onSubmit={submitLead} className="rounded-lg border border-border/80 bg-card p-3">
                <p className="text-[0.6875rem] font-extrabold">Talk to a project manager</p>
                <p className="mt-0.5 text-[0.625rem] leading-relaxed text-muted-foreground">
                  Name and phone only. No spam, no obligation.
                </p>
                <div className="mt-2 grid gap-1.5">
                  <input
                    required
                    name="name"
                    autoComplete="name"
                    className="field !h-9 text-[0.75rem]"
                    placeholder="Your name"
                  />
                  <input
                    required
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    className="field !h-9 text-[0.75rem]"
                    placeholder="(214) 000-0000"
                  />
                </div>
                {error ? (
                  <p role="alert" className="mt-1.5 text-[0.625rem] font-semibold text-destructive">
                    {error}
                  </p>
                ) : null}
                <button
                  type="submit"
                  disabled={sending}
                  className="btn-copper mt-2 w-full !py-2 text-[0.6875rem]"
                >
                  {sending ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Sending…
                    </>
                  ) : (
                    <>
                      Request a call <Send className="h-3 w-3" />
                    </>
                  )}
                </button>
              </form>
            ) : null}

            {mode === "sent" ? (
              <p className="flex items-start gap-2 rounded-lg border border-forest/30 bg-forest-soft px-3 py-2 text-[0.6875rem] font-semibold text-forest">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Request received. A project manager
                will call shortly.
              </p>
            ) : null}
          </div>

          {mode === "chat" ? (
            <div className="border-t border-border/70 bg-card px-3 py-2.5">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_REPLIES.map((quick) => (
                  <button
                    key={quick.key}
                    type="button"
                    onClick={() => handleQuickReply(quick.key)}
                    className="rounded-full border border-border bg-background px-2.5 py-1.5 text-[0.625rem] font-bold text-foreground/80 transition hover:border-copper hover:text-copper"
                  >
                    {quick.label}
                  </button>
                ))}
              </div>
              <form onSubmit={handleSend} className="mt-2 flex items-center gap-1.5">
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  aria-label="Message Sarah"
                  className="field !h-9 flex-1 text-[0.75rem]"
                  placeholder="Type your question…"
                />
                <button
                  type="submit"
                  aria-label="Send message"
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-ink text-paper transition hover:bg-ink-2"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          ) : null}

          {mode === "contact" ? (
            <div className="border-t border-border/70 bg-card px-3 py-2">
              <a
                href={`tel:${siteConfig.company.phoneHref}`}
                className="flex items-center justify-center gap-1.5 text-[0.6875rem] font-bold text-copper"
              >
                <Phone className="h-3 w-3" /> Or call {siteConfig.company.phoneDisplay} now
              </a>
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
