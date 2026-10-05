import { createFileRoute } from "@tanstack/react-router";

const api = () => import("@/lib/server/api-auth.server");

export const Route = createFileRoute("/api/phone-numbers")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { withAdmin, readJson, clean, unwrap, safeSearch } = await api();
        void readJson; void clean; void unwrap; void safeSearch;
        return withAdmin(request, async (sb) => {
          return unwrap(await sb.from("phone_numbers").select("*").order("created_at", { ascending: false })) ?? [];
        });
      },
      POST: async ({ request }) => {
        const { withAdmin, readJson, clean, unwrap, safeSearch } = await api();
        void readJson; void clean; void unwrap; void safeSearch;
        return withAdmin(request, async (sb) => {
          const body = clean((await readJson(request)) as Record<string, unknown>) as { phone_number?: string };
          if (!body.phone_number || !/^\+?[0-9 ()-]{6,20}$/.test(body.phone_number)) return Response.json({ error: "Valid phone number required" }, { status: 400 });
          // Connection status is never client-controlled.
          const { connection_status: _c, webhook_status: _w, ...rest } = body as Record<string, unknown>;
          void _c; void _w;
          return unwrap(await sb.from("phone_numbers").insert({ ...rest, phone_number: body.phone_number }).select().single());
        });
      },
    },
  },
});
