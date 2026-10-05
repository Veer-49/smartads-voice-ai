export default defineEventHandler(async () => {
  const { supabaseAdmin } = await import("../../src/integrations/supabase/client.server");

  const [calls, leads, followUps] = await Promise.all([
    supabaseAdmin.from("calls").select("*"),
    supabaseAdmin.from("leads").select("*"),
    supabaseAdmin.from("follow_ups").select("*"),
  ]);

  if (calls.error || leads.error || followUps.error) {
    return Response.json({ error: "Database error" }, { status: 500 });
  }

  const totalCalls = calls.data?.length ?? 0;
  const aiCalls = calls.data?.filter((c) => c.routing_type === "ai").length ?? 0;
  const humanCalls = calls.data?.filter((c) => c.routing_type === "human").length ?? 0;
  const missedCalls = calls.data?.filter((c) => c.status === "missed").length ?? 0;

  const totalLeads = leads.data?.length ?? 0;
  const newLeads = leads.data?.filter((l) => l.status === "new").length ?? 0;
  const qualifiedLeads = leads.data?.filter((l) => l.status === "qualified").length ?? 0;
  const convertedLeads = leads.data?.filter((l) => l.status === "converted").length ?? 0;

  const followUpsCount = followUps.data?.filter((f) => f.status === "pending").length ?? 0;

  const completedCalls = calls.data?.filter((c) => c.status === "completed" && c.duration);
  const avgDuration =
    completedCalls && completedCalls.length > 0
      ? Math.round(completedCalls.reduce((sum, c) => sum + (c.duration ?? 0), 0) / completedCalls.length)
      : 0;

  // Language distribution
  const languageDist: Record<string, number> = {};
  calls.data?.forEach((c) => {
    if (c.language) {
      languageDist[c.language] = (languageDist[c.language] ?? 0) + 1;
    }
  });

  // Calls by day (last 7 days)
  const callsByDay: Record<string, number> = {};
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split("T")[0];
    if (dateStr) {
      callsByDay[dateStr] = 0;
    }
  }
  calls.data?.forEach((c) => {
    const dateStr = new Date(c.created_at).toISOString().split("T")[0];
    if (dateStr && callsByDay.hasOwnProperty(dateStr)) {
      callsByDay[dateStr] = (callsByDay[dateStr] ?? 0) + 1;
    }
  });

  // Call outcomes
  const outcomes: Record<string, number> = {};
  calls.data?.forEach((c) => {
    if (c.outcome) {
      outcomes[c.outcome] = (outcomes[c.outcome] ?? 0) + 1;
    }
  });

  return Response.json({
    totalCalls,
    aiCalls,
    humanCalls,
    missedCalls,
    totalLeads,
    newLeads,
    qualifiedLeads,
    convertedLeads,
    followUps: followUpsCount,
    avgDuration,
    languageDist,
    callsByDay,
    outcomes,
  });
});
