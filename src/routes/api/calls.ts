import { createFileRoute } from "@tanstack/react-router";

const api = () => import("@/lib/server/api-auth.server");

export const Route = createFileRoute("/api/calls")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { withAdmin, readJson, clean, unwrap, safeSearch } = await api();
        void readJson; void clean; void unwrap; void safeSearch;
        return withAdmin(request, async (sb) => {
          const url = new URL(request.url);
          const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
          const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit")) || 20));
          const search = safeSearch(url.searchParams.get("search") ?? "");
          const sort = url.searchParams.get("sort") === "duration" ? "duration" : "created_at";
          const ascending = url.searchParams.get("order") === "asc";
          let q = sb.from("calls").select("*, leads(status)", { count: "exact" }).order(sort, { ascending });
          if (search) q = q.or(`caller_phone.ilike.%${search}%,caller_name.ilike.%${search}%,provider_call_id.ilike.%${search}%`);
          for (const [param, col] of [["status","status"],["routing","routing_type"],["language","language"],["outcome","outcome"]] as const) {
            const v = url.searchParams.get(param);
            if (v && v !== "all") q = q.eq(col, v);
          }
          const from = (page - 1) * limit;
          const { data, error, count } = await q.range(from, from + limit - 1);
          if (error) throw error;
          return { data: data ?? [], total: count ?? 0, page, limit, totalPages: Math.ceil((count ?? 0) / limit) };
        });
      },
    },
  },
});
