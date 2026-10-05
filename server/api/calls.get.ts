export default defineEventHandler(async (event) => {
  const { supabaseAdmin } = await import("../../src/integrations/supabase/client.server");
  const url = new URL(event.node.req.url || "");

  const page = parseInt(url.searchParams.get("page") ?? "1");
  const limit = parseInt(url.searchParams.get("limit") ?? "20");
  const search = url.searchParams.get("search") ?? "";
  const status = url.searchParams.get("status");
  const routing = url.searchParams.get("routing");
  const language = url.searchParams.get("language");

  let query = supabaseAdmin
    .from("calls")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });

  if (search) {
    query = query.or(`caller_phone.ilike.%${search}%,caller_name.ilike.%${search}%`);
  }

  if (status) {
    query = query.eq("status", status);
  }

  if (routing) {
    query = query.eq("routing_type", routing);
  }

  if (language) {
    query = query.eq("language", language);
  }

  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const { data, error, count } = await query.range(from, to);

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json({
    data: data ?? [],
    total: count ?? 0,
    page,
    limit,
    totalPages: Math.ceil((count ?? 0) / limit),
  });
});
