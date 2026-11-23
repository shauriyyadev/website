import { createFileRoute } from "@tanstack/react-router";
import { getWhopAccountId, whopApi, WhopNotConfiguredError } from "@/server/whop";
import { getNotifyAddress, renderEstimateEmail, sendEmail } from "@/server/email";
import { createAndSendInvoice, getEstimateInvoiceAmount } from "@/server/invoices";
import { recordLead } from "@/server/admin-store";

/**
 * Estimate requests -> Whop.
 *
 * One durable write, because Whop retired the Leads API on 2026-11-13:
 *
 *   1. **`POST /v1/events`** with `event_name: "lead"` and the customer's name,
 *      email and phone in `user`. This is the durable record for an anonymous
 *      visitor and the path Whop's own docs prescribe for a lead form on a
 *      hosted site. When the browser knows a Whop user id, it travels in the
 *      same event so Whop can attach the identity to its People record.
 *
 * The browser generates one `event_id` per real submission and sends it with the
 * request; the pixel then fires the same `lead` / `event_id` pair, which Whop
 * counts once. A retry or a refresh cannot double-count a homeowner.
 *
 * A second, independent copy is kept in `/api/admin/leads` (see the internal
 * admin pages), because an anonymous event carries no durable person id until
 * Whop has attributed it.
 *
 * The browser never holds an API key: the request is signed here, by the app's
 * own credential.
 *
 * On the way out it also creates the money document and the receipt for the
 * buyer: a Whop invoice (issued and emailed, when `ESTIMATE_INVOICE_AMOUNT` is
 * set) and a Resend confirmation carrying the same details. Both are
 * best-effort — the lead is already saved, so a mail or invoicing failure is
 * reported in the response and the logs instead of failing the submission.
 *
 * Docs: https://docs.whop.com/api-reference/events/create-an-event
 *       https://docs.whop.com/api-reference/leads/create-a-lead
 */

type LeadRequestBody = {
  name?: unknown;
  phone?: unknown;
  email?: unknown;
  address?: unknown;
  solution?: unknown;
  notes?: unknown;
  referrer?: unknown;
  eventId?: unknown;
  userId?: unknown;
};

function clean(value: unknown, max = 500): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function log(event: string, payload: Record<string, unknown>) {
  console.log(JSON.stringify({ at: new Date().toISOString(), event, ...payload }));
}

export const Route = createFileRoute("/api/whop/leads")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: LeadRequestBody;
        try {
          body = (await request.json()) as LeadRequestBody;
        } catch {
          return Response.json({ error: "Expected a JSON body." }, { status: 400 });
        }

        const name = clean(body.name, 120);
        const email = clean(body.email, 200);
        const phone = clean(body.phone, 40);
        const address = clean(body.address, 300);
        const solution = clean(body.solution, 120);
        const notes = clean(body.notes, 2000);
        const referrer = clean(body.referrer, 500);
        const eventId = clean(body.eventId, 80) || `lead_${crypto.randomUUID()}`;
        const userId = /^user_[A-Za-z0-9]+$/.test(clean(body.userId, 40))
          ? clean(body.userId, 40)
          : "";

        if (!name || !email) {
          return Response.json(
            { error: "A name and an email address are required." },
            { status: 400 },
          );
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return Response.json({ error: "That email address looks invalid." }, { status: 400 });
        }

        // Recorded before the Whop calls so `/admin/leads` still shows a request
        // whose invoicing or pixel write failed.
        recordLead({ name, email, phone, service: solution, address });

        try {
          const accountId = await getWhopAccountId();
          if (!accountId) throw new WhopNotConfiguredError(["WHOP_ACCOUNT_ID"]);

          // The durable record. `event_id` comes from the browser so the pixel
          // event and this one collapse into a single lead.
          const event = await whopApi<{ id: string }>("/events", {
            method: "POST",
            body: {
              account_id: accountId,
              event_name: "lead",
              event_id: eventId,
              action_source: "website",
              event_time: new Date().toISOString(),
              ...(referrer ? { url: referrer, referrer_url: referrer } : {}),
              user: {
                ...(userId ? { id: userId } : {}),
                name,
                email,
                ...(phone ? { phone } : {}),
              },
            },
          });

          // The Leads API was retired on 2026-11-13; a visitor who is already a
          // Whop user is identified on the event instead, and Whop maintains the
          // member record itself. `leadId` stays in the response for callers
          // written against the old two-write contract.
          const leadId: string | null = null;
          log("lead.recorded", { eventId: event.id, leadId, email, service: solution || null });

          /*
           * Two things happen after the lead is safe, both best-effort: a real
           * invoice (so the money and the request live in the same place) and a
           * confirmation email (so the buyer has the details in writing).
           * A failure in either is logged and reported, never allowed to lose
           * the lead.
           */
          const notify = await getNotifyAddress();
          const amount = await getEstimateInvoiceAmount();

          const invoice = await createAndSendInvoice({
            email,
            name,
            phone,
            address,
            eventId,
            service: solution,
            notes,
            amount,
            ...(notify ? { copyTo: notify } : {}),
          });

          const origin = new URL(request.url).origin;
          const reference = `VR-${event.id
            .replace(/[^A-Za-z0-9]/g, "")
            .slice(-6)
            .toUpperCase()}`;
          const message = renderEstimateEmail({
            name,
            email,
            phone,
            address,
            service: solution,
            notes,
            reference,
            invoice: invoice
              ? { number: invoice.number, amount: invoice.amount, due: invoice.due }
              : null,
            inspectionUrl: `${origin}/pay/inspection`,
          });

          const mail = await sendEmail({
            to: email,
            subject: message.subject,
            html: message.html,
            text: message.text,
            ...(notify ? { bcc: [notify], replyTo: notify } : {}),
          });

          log("estimate.notified", {
            email,
            invoice: invoice?.id ?? null,
            emailStatus: mail.status,
            // Resend's own id, so a "did it arrive?" question can be answered in
            // the Resend dashboard without guessing which message it was.
            ...(mail.status === "sent" ? { emailId: mail.id } : {}),
            ...(mail.status === "failed" || mail.status === "skipped"
              ? { emailReason: mail.reason }
              : {}),
          });

          return Response.json(
            {
              ok: true,
              eventId: event.id,
              leadId,
              eventName: "lead",
              reference,
              invoice: invoice ? { number: invoice.number, amount: invoice.amount } : null,
              email: mail.status,
            },
            { status: 201 },
          );
        } catch (cause) {
          if (cause instanceof WhopNotConfiguredError) {
            log("lead.unconfigured", { missing: cause.missing });
            return Response.json(
              { error: "Lead capture is not configured yet.", missing: cause.missing },
              { status: 503 },
            );
          }

          const message = cause instanceof Error ? cause.message : String(cause);
          log("lead.failed", { message });
          return Response.json({ error: "The lead could not be saved." }, { status: 502 });
        }
      },
    },
  },
});
