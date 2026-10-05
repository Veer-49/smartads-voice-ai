export default defineEventHandler(async (event) => {
  const { supabaseAdmin } = await import("../../src/integrations/supabase/client.server");
  const url = new URL(event.node.req.url || "");
  const status = url.searchParams.get("status");

  let query = supabaseAdmin
    .from("follow_ups")
    .select("*, leads(*), calls(*)")
    .order("created_at", { ascending: false });

  if (status) {
    query = query.eq("status", status);
  }

  const { data, error } = await query;

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json(data ?? []);
});
