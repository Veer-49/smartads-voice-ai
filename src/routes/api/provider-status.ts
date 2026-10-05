import { createFileRoute } from "@tanstack/react-router";

const api = () => import("@/lib/server/api-auth.server");

export const Route = createFileRoute("/api/provider-status")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { withAdmin, readJson, clean, unwrap, safeSearch } = await api();
        void readJson; void clean; void unwrap; void safeSearch;
        return withAdmin(request, async (sb) => {
          void sb;
          const { getProviderStatus } = await import("@/lib/server/provider-config.server");
          const { currentRouting } = await import("@/lib/server/call-flow.server");
          return { providers: getProviderStatus(), routing: await currentRouting() };
        });
      },
    },
  },
});
