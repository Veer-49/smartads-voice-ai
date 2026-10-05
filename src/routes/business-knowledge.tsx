import { apiFetch } from "@/lib/api-client";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BookOpen, Save } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/business-knowledge")({
  component: () => (
    <AdminLayout>
      <BusinessKnowledge />
    </AdminLayout>
  ),
});

function BusinessKnowledge() {
  const queryClient = useQueryClient();

  const { data: knowledge, isLoading } = useQuery({
    queryKey: ["business-knowledge"],
    queryFn: async () => {
      const response = await apiFetch("/api/business-knowledge");
      if (!response.ok) throw new Error("Failed to fetch business knowledge");
      return response.json();
    },
  });

  const updateKnowledgeMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiFetch("/api/business-knowledge", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to update business knowledge");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["business-knowledge"] });
      toast.success("Business knowledge updated successfully");
    },
    onError: () => {
      toast.error("Failed to update business knowledge");
    },
  });

  const handleSave = () => {
    if (knowledge) {
      updateKnowledgeMutation.mutate(knowledge);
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
          <h1 className="text-3xl font-bold">Business Knowledge</h1>
          <p className="text-muted-foreground mt-1">Manage AI-approved business information</p>
        </div>
        <Button onClick={handleSave} disabled={updateKnowledgeMutation.isPending}>
          <Save className="h-4 w-4 mr-2" />
          Save Changes
        </Button>
      </div>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Company Description</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              value={knowledge?.company_description ?? ""}
              onChange={(e) => {
                if (knowledge) knowledge.company_description = e.target.value;
              }}
              placeholder="Describe SmartAds - what the company does, its mission, and key value proposition"
              rows={4}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Services</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              value={knowledge?.services ?? ""}
              onChange={(e) => {
                if (knowledge) knowledge.services = e.target.value;
              }}
              placeholder="List all services offered by SmartAds"
              rows={4}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Advertising Solutions</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              value={knowledge?.advertising_solutions ?? ""}
              onChange={(e) => {
                if (knowledge) knowledge.advertising_solutions = e.target.value;
              }}
              placeholder="Describe the advertising solutions and platforms SmartAds provides"
              rows={4}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Packages</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              value={knowledge?.packages ?? ""}
              onChange={(e) => {
                if (knowledge) knowledge.packages = e.target.value;
              }}
              placeholder="List advertising packages available (do NOT invent prices - only use approved pricing)"
              rows={4}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pricing</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3 mb-3">
              <p className="text-sm text-yellow-800">
                <strong>Important:</strong> Only enter approved pricing here. The AI will never invent prices.
              </p>
            </div>
            <Textarea
              value={knowledge?.pricing ?? ""}
              onChange={(e) => {
                if (knowledge) knowledge.pricing = e.target.value;
              }}
              placeholder="Enter approved pricing information"
              rows={4}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>FAQs</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              value={knowledge?.faqs ?? ""}
              onChange={(e) => {
                if (knowledge) knowledge.faqs = e.target.value;
              }}
              placeholder="Frequently asked questions and their answers"
              rows={6}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Policies</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              value={knowledge?.policies ?? ""}
              onChange={(e) => {
                if (knowledge) knowledge.policies = e.target.value;
              }}
              placeholder="Company policies, terms, and conditions"
              rows={4}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Contact Information</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              value={knowledge?.contact_information ?? ""}
              onChange={(e) => {
                if (knowledge) knowledge.contact_information = e.target.value;
              }}
              placeholder="Phone numbers, email addresses, office address, working hours"
              rows={4}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Working Process</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              value={knowledge?.working_process ?? ""}
              onChange={(e) => {
                if (knowledge) knowledge.working_process = e.target.value;
              }}
              placeholder="Describe how SmartAds works with clients - the process from inquiry to campaign launch"
              rows={4}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Important Instructions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-red-50 border border-red-200 rounded-md p-3 mb-3">
              <p className="text-sm text-red-800">
                <strong>Warning:</strong> The AI will strictly follow these instructions. Be clear and specific.
              </p>
            </div>
            <Textarea
              value={knowledge?.important_instructions ?? ""}
              onChange={(e) => {
                if (knowledge) knowledge.important_instructions = e.target.value;
              }}
              placeholder="Any important instructions the AI should follow when answering calls"
              rows={4}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
