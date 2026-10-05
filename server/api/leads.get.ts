export default defineEventHandler(async (event) => {
  const { supabaseAdmin } = await import("../../src/integrations/supabase/client.server");
  const url = new URL(event.node.req.url || "");
  const status = url.searchParams.get("status");
  const search = url.searchParams.get("search") ?? "";

  let query = supabaseAdmin
    .from("leads")
    .select("*, calls(*)")
    .order("created_at", { ascending: false });

  if (status) {
    query = query.eq("status", status);
  }

  if (search) {
    query = query.or(`name.ilike.%${search}%,phone.ilike.%${search}%,business_name.ilike.%${search}%`);
  }

  const { data, error } = await query;

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json(data ?? []);
});
