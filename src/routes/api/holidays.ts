import { createFileRoute } from "@tanstack/react-router";

const api = () => import("@/lib/server/api-auth.server");

export const Route = createFileRoute("/api/holidays")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { withAdmin, readJson, clean, unwrap, safeSearch } = await api();
        void readJson; void clean; void unwrap; void safeSearch;
        return withAdmin(request, async (sb) => {
          return unwrap(await sb.from("holidays").select("*").order("holiday_date")) ?? [];
        });
      },
      POST: async ({ request }) => {
        const { withAdmin, readJson, clean, unwrap, safeSearch } = await api();
        void readJson; void clean; void unwrap; void safeSearch;
        return withAdmin(request, async (sb) => {
          const body = clean((await readJson(request)) as Record<string, unknown>) as { name?: string; holiday_date?: string };
          if (!body.name || !body.holiday_date || !/^\d{4}-\d{2}-\d{2}$/.test(body.holiday_date)) return Response.json({ error: "Name and date (YYYY-MM-DD) are required" }, { status: 400 });
          return unwrap(await sb.from("holidays").insert({ ...body, name: body.name, holiday_date: body.holiday_date }).select().single());
        });
      },
    },
  },
});
