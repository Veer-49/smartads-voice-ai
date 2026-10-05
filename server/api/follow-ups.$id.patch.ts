export default defineEventHandler(async (event) => {
  const { supabaseAdmin } = await import("../../src/integrations/supabase/client.server");
  const id = getRouterParam(event, "id");
  const body = await readBody(event);

  if (!id) {
    return Response.json({ error: "Missing id parameter" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("follow_ups")
    .update(body)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json(data);
});
