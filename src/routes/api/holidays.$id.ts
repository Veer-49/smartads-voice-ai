import { createFileRoute } from "@tanstack/react-router";

const api = () => import("@/lib/server/api-auth.server");

export const Route = createFileRoute("/api/holidays/$id")({
  server: {
    handlers: {
      PATCH: async ({ request, params }) => {
        const { withAdmin, readJson, clean, unwrap, safeSearch } = await api();
        void readJson; void clean; void unwrap; void safeSearch;
        return withAdmin(request, async (sb) => {
          const body = clean((await readJson(request)) as Record<string, unknown>);
          return unwrap(await sb.from("holidays").update(body as never).eq("id", params.id).select().single());
        });
      },
      DELETE: async ({ request, params }) => {
        const { withAdmin, readJson, clean, unwrap, safeSearch } = await api();
        void readJson; void clean; void unwrap; void safeSearch;
        return withAdmin(request, async (sb) => {
          unwrap(await sb.from("holidays").delete().eq("id", params.id));
          return { ok: true };
        });
      },
    },
  },
});
