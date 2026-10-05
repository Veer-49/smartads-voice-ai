import { createFileRoute } from "@tanstack/react-router";

const api = () => import("@/lib/server/api-auth.server");

export const Route = createFileRoute("/api/phone-numbers/$id/test")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const { withAdmin, readJson, clean, unwrap, safeSearch } = await api();
        void readJson; void clean; void unwrap; void safeSearch;
        return withAdmin(request, async (sb) => {
          const { getTelephonyService } = await import("@/lib/server/services/telephony.server");
          const telephony = getTelephonyService();
          const result = await telephony.testConnection();
          const connection_status = result.ok ? "connected" : telephony.isConfigured() ? "error" : "not_connected";
          unwrap(await sb.from("phone_numbers").update({ connection_status, provider: telephony.provider, last_error: result.ok ? null : result.detail }).eq("id", params.id));
          return { ...result, connection_status };
        });
      },
    },
  },
});
