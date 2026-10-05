import { createFileRoute } from "@tanstack/react-router";

const api = () => import("@/lib/server/api-auth.server");

export const Route = createFileRoute("/api/working-hours")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { withAdmin, readJson, clean, unwrap, safeSearch } = await api();
        void readJson; void clean; void unwrap; void safeSearch;
        return withAdmin(request, async (sb) => {
          return unwrap(await sb.from("working_hours").select("*").order("day_of_week")) ?? [];
        });
      },
      PATCH: async ({ request }) => {
        const { withAdmin, readJson, clean, unwrap, safeSearch } = await api();
        void readJson; void clean; void unwrap; void safeSearch;
        return withAdmin(request, async (sb) => {
          const raw = await readJson(request);
          const rows = (Array.isArray(raw) ? raw : [raw]).map((r) => clean(r as Record<string, unknown>));
          const time = /^\d{2}:\d{2}(:\d{2})?$/;
          const out = [];
          for (const r of rows) {
            const day = Number(r["day_of_week"]);
            if (!Number.isInteger(day) || day < 0 || day > 6) return Response.json({ error: "Invalid day_of_week" }, { status: 400 });
            for (const t of ["open_time", "close_time"]) if (r[t] !== undefined && !time.test(String(r[t]))) return Response.json({ error: `Invalid ${t}` }, { status: 400 });
            if (r["open_time"] && r["close_time"] && String(r["open_time"]) >= String(r["close_time"])) return Response.json({ error: "Opening time must be before closing time" }, { status: 400 });
            out.push(unwrap(await sb.from("working_hours").update(r as never).eq("day_of_week", day).select().single()));
          }
          return Array.isArray(raw) ? out : out[0];
        });
      },
    },
  },
});
