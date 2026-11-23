import { createFileRoute } from "@tanstack/react-router";
import { recordEvent } from "@/server/admin-store";

/**
 * Local mirror of `whop.track`.
 *
 * The pixel itself is injected by Whop and is the real analytics stream; this
 * endpoint only keeps a short in-process log so `/admin/pixels` can show what
 * the page fired even when the pixel is blocked, still loading, or the page is
 * running outside Whop hosting. Fire-and-forget by design: a failed beacon must
 * never affect the visitor.
 */
export const Route = createFileRoute("/api/track")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: { name?: unknown; page?: unknown; value?: unknown };
        try {
          body = (await request.json()) as typeof body;
        } catch {
          return new Response(null, { status: 204 });
        }

        const name = typeof body.name === "string" ? body.name.trim() : "";
        if (!name) return new Response(null, { status: 204 });

        recordEvent({
          name,
          page: typeof body.page === "string" ? body.page : "/",
          value: typeof body.value === "string" ? body.value : "",
        });

        return new Response(null, { status: 204 });
      },
    },
  },
});
