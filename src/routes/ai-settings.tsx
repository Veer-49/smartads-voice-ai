import { apiFetch } from "@/lib/api-client";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Bot, Save } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/ai-settings")({
  component: () => (
    <AdminLayout>
      <AISettings />
    </AdminLayout>
  ),
});

function AISettings() {
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ["ai-settings"],
    queryFn: async () => {
      const response = await apiFetch("/api/ai-settings");
      if (!response.ok) throw new Error("Failed to fetch AI settings");
      return response.json();
    },
  });

  const updateSettingsMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiFetch("/api/ai-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to update AI settings");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ai-settings"] });
      toast.success("AI settings updated successfully");
    },
    onError: () => {
      toast.error("Failed to update AI settings");
    },
  });

  const handleSave = () => {
    if (settings) {
      updateSettingsMutation.mutate(settings);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">AI Voice Agent Settings</h1>
          <p className="text-muted-foreground mt-1">Configure your AI voice assistant behavior</p>
        </div>
        <Button onClick={handleSave} disabled={updateSettingsMutation.isPending}>
          <Save className="h-4 w-4 mr-2" />
          Save Changes
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Basic Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="enabled">AI Enabled</Label>
              <Switch
                id="enabled"
                checked={settings?.enabled ?? false}
                onCheckedChange={(checked) => {
                  if (settings) settings.enabled = checked;
                }}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="ai_name">AI Name</Label>
              <Input
                id="ai_name"
                value={settings?.ai_name ?? ""}
                onChange={(e) => {
                  if (settings) settings.ai_name = e.target.value;
                }}
                placeholder="SmartAds AI Assistant"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="primary_language">Primary Language</Label>
              <Select
                value={settings?.primary_language ?? "hi"}
                onValueChange={(value) => {
                  if (settings) settings.primary_language = value;
                }}
              >
                <SelectTrigger id="primary_language">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="hi">Hindi</SelectItem>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="hinglish">Hinglish</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="llm_model">LLM Model</Label>
              <Input
                id="llm_model"
                value={settings?.llm_model ?? ""}
                onChange={(e) => {
                  if (settings) settings.llm_model = e.target.value;
                }}
                placeholder="google/gemini-3.8-flash"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Personality & Behavior</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="personality">Personality</Label>
              <Textarea
                id="personality"
                value={settings?.personality ?? ""}
                onChange={(e) => {
                  if (settings) settings.personality = e.target.value;
                }}
                placeholder="Professional, friendly, calm, natural, helpful and concise"
                rows={3}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="response_length">Response Length</Label>
              <Select
                value={settings?.response_length ?? "short"}
                onValueChange={(value) => {
                  if (settings) settings.response_length = value;
                }}
              >
                <SelectTrigger id="response_length">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="short">Short (1-2 sentences)</SelectItem>
                  <SelectItem value="medium">Medium (2-3 sentences)</SelectItem>
                  <SelectItem value="long">Long (up to 4 sentences)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="max_call_duration">Max Call Duration (seconds)</Label>
              <Input
                id="max_call_duration"
                type="number"
                value={settings?.max_call_duration ?? 600}
                onChange={(e) => {
                  if (settings) settings.max_call_duration = parseInt(e.target.value);
                }}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Greeting</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="greeting">AI Greeting Message</Label>
              <Textarea
                id="greeting"
                value={settings?.greeting ?? ""}
                onChange={(e) => {
                  if (settings) settings.greeting = e.target.value;
                }}
                placeholder="नमस्ते, SmartAds में आपका स्वागत है। अभी हमारी टीम उपलब्ध नहीं है, लेकिन मैं आपकी सहायता कर सकता हूँ। आप किस बारे में जानकारी चाहते हैं?"
                rows={4}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Features</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="lead_collection_enabled">Lead Collection</Label>
              <Switch
                id="lead_collection_enabled"
                checked={settings?.lead_collection_enabled ?? false}
                onCheckedChange={(checked) => {
                  if (settings) settings.lead_collection_enabled = checked;
                }}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="callback_enabled">Callback Collection</Label>
              <Switch
                id="callback_enabled"
                checked={settings?.callback_enabled ?? false}
                onCheckedChange={(checked) => {
                  if (settings) settings.callback_enabled = checked;
                }}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="human_transfer_enabled">Human Transfer</Label>
              <Switch
                id="human_transfer_enabled"
                checked={settings?.human_transfer_enabled ?? false}
                onCheckedChange={(checked) => {
                  if (settings) settings.human_transfer_enabled = checked;
                }}
              />
            </div>

            {settings?.human_transfer_enabled && (
              <div className="grid gap-2">
                <Label htmlFor="human_transfer_number">Human Transfer Number</Label>
                <Input
                  id="human_transfer_number"
                  value={settings?.human_transfer_number ?? ""}
                  onChange={(e) => {
                    if (settings) settings.human_transfer_number = e.target.value;
                  }}
                  placeholder="+91XXXXXXXXXX"
                />
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recording & Transcripts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="recording_enabled">Call Recording</Label>
              <Switch
                id="recording_enabled"
                checked={settings?.recording_enabled ?? false}
                onCheckedChange={(checked) => {
                  if (settings) settings.recording_enabled = checked;
                }}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="transcript_enabled">Call Transcripts</Label>
              <Switch
                id="transcript_enabled"
                checked={settings?.transcript_enabled ?? false}
                onCheckedChange={(checked) => {
                  if (settings) settings.transcript_enabled = checked;
                }}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Supported Languages</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm text-muted-foreground">
              Select all languages the AI should understand and respond in
            </div>
            <div className="space-y-2">
              {["hi", "hinglish", "en"].map((lang) => (
                <div key={lang} className="flex items-center justify-between">
                  <Label htmlFor={`lang-${lang}`}>{lang.toUpperCase()}</Label>
                  <Switch
                    id={`lang-${lang}`}
                    checked={settings?.supported_languages?.includes(lang) ?? false}
                    onCheckedChange={(checked) => {
                      if (settings) {
                        if (checked) {
                          settings.supported_languages = [...(settings.supported_languages || []), lang];
                        } else {
                          settings.supported_languages = settings.supported_languages?.filter((l: string) => l !== lang) || [];
                        }
                      }
                    }}
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
