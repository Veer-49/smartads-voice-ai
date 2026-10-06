import { apiFetch } from "@/lib/api-client";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { Settings as SettingsIcon, User, ShieldCheck, Plug, Globe } from "lucide-react";

export const Route = createFileRoute("/settings")({
  component: () => (
    <AdminLayout>
      <SettingsPage />
    </AdminLayout>
  ),
});

function ConfigBadge({ configured }: { configured?: boolean }) {
  return configured ? (
    <Badge className="bg-green-600 text-white">Configured</Badge>
  ) : (
    <Badge variant="secondary">Not Configured</Badge>
  );
}

function SettingsPage() {
  const [email, setEmail] = useState<string>("");

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) setEmail(data.user.email);
    });
  }, []);

  const { data: status, isLoading } = useQuery({
    queryKey: ["provider-status"],
    queryFn: async () => {
      const res = await apiFetch("/api/provider-status");
      if (!res.ok) throw new Error("Failed to fetch provider status");
      return res.json();
    },
  });

  const providers = status?.providers ?? {};
  const routing = status?.routing;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <SettingsIcon className="h-6 w-6" /> Settings
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Admin profile, security, and integration status.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" /> Admin Profile
            </CardTitle>
            <CardDescription>The single secured administrator account.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Login ID</span>
              <span className="font-medium">{email || "…"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Role</span>
              <Badge variant="outline">Admin</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5" /> Security
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Public sign-up</span>
              <Badge variant="outline">Disabled</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Dashboard access</span>
              <span>Authenticated admins only</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Timezone</span>
              <span className="font-medium">Asia/Kolkata</span>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plug className="h-5 w-5" /> API & Provider Configuration
            </CardTitle>
            <CardDescription>
              Live status of your telephony, speech, AI, and voice providers. Credentials are stored
              securely on the server and never shown here.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-muted-foreground text-sm">Loading…</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-sm">
                <div className="flex items-center justify-between rounded-lg border border-border p-3">
                  <span>Telephony</span>
                  <ConfigBadge configured={providers.telephony?.configured} />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border p-3">
                  <span>Speech-to-Text</span>
                  <ConfigBadge configured={providers.stt?.configured} />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border p-3">
                  <span>AI / LLM</span>
                  <ConfigBadge configured={providers.llm?.configured} />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border p-3">
                  <span>Text-to-Speech</span>
                  <ConfigBadge configured={providers.tts?.configured} />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5" /> Current Call Routing
            </CardTitle>
            <CardDescription>Who would answer a call right now (Asia/Kolkata).</CardDescription>
          </CardHeader>
          <CardContent className="text-sm">
            {isLoading ? (
              <p className="text-muted-foreground">Loading…</p>
            ) : routing ? (
              <div className="flex items-center gap-3">
                <Badge
                  className={
                    routing.routing === "ai"
                      ? "bg-blue-600 text-white"
                      : routing.routing === "human"
                        ? "bg-green-600 text-white"
                        : ""
                  }
                  variant={routing.routing === "voicemail" ? "secondary" : "default"}
                >
                  {routing.routing === "ai"
                    ? "AI Voice Agent"
                    : routing.routing === "human"
                      ? "Human Team"
                      : "Voicemail / Callback"}
                </Badge>
                {routing.reason && (
                  <span className="text-muted-foreground">{routing.reason}</span>
                )}
              </div>
            ) : (
              <p className="text-muted-foreground">Routing status unavailable.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
