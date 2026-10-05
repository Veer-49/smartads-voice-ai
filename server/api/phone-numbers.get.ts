export default defineEventHandler(async () => {
  const { supabaseAdmin } = await import("../../src/integrations/supabase/client.server");

  const { data, error } = await supabaseAdmin
    .from("phone_numbers")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json(data ?? []);
});
