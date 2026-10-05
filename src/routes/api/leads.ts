import { createFileRoute } from "@tanstack/react-router";

const api = () => import("@/lib/server/api-auth.server");

export const Route = createFileRoute("/api/leads")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { withAdmin, readJson, clean, unwrap, safeSearch } = await api();
        void readJson; void clean; void unwrap; void safeSearch;
        return withAdmin(request, async (sb) => {
          const url = new URL(request.url);
          const status = url.searchParams.get("status");
          const search = safeSearch(url.searchParams.get("search") ?? "");
          let q = sb.from("leads").select("*, calls(id, provider_call_id, start_time)").order("created_at", { ascending: false }).limit(1000);
          if (status && status !== "all") q = q.eq("status", status);
          if (search) q = q.or(`name.ilike.%${search}%,phone.ilike.%${search}%,business_name.ilike.%${search}%,location.ilike.%${search}%`);
          return unwrap(await q) ?? [];
        });
      },
      POST: async ({ request }) => {
        const { withAdmin, readJson, clean, unwrap, safeSearch } = await api();
        void readJson; void clean; void unwrap; void safeSearch;
        return withAdmin(request, async (sb) => {
          const body = clean((await readJson(request)) as Record<string, unknown>) as { phone?: string };
          if (!body.phone || typeof body.phone !== "string") return Response.json({ error: "Phone is required" }, { status: 400 });
          return unwrap(await sb.from("leads").insert({ source: "manual", ...body, phone: body.phone }).select().single());
        });
      },
    },
  },
});
