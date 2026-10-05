import { supabase } from "@/integrations/supabase/client";

/** fetch() for the admin /api routes — attaches the signed-in admin's token. */
export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const { data } = await supabase.auth.getSession();
  const headers = new Headers(init.headers);
  if (data.session) headers.set("Authorization", `Bearer ${data.session.access_token}`);
  const response = await fetch(input, { ...init, headers });
  if (response.status === 401 && typeof window !== "undefined") {
    window.location.assign("/auth");
  }
  return response;
}
