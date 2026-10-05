import { createFileRoute } from "@tanstack/react-router";

const api = () => import("@/lib/server/api-auth.server");

export const Route = createFileRoute("/api/dashboard-stats")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { withAdmin, readJson, clean, unwrap, safeSearch } = await api();
        void readJson; void clean; void unwrap; void safeSearch;
        return withAdmin(request, async (sb) => {
          const { getZonedNow } = await import("@/lib/business-hours");
          const [calls, leads, followUps] = await Promise.all([
            sb.from("calls").select("routing_type,status,duration,language,outcome,created_at").limit(10000),
            sb.from("leads").select("status,created_at").limit(10000),
            sb.from("follow_ups").select("status").limit(10000),
          ]);
          const c = unwrap(calls) ?? [], l = unwrap(leads) ?? [], f = unwrap(followUps) ?? [];
          const count = <T,>(rows: T[], pred: (r: T) => boolean) => rows.filter(pred).length;
          const tally = (vals: (string | null)[]) => vals.reduce<Record<string, number>>((acc, v) => { if (v) acc[v] = (acc[v] ?? 0) + 1; return acc; }, {});
          const ended = c.filter((x) => x.duration > 0);
          const callsByDay: Record<string, number> = {};
          const leadsByDay: Record<string, number> = {};
          for (let i = 6; i >= 0; i--) { const d = getZonedNow(new Date(Date.now() - i * 86400000)).date; callsByDay[d] = 0; leadsByDay[d] = 0; }
          for (const x of c) { const d = getZonedNow(new Date(x.created_at)).date; if (d in callsByDay) callsByDay[d] = (callsByDay[d] ?? 0) + 1; }
          for (const x of l) { const d = getZonedNow(new Date(x.created_at)).date; if (d in leadsByDay) leadsByDay[d] = (leadsByDay[d] ?? 0) + 1; }
          return {
            totalCalls: c.length,
            aiCalls: count(c, (x) => x.routing_type === "ai"),
            humanCalls: count(c, (x) => x.routing_type === "human"),
            missedCalls: count(c, (x) => x.status === "missed" || x.routing_type === "voicemail"),
            totalLeads: l.length,
            newLeads: count(l, (x) => x.status === "new"),
            qualifiedLeads: count(l, (x) => x.status === "qualified"),
            convertedLeads: count(l, (x) => x.status === "converted"),
            followUps: count(f, (x) => x.status === "pending"),
            avgDuration: ended.length ? Math.round(ended.reduce((s, x) => s + x.duration, 0) / ended.length) : 0,
            languageDist: tally(c.map((x) => x.language)),
            outcomes: tally(c.map((x) => x.outcome)),
            leadStatus: tally(l.map((x) => x.status)),
            callsByDay,
            leadsByDay,
          };
        });
      },
    },
  },
});
