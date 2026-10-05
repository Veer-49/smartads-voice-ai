import { createFileRoute } from "@tanstack/react-router";

const api = () => import("@/lib/server/api-auth.server");

export const Route = createFileRoute("/api/follow-ups")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { withAdmin, readJson, clean, unwrap, safeSearch } = await api();
        void readJson; void clean; void unwrap; void safeSearch;
        return withAdmin(request, async (sb) => {
          const status = new URL(request.url).searchParams.get("status");
          let q = sb.from("follow_ups").select("*, leads(*), calls(id, provider_call_id, start_time)").order("created_at", { ascending: false }).limit(1000);
          if (status && status !== "all") q = q.eq("status", status);
          return unwrap(await q) ?? [];
        });
      },
      POST: async ({ request }) => {
        const { withAdmin, readJson, clean, unwrap, safeSearch } = await api();
        void readJson; void clean; void unwrap; void safeSearch;
        return withAdmin(request, async (sb) => {
          const body = clean((await readJson(request)) as Record<string, unknown>) as { phone?: string };
          if (!body.phone || typeof body.phone !== "string") return Response.json({ error: "Phone is required" }, { status: 400 });
          return unwrap(await sb.from("follow_ups").insert({ ...body, phone: body.phone }).select().single());
        });
      },
    },
  },
});
