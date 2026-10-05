import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export type AdminClient = SupabaseClient<Database>;

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Validates the bearer token, confirms the caller is an admin, and runs the
 * handler with a user-scoped client (RLS enforced as that admin).
 */
export async function withAdmin(
  request: Request,
  handler: (sb: AdminClient) => Promise<unknown>,
): Promise<Response> {
  const auth = request.headers.get("authorization") ?? "";
  const token = auth.replace(/^Bearer\s+/i, "").trim();
  if (!token) return json({ error: "Unauthorized" }, 401);

  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return json({ error: "Server misconfigured" }, 500);

  const sb = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: user, error: userError } = await sb.auth.getUser(token);
  if (userError || !user.user) return json({ error: "Unauthorized" }, 401);
  const { data: isAdmin } = await sb.rpc("is_admin");
  if (!isAdmin) return json({ error: "Forbidden" }, 403);

  try {
    const result = await handler(sb);
    if (result instanceof Response) return result;
    return json(result ?? null);
  } catch (error) {
    console.error("admin api error", error);
    const message =
      error && typeof error === "object" && "message" in error ? String(error.message) : "Internal error";
    return json({ error: message }, 500);
  }
}

export async function readJson(request: Request): Promise<Record<string, unknown> | Record<string, unknown>[]> {
  try {
    const body = (await request.json()) as unknown;
    if (body && typeof body === "object") return body as Record<string, unknown>;
  } catch {
    /* fallthrough */
  }
  throw Object.assign(new Error("Invalid JSON body"), { status: 400 });
}

/** Removes server-managed columns from client-supplied payloads. */
export function clean<T extends Record<string, unknown>>(body: T, keepId = false): T {
  const copy: Record<string, unknown> = { ...body };
  for (const k of ["created_at", "updated_at", "calls", "leads"]) delete copy[k];
  if (!keepId) delete copy["id"];
  return copy as T;
}

export const unwrap = <T,>(res: { data: T; error: { message: string } | null }): T => {
  if (res.error) throw new Error(res.error.message);
  return res.data;
};

/** Escapes characters that are meaningful in PostgREST `or` filters. */
export const safeSearch = (s: string) => s.replace(/[,%()*\\]/g, " ").trim().slice(0, 100);
