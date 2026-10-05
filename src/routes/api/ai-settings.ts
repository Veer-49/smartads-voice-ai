import { createFileRoute } from "@tanstack/react-router";

const api = () => import("@/lib/server/api-auth.server");

export const Route = createFileRoute("/api/ai-settings")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { withAdmin, readJson, clean, unwrap, safeSearch } = await api();
        void readJson; void clean; void unwrap; void safeSearch;
        return withAdmin(request, async (sb) => {
          return unwrap(await sb.from("ai_settings").select("*").limit(1).maybeSingle());
        });
      },
      PATCH: async ({ request }) => {
        const { withAdmin, readJson, clean, unwrap, safeSearch } = await api();
        void readJson; void clean; void unwrap; void safeSearch;
        return withAdmin(request, async (sb) => {
          const body = clean((await readJson(request)) as Record<string, unknown>);
          const current = unwrap(await sb.from("ai_settings").select("id").limit(1).maybeSingle());
          if (current) return unwrap(await sb.from("ai_settings").update(body as never).eq("id", current.id).select().single());
          return unwrap(await sb.from("ai_settings").insert(body as never).select().single());
        });
      },
    },
  },
});
