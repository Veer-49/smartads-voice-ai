import { handleTranscript, webhookErrorResponse } from "@/lib/server/call-flow.server";

export default defineEventHandler(async (event) => {
  try {
    const request = new Request(
      `${event.node.req.headers.host || 'localhost'}${event.node.req.url}`,
      {
        method: event.node.req.method,
        headers: event.node.req.headers as HeadersInit,
        body: event.node.req,
      }
    );
    return await handleTranscript(request);
  } catch (error) {
    return webhookErrorResponse(error);
  }
});
