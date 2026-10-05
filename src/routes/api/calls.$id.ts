import { createFileRoute } from "@tanstack/react-router";

const api = () => import("@/lib/server/api-auth.server");

export const Route = createFileRoute("/api/calls/$id")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const { withAdmin, readJson, clean, unwrap, safeSearch } = await api();
        void readJson; void clean; void unwrap; void safeSearch;
        return withAdmin(request, async (sb) => {
          const { data: call } = await sb.from("calls").select("*").eq("id", params.id).maybeSingle();
          if (!call) return Response.json({ error: "Call not found" }, { status: 404 });
          const [transcripts, lead, followUp] = await Promise.all([
            sb.from("call_transcripts").select("*").eq("call_id", params.id).order("timestamp"),
            sb.from("leads").select("*").eq("call_id", params.id).maybeSingle(),
            sb.from("follow_ups").select("*").eq("call_id", params.id).maybeSingle(),
          ]);
          return { call, transcripts: transcripts.data ?? [], lead: lead.data, followUp: followUp.data };
        });
      },
    },
  },
});
