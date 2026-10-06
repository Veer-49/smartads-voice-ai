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
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CheckCircle, Plus, Pencil } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/follow-ups")({
  component: () => (
    <AdminLayout>
      <FollowUps />
    </AdminLayout>
  ),
});

const STATUSES = ["Pending", "Contacted", "Completed", "Cancelled"];

function statusBadge(status?: string) {
  switch (status) {
    case "Completed":
      return <Badge className="bg-green-600 text-white">Completed</Badge>;
    case "Contacted":
      return <Badge className="bg-blue-600 text-white">Contacted</Badge>;
    case "Cancelled":
      return <Badge variant="secondary">Cancelled</Badge>;
    default:
      return <Badge variant="outline">Pending</Badge>;
  }
}

const emptyForm = {
  customer_name: "",
  phone: "",
  callback_date: "",
  callback_time: "",
  status: "Pending",
  assigned_to: "",
  notes: "",
};

function FollowUps() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const queryClient = useQueryClient();

  const { data: followUps, isLoading } = useQuery({
    queryKey: ["follow-ups", statusFilter],
    queryFn: async () => {
      const res = await apiFetch(`/api/follow-ups?status=${statusFilter}`);
      if (!res.ok) throw new Error("Failed to fetch follow-ups");
      return res.json();
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: typeof emptyForm & { id?: string }) => {
      const { id, ...body } = data;
      const res = await apiFetch(id ? `/api/follow-ups/${id}` : "/api/follow-ups", {
        method: id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to save follow-up");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["follow-ups"] });
      toast.success("Follow-up saved");
      setDialogOpen(false);
      setEditing(null);
      setForm({ ...emptyForm });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  function openEdit(f: any) {
    setEditing(f);
    setForm({
      customer_name: f.customer_name || "",
      phone: f.phone || "",
      callback_date: f.callback_date || "",
      callback_time: f.callback_time || "",
      status: f.status || "Pending",
      assigned_to: f.assigned_to || "",
      notes: f.notes || "",
    });
    setDialogOpen(true);
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <CheckCircle className="h-6 w-6" /> Follow-ups
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Callbacks requested by callers and scheduled by your team.
          </p>
        </div>
        <Button onClick={() => { setEditing(null); setForm({ ...emptyForm }); setDialogOpen(true); }}>
          <Plus className="h-4 w-4 mr-2" /> Add Follow-up
        </Button>
      </div>

      <div className="flex items-center gap-3">
        <Label>Status</Label>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Follow-up List</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-muted-foreground">Loading…</p>
          ) : !followUps?.length ? (
            <p className="text-muted-foreground">No follow-ups found.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Business</TableHead>
                  <TableHead>Callback Date</TableHead>
                  <TableHead>Callback Time</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Assigned To</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {followUps.map((f: any) => (
                  <TableRow key={f.id}>
                    <TableCell className="font-medium">{f.customer_name || "—"}</TableCell>
                    <TableCell>{f.phone}</TableCell>
                    <TableCell>{f.leads?.business_name || "—"}</TableCell>
                    <TableCell>{f.callback_date || "—"}</TableCell>
                    <TableCell>{f.callback_time || "—"}</TableCell>
                    <TableCell>{statusBadge(f.status)}</TableCell>
                    <TableCell>{f.assigned_to || "—"}</TableCell>
                    <TableCell className="max-w-48 truncate text-muted-foreground">{f.notes || "—"}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => openEdit(f)}>
                        <Pencil className="h-4 w-4 mr-1" /> Edit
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
            <DialogTitle>{editing ? "Edit Follow-up" : "Add Follow-up"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Customer Name</Label>
                <Input value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} />
              </div>
              <div>
                <Label>Phone *</Label>
                <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div>
                <Label>Callback Date</Label>
                <Input type="date" value={form.callback_date} onChange={(e) => setForm({ ...form, callback_date: e.target.value })} />
              </div>
              <div>
                <Label>Callback Time</Label>
                <Input type="time" value={form.callback_time} onChange={(e) => setForm({ ...form, callback_time: e.target.value })} />
              </div>
              <div>
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Assigned To</Label>
                <Input value={form.assigned_to} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })} />
              </div>
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button
              onClick={() => saveMutation.mutate(editing ? { ...form, id: editing.id } : form)}
              disabled={saveMutation.isPending || !form.phone.trim()}
            >
              {saveMutation.isPending ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
