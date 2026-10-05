export default defineEventHandler(async (event) => {
  const { supabaseAdmin } = await import("../../src/integrations/supabase/client.server");
  const body = await readBody(event);

  const { data, error } = await supabaseAdmin
    .from("ai_settings")
    .upsert(body)
    .select()
    .single();

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json(data);
});
