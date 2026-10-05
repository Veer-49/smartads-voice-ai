import { apiFetch } from "@/lib/api-client";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Phone, Clock, User, Eye, Bot } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/calls")({
  component: () => (
    <AdminLayout>
      <Calls />
    </AdminLayout>
  ),
});

function Calls() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [routing, setRouting] = useState("");
  const [language, setLanguage] = useState("");
  const [page, setPage] = useState(1);
  const [selectedCall, setSelectedCall] = useState<any>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["calls", page, search, status, routing, language],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "20",
        ...(search && { search }),
        ...(status && { status }),
        ...(routing && { routing }),
        ...(language && { language }),
      });
      const response = await apiFetch(`/api/calls?${params}`);
      if (!response.ok) throw new Error("Failed to fetch calls");
      return response.json();
    },
  });

  const { data: callDetails } = useQuery({
    queryKey: ["call-details", selectedCall?.id],
    queryFn: async () => {
      if (!selectedCall) return null;
      const response = await apiFetch(`/api/calls/${selectedCall.id}`);
      if (!response.ok) throw new Error("Failed to fetch call details");
      return response.json();
    },
    enabled: !!selectedCall,
  });

  const handleViewDetails = (call: any) => {
    setSelectedCall(call);
    setDetailsOpen(true);
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      in_progress: "bg-blue-500",
      completed: "bg-green-500",
      missed: "bg-red-500",
      failed: "bg-red-500",
      no_answer: "bg-yellow-500",
      busy: "bg-yellow-500",
    };
    return colors[status] || "bg-gray-500";
  };

  const getRoutingColor = (routing: string) => {
    const colors: Record<string, string> = {
      ai: "bg-purple-500",
      human: "bg-blue-500",
      voicemail: "bg-gray-500",
    };
    return colors[routing] || "bg-gray-500";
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
      <div>
        <h1 className="text-3xl font-bold">Calls</h1>
        <p className="text-muted-foreground mt-1">Manage and view all incoming calls</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by phone or name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger>
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Statuses</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="missed">Missed</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
                <SelectItem value="no_answer">No Answer</SelectItem>
                <SelectItem value="busy">Busy</SelectItem>
              </SelectContent>
            </Select>
            <Select value={routing} onValueChange={setRouting}>
              <SelectTrigger>
                <SelectValue placeholder="All Routing" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Routing</SelectItem>
                <SelectItem value="ai">AI</SelectItem>
                <SelectItem value="human">Human</SelectItem>
                <SelectItem value="voicemail">Voicemail</SelectItem>
              </SelectContent>
            </Select>
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger>
                <SelectValue placeholder="All Languages" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Languages</SelectItem>
                <SelectItem value="hi">Hindi</SelectItem>
                <SelectItem value="hinglish">Hinglish</SelectItem>
                <SelectItem value="en">English</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Call ID</TableHead>
                <TableHead>Caller</TableHead>
                <TableHead>Date & Time</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Routing</TableHead>
                <TableHead>Language</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Outcome</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.data?.map((call: any) => (
                <TableRow key={call.id}>
                  <TableCell className="font-mono text-xs">{call.id.slice(0, 8)}...</TableCell>
                  <TableCell>
                    <div>
                      <div className="font-medium">{call.caller_name || "Unknown"}</div>
                      <div className="text-sm text-muted-foreground">{call.caller_phone}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      {new Date(call.created_at).toLocaleDateString()}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(call.created_at).toLocaleTimeString()}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {call.duration}s
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={getRoutingColor(call.routing_type)}>
                      {call.routing_type}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{call.language}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={getStatusColor(call.status)}>
                      {call.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {call.outcome ? (
                      <Badge variant="secondary">{call.outcome}</Badge>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleViewDetails(call)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          Showing {data?.data?.length ?? 0} of {data?.total ?? 0} calls
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            onClick={() => setPage((p) => p + 1)}
            disabled={page >= (data?.totalPages ?? 1)}
          >
            Next
          </Button>
        </div>
      </div>

      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Call Details</DialogTitle>
          </DialogHeader>
          {callDetails && (
            <div className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="text-sm font-medium">Caller Name</label>
                  <div className="text-sm">{callDetails.call.caller_name || "Unknown"}</div>
                </div>
                <div>
                  <label className="text-sm font-medium">Phone Number</label>
                  <div className="text-sm">{callDetails.call.caller_phone}</div>
                </div>
                <div>
                  <label className="text-sm font-medium">Start Time</label>
                  <div className="text-sm">{new Date(callDetails.call.start_time).toLocaleString()}</div>
                </div>
                <div>
                  <label className="text-sm font-medium">Duration</label>
                  <div className="text-sm">{callDetails.call.duration}s</div>
                </div>
                <div>
                  <label className="text-sm font-medium">Routing</label>
                  <div className="text-sm">{callDetails.call.routing_type}</div>
                </div>
                <div>
                  <label className="text-sm font-medium">Language</label>
                  <div className="text-sm">{callDetails.call.language}</div>
                </div>
                <div>
                  <label className="text-sm font-medium">Status</label>
                  <div className="text-sm">{callDetails.call.status}</div>
                </div>
                <div>
                  <label className="text-sm font-medium">Outcome</label>
                  <div className="text-sm">{callDetails.call.outcome || "-"}</div>
                </div>
              </div>

              {callDetails.call.summary && (
                <div>
                  <label className="text-sm font-medium">Summary</label>
                  <div className="text-sm mt-1 p-3 bg-muted rounded-md">
                    {callDetails.call.summary}
                  </div>
                </div>
              )}

              {callDetails.transcripts && callDetails.transcripts.length > 0 && (
                <div>
                  <label className="text-sm font-medium">Transcript</label>
                  <div className="mt-2 space-y-2 max-h-60 overflow-y-auto">
                    {callDetails.transcripts.map((t: any) => (
                      <div
                        key={t.id}
                        className={`p-3 rounded-md ${
                          t.speaker === "ai" ? "bg-blue-50" : "bg-green-50"
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          {t.speaker === "ai" ? (
                            <Bot className="h-4 w-4" />
                          ) : (
                            <User className="h-4 w-4" />
                          )}
                          <span className="text-xs font-medium">
                            {t.speaker === "ai" ? "AI" : "Caller"}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {new Date(t.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                        <div className="text-sm">{t.text}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {callDetails.lead && (
                <div>
                  <label className="text-sm font-medium">Lead Information</label>
                  <div className="mt-2 p-3 bg-muted rounded-md space-y-1">
                    <div className="text-sm"><strong>Name:</strong> {callDetails.lead.name}</div>
                    <div className="text-sm"><strong>Business:</strong> {callDetails.lead.business_name}</div>
                    <div className="text-sm"><strong>Category:</strong> {callDetails.lead.business_category}</div>
                    <div className="text-sm"><strong>Location:</strong> {callDetails.lead.location}</div>
                    <div className="text-sm"><strong>Requirement:</strong> {callDetails.lead.advertising_requirement}</div>
                    <div className="text-sm"><strong>Budget:</strong> {callDetails.lead.budget}</div>
                    <div className="text-sm"><strong>Status:</strong> {callDetails.lead.status}</div>
                  </div>
                </div>
              )}

              {callDetails.followUp && (
                <div>
                  <label className="text-sm font-medium">Follow-up</label>
                  <div className="mt-2 p-3 bg-muted rounded-md space-y-1">
                    <div className="text-sm"><strong>Status:</strong> {callDetails.followUp.status}</div>
                    <div className="text-sm"><strong>Callback Date:</strong> {callDetails.followUp.callback_date}</div>
                    <div className="text-sm"><strong>Callback Time:</strong> {callDetails.followUp.callback_time}</div>
                    <div className="text-sm"><strong>Notes:</strong> {callDetails.followUp.notes}</div>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
