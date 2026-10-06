import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Bot } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — SmartAds AI Voice" },
      { name: "description", content: "Administrator sign-in for the SmartAds AI Voice dashboard." },
      { property: "og:title", content: "Sign in — SmartAds AI Voice" },
      { property: "og:description", content: "Administrator sign-in for the SmartAds AI Voice dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    console.log("Submit function called", { mode, email });
    setError("");
    if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 8) {
      const msg = "Enter a valid email and a password of at least 8 characters";
      toast.error(msg);
      setError(msg);
      return;
    }
    setBusy(true);
    console.log("Calling Supabase auth...");
    try {
      const result =
        mode === "signin"
          ? await supabase.auth.signInWithPassword({ email, password })
          : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin + "/dashboard" } });
      console.log("Supabase response", result);
      setBusy(false);
      if (result.error) {
        console.error("Supabase error:", result.error);
        toast.error(result.error.message);
        setError(result.error.message);
        return;
      }
      if (mode === "signup") toast.success("Account created. Check your email to confirm, then sign in.");
      else navigate({ to: "/dashboard" });
    } catch (err) {
      console.error("Auth error:", err);
      setBusy(false);
      const msg = "An unexpected error occurred. Check console for details.";
      toast.error(msg);
      setError(msg);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
          <Bot className="h-8 w-8 text-primary" />
          <CardTitle>SmartAds AI Voice</CardTitle>
          <p className="text-sm text-muted-foreground">{mode === "signin" ? "Administrator sign in" : "Create administrator account"}</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            {error && (
              <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md">
                {error}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "signin" ? "current-password" : "new-password"} />
            </div>
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
            </Button>
            <button type="button" className="w-full text-sm text-muted-foreground hover:text-foreground" onClick={() => setMode(mode === "signin" ? "signup" : "signin")}>
              {mode === "signin" ? "First time? Create the admin account" : "Already have an account? Sign in"}
            </button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
