import { createFileRoute } from "@tanstack/react-router";

/** Telephony provider webhook — verified by HMAC signature inside the handler. */
export const Route = createFileRoute("/api/public/calls/incoming")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const flow = await import("@/lib/server/call-flow.server");
        try {
          return await flow.handleIncomingCall(request);
        } catch (error) {
          return flow.webhookErrorResponse(error);
        }
      },
    },
  },
});
