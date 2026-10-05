import { apiFetch } from "@/lib/api-client";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Clock, Plus, Trash2, Save, Calendar } from "lucide-react";
import { toast } from "sonner";

const DAYS = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
];

export const Route = createFileRoute("/working-hours")({
  component: () => (
    <AdminLayout>
      <WorkingHours />
    </AdminLayout>
  ),
});

function WorkingHours() {
  const [holidayDialogOpen, setHolidayDialogOpen] = useState(false);
  const [newHoliday, setNewHoliday] = useState({ name: "", date: "", ai_enabled: true, human_unavailable: true, notes: "" });
  const queryClient = useQueryClient();

  const { data: hours, isLoading: hoursLoading } = useQuery({
    queryKey: ["working-hours"],
    queryFn: async () => {
      const response = await apiFetch("/api/working-hours");
      if (!response.ok) throw new Error("Failed to fetch working hours");
      return response.json();
    },
  });

  const { data: holidays, isLoading: holidaysLoading } = useQuery({
    queryKey: ["holidays"],
    queryFn: async () => {
      const response = await apiFetch("/api/holidays");
      if (!response.ok) throw new Error("Failed to fetch holidays");
      return response.json();
    },
  });

  const updateHoursMutation = useMutation({
    mutationFn: async (data: any[]) => {
      const response = await apiFetch("/api/working-hours", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to update working hours");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["working-hours"] });
      toast.success("Working hours updated successfully");
    },
    onError: () => {
      toast.error("Failed to update working hours");
    },
  });

  const addHolidayMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiFetch("/api/holidays", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to add holiday");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["holidays"] });
      toast.success("Holiday added successfully");
      setHolidayDialogOpen(false);
      setNewHoliday({ name: "", date: "", ai_enabled: true, human_unavailable: true, notes: "" });
    },
    onError: () => {
      toast.error("Failed to add holiday");
    },
  });

  const deleteHolidayMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiFetch(`/api/holidays/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to delete holiday");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["holidays"] });
      toast.success("Holiday deleted successfully");
    },
    onError: () => {
      toast.error("Failed to delete holiday");
    },
  });

  const handleSaveHours = () => {
    if (hours) {
      updateHoursMutation.mutate(hours);
    }
  };

  const handleAddHoliday = () => {
    if (newHoliday.name && newHoliday.date) {
      addHolidayMutation.mutate(newHoliday);
    }
  };

  const handleDeleteHoliday = (id: string) => {
    if (confirm("Are you sure you want to delete this holiday?")) {
      deleteHolidayMutation.mutate(id);
    }
  };

  const updateHour = (dayOfWeek: number, field: string, value: any) => {
    if (hours) {
      const updated = hours.map((h: any) => {
        if (h.day_of_week === dayOfWeek) {
          return { ...h, [field]: value };
        }
        return h;
      });
      queryClient.setQueryData(["working-hours"], updated);
    }
  };

  if (hoursLoading || holidaysLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Working Hours</h1>
        <p className="text-muted-foreground mt-1">Configure business hours and holiday schedule</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Weekly Schedule</CardTitle>
            <Button onClick={handleSaveHours} disabled={updateHoursMutation.isPending}>
              <Save className="h-4 w-4 mr-2" />
              Save Schedule
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {DAYS.map((day) => {
              const hour = hours?.find((h: any) => h.day_of_week === day.value);
              return (
                <div key={day.value} className="flex items-center gap-4 p-4 border rounded-lg">
                  <div className="flex-1">
                    <Label className="font-medium">{day.label}</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={hour?.is_open ?? false}
                      onCheckedChange={(checked) => updateHour(day.value, "is_open", checked)}
                    />
                    <Label className="text-sm">{hour?.is_open ? "Open" : "Closed"}</Label>
                  </div>
                  {hour?.is_open && (
                    <>
                      <div className="flex items-center gap-2">
                        <Label className="text-sm">Open:</Label>
                        <Input
                          type="time"
                          value={hour?.open_time ?? "09:00"}
                          onChange={(e) => updateHour(day.value, "open_time", e.target.value)}
                          className="w-32"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <Label className="text-sm">Close:</Label>
                        <Input
                          type="time"
                          value={hour?.close_time ?? "18:00"}
                          onChange={(e) => updateHour(day.value, "close_time", e.target.value)}
                          className="w-32"
                        />
                      </div>
                    </>
                  )}
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={hour?.ai_after_hours_enabled ?? true}
                      onCheckedChange={(checked) => updateHour(day.value, "ai_after_hours_enabled", checked)}
                    />
                    <Label className="text-sm">AI After Hours</Label>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-4 p-3 bg-muted rounded-md">
            <p className="text-sm text-muted-foreground">
              <strong>Timezone:</strong> Asia/Kolkata (Indian Standard Time)
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Holidays</CardTitle>
            <Button onClick={() => setHolidayDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Holiday
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {holidays && holidays.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>AI Enabled</TableHead>
                  <TableHead>Human Unavailable</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {holidays.map((holiday: any) => (
                  <TableRow key={holiday.id}>
                    <TableCell>{new Date(holiday.holiday_date).toLocaleDateString()}</TableCell>
                    <TableCell className="font-medium">{holiday.name}</TableCell>
                    <TableCell>
                      <span className={holiday.ai_enabled ? "text-green-600" : "text-red-600"}>
                        {holiday.ai_enabled ? "Yes" : "No"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={holiday.human_unavailable ? "text-green-600" : "text-red-600"}>
                        {holiday.human_unavailable ? "Yes" : "No"}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{holiday.notes || "-"}</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteHoliday(holiday.id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No holidays configured
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={holidayDialogOpen} onOpenChange={setHolidayDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Holiday</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="holiday-name">Holiday Name</Label>
              <Input
                id="holiday-name"
                value={newHoliday.name}
                onChange={(e) => setNewHoliday({ ...newHoliday, name: e.target.value })}
                placeholder="e.g., Diwali"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="holiday-date">Date</Label>
              <Input
                id="holiday-date"
                type="date"
                value={newHoliday.date}
                onChange={(e) => setNewHoliday({ ...newHoliday, date: e.target.value })}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="holiday-ai">AI Enabled</Label>
              <Switch
                id="holiday-ai"
                checked={newHoliday.ai_enabled}
                onCheckedChange={(checked) => setNewHoliday({ ...newHoliday, ai_enabled: checked })}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="holiday-human">Human Team Unavailable</Label>
              <Switch
                id="holiday-human"
                checked={newHoliday.human_unavailable}
                onCheckedChange={(checked) => setNewHoliday({ ...newHoliday, human_unavailable: checked })}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="holiday-notes">Notes</Label>
              <Input
                id="holiday-notes"
                value={newHoliday.notes}
                onChange={(e) => setNewHoliday({ ...newHoliday, notes: e.target.value })}
                placeholder="Optional notes"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setHolidayDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddHoliday} disabled={addHolidayMutation.isPending}>
              <Calendar className="h-4 w-4 mr-2" />
              Add Holiday
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
