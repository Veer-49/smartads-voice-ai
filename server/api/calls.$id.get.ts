export default defineEventHandler(async (event) => {
  const { supabaseAdmin } = await import("../../src/integrations/supabase/client.server");
  const id = getRouterParam(event, "id");

  if (!id) {
    return Response.json({ error: "Missing id parameter" }, { status: 400 });
  }

  const { data: call, error: callError } = await supabaseAdmin
    .from("calls")
    .select("*")
    .eq("id", id)
    .single();

  if (callError) {
    return Response.json({ error: callError.message }, { status: 404 });
  }

  const { data: transcripts, error: transcriptError } = await supabaseAdmin
    .from("call_transcripts")
    .select("*")
    .eq("call_id", id)
    .order("timestamp", { ascending: true });

  if (transcriptError) {
    return Response.json({ error: transcriptError.message }, { status: 500 });
  }

  const { data: lead } = await supabaseAdmin
    .from("leads")
    .select("*")
    .eq("call_id", id)
    .maybeSingle();

  const { data: followUp } = await supabaseAdmin
    .from("follow_ups")
    .select("*")
    .eq("call_id", id)
    .maybeSingle();

  return Response.json({
    call,
    transcripts: transcripts ?? [],
    lead,
    followUp,
  });
});
