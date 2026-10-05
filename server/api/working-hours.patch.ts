export default defineEventHandler(async (event) => {
  const { supabaseAdmin } = await import("../../src/integrations/supabase/client.server");
  const body = await readBody(event);

  // Handle single update or batch update
  if (Array.isArray(body)) {
    const { data, error } = await supabaseAdmin
      .from("working_hours")
      .upsert(body)
      .select();

    if (error) {
      return Response.json({ error: error.message }, { status: 500 });
    }

    return Response.json(data);
  } else {
    const { data, error } = await supabaseAdmin
      .from("working_hours")
      .upsert(body)
      .select()
      .single();

    if (error) {
      return Response.json({ error: error.message }, { status: 500 });
    }

    return Response.json(data);
  }
});
