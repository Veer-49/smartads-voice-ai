import { apiFetch } from "@/lib/api-client";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PhoneCall, Plus, RefreshCw, Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/phone-numbers")({
  component: () => (
    <AdminLayout>
      <PhoneNumbers />
    </AdminLayout>
  ),
});

function statusBadge(status?: string | null) {
  switch (status) {
    case "connected":
      return <Badge className="bg-green-600 text-white">Connected</Badge>;
    case "error":
      return <Badge variant="destructive">Error</Badge>;
    default:
      return <Badge variant="secondary">Not Connected</Badge>;
  }
}

function PhoneNumbers() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ phone_number: "", label: "", ai_routing_enabled: true });
  const [testingId, setTestingId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data: numbers, isLoading } = useQuery({
    queryKey: ["phone-numbers"],
    queryFn: async () => {
      const res = await apiFetch("/api/phone-numbers");
      if (!res.ok) throw new Error("Failed to fetch phone numbers");
      return res.json();
    },
  });

  const addMutation = useMutation({
    mutationFn: async (data: typeof form) => {
      const res = await apiFetch("/api/phone-numbers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to add phone number");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["phone-numbers"] });
      toast.success("Phone number added");
      setDialogOpen(false);
      setForm({ phone_number: "", label: "", ai_routing_enabled: true });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const testMutation = useMutation({
    mutationFn: async (id: string) => {
      setTestingId(id);
      const res = await apiFetch(`/api/phone-numbers/${id}/test`, { method: "POST" });
      if (!res.ok) throw new Error("Connection test failed");
      return res.json();
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["phone-numbers"] });
      if (result.ok) toast.success("Provider connection successful");
      else toast.error(`Connection failed: ${result.detail || "provider not configured"}`);
    },
    onError: (e: Error) => toast.error(e.message),
    onSettled: () => setTestingId(null),
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <PhoneCall className="h-6 w-6" /> Phone Numbers
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your SmartAds phone lines and test the telephony provider connection.
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" /> Add Phone Number
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Registered Numbers</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-muted-foreground">Loading…</p>
          ) : !numbers?.length ? (
            <p className="text-muted-foreground">
              No phone numbers registered yet. Add your SmartAds number to start routing calls.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Phone Number</TableHead>
                  <TableHead>Label</TableHead>
                  <TableHead>Provider</TableHead>
                  <TableHead>Connection</TableHead>
                  <TableHead>AI Routing</TableHead>
                  <TableHead>Last Error</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {numbers.map((n: any) => (
                  <TableRow key={n.id}>
                    <TableCell className="font-medium">{n.phone_number}</TableCell>
                    <TableCell>{n.label || "—"}</TableCell>
                    <TableCell>{n.provider || "—"}</TableCell>
                    <TableCell>{statusBadge(n.connection_status)}</TableCell>
                    <TableCell>
                      {n.ai_routing_enabled ? (
                        <Badge variant="outline">Enabled</Badge>
                      ) : (
                        <Badge variant="secondary">Disabled</Badge>
                      )}
                    </TableCell>
                    <TableCell className="max-w-48 truncate text-muted-foreground">
                      {n.last_error || "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={testingId === n.id}
                        onClick={() => testMutation.mutate(n.id)}
                      >
                        {testingId === n.id ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <RefreshCw className="h-4 w-4 mr-2" />
                        )}
                        Test Connection
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Phone Number</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                placeholder="e.g. 9004001000"
                value={form.phone_number}
                onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="label">Label (optional)</Label>
              <Input
                id="label"
                placeholder="e.g. Main Office Line"
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.ai_routing_enabled}
                onChange={(e) => setForm({ ...form, ai_routing_enabled: e.target.checked })}
              />
              Enable AI after-hours routing for this number
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button
              onClick={() => addMutation.mutate(form)}
              disabled={addMutation.isPending || !form.phone_number.trim()}
            >
              {addMutation.isPending ? "Adding…" : "Add Number"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
