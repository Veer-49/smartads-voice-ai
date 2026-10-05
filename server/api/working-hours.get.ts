export default defineEventHandler(async () => {
  const { supabaseAdmin } = await import("../../src/integrations/supabase/client.server");

  const { data, error } = await supabaseAdmin
    .from("working_hours")
    .select("*")
    .order("day_of_week");

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json(data ?? []);
});
