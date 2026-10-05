import { createFileRoute } from "@tanstack/react-router";

/** Telephony provider webhook — verified by HMAC signature inside the handler. */
export const Route = createFileRoute("/api/public/calls/transcript")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const flow = await import("@/lib/server/call-flow.server");
        try {
          return await flow.handleTranscript(request);
        } catch (error) {
          return flow.webhookErrorResponse(error);
        }
      },
    },
  },
});
