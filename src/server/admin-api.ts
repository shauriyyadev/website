/**
 * HTTP handlers shared by the two route spellings of each admin endpoint.
 *
 * The dashboard uses `/api/leads`, `/api/pixels` and `/api/invoices` (the names
 * from the build spec); `/api/admin/*` stays as an alias so earlier bookmarks
 * and any callers already wired to it keep working. Both point here, so there
 * is one validation path and one set of Whop calls.
 */
import { createAdminInvoice } from "@/server/admin-invoices";
import { mergedEvents, mergedLeads } from "@/server/admin-data";
import { recordEvent } from "@/server/admin-store";

const NO_STORE = { "Cache-Control": "no-store" };

export async function leadsResponse(): Promise<Response> {
  const { items, fromWhop } = await mergedLeads();

  return Response.json(
    {
      checkedAt: new Date().toISOString(),
      count: items.length,
      fromWhop,
      items,
    },
    { headers: NO_STORE },
  );
}

export async function pixelsResponse(): Promise<Response> {
  const { items, fromWhop } = await mergedEvents();

  return Response.json(
    {
      checkedAt: new Date().toISOString(),
      count: items.length,
      fromWhop,
      items,
    },
    { headers: NO_STORE },
  );
}

export async function invoicesResponse(request: Request): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Expected a JSON body." }, { status: 400 });
  }

  const name = String(body["name"] ?? "").trim();
  const email = String(body["email"] ?? "").trim();
  const jobTitle = String(body["jobTitle"] ?? "").trim() || "Roof Repair — Final Balance";
  const paymentMethodId = String(body["paymentMethodId"] ?? "").trim();
  const amount = Number(body["amount"]);

  if (!name) return Response.json({ error: "Customer name is required." }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: "That email address looks invalid." }, { status: 400 });
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return Response.json(
      { error: "Remaining balance must be a dollar amount above zero." },
      { status: 400 },
    );
  }
  if (paymentMethodId && !/^pm_[A-Za-z0-9]+$/.test(paymentMethodId)) {
    return Response.json({ error: "A saved payment method id starts with pm_." }, { status: 400 });
  }

  try {
    const invoice = await createAdminInvoice({
      name,
      email,
      jobTitle,
      amount: Math.round(amount * 100) / 100,
      ...(paymentMethodId ? { paymentMethodId } : {}),
    });

    recordEvent({
      name: invoice.status === "paid" ? "invoice.paid" : "invoice.created",
      page: "/admin/invoices",
      value: `${amount} usd`,
    });

    console.log(
      JSON.stringify({
        at: new Date().toISOString(),
        event: "admin.invoice.created",
        id: invoice.id,
        amount,
        email,
        collectionMethod: invoice.collectionMethod,
        emailStatus: invoice.email.status,
        emailId: invoice.email.id,
      }),
    );

    return Response.json(invoice, { status: 201 });
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : String(cause);

    console.log(
      JSON.stringify({
        at: new Date().toISOString(),
        event: "admin.invoice.failed",
        email,
        message,
      }),
    );

    return Response.json({ error: message }, { status: 502 });
  }
}
