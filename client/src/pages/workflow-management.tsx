import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Play, Pause, Settings, Plus, Clock, CheckCircle, XCircle, AlertCircle } from "lucide-react";
import UnifiedLayout from "@/components/unified-layout";
import { useI18n } from "@/lib/i18n";

interface Workflow {
  id: number;
  name: string;
  description: string;
  triggerType: 'manual' | 'automatic' | 'scheduled' | 'event';
  isActive: boolean;
  departmentId?: number;
  createdAt: string;
  updatedAt: string;
}

interface WorkflowExecution {
  id: number;
  workflowId: number;
  status: 'pending' | 'running' | 'completed' | 'failed';
  executedBy: string;
  startTime: string;
  endTime?: string;
  context: any;
}

export default function WorkflowManagement() {
  const [selectedWorkflow, setSelectedWorkflow] = useState<Workflow | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newWorkflow, setNewWorkflow] = useState({
    name: "",
    description: "",
    triggerType: "manual" as const,
    isActive: true,
    departmentId: undefined as number | undefined
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { t } = useI18n();

  const { data: workflows, isLoading } = useQuery<Workflow[]>({
    queryKey: ["/api/workflows"],
  });

  const { data: departments } = useQuery({
    queryKey: ["/api/departments"],
  });

  const { data: executions } = useQuery<WorkflowExecution[]>({
    queryKey: ["/api/workflows/executions/all"],
    refetchInterval: 5000, // Refresh every 5 seconds
  });

  const createWorkflowMutation = useMutation({
    mutationFn: async (workflow: any) => {
      return await apiRequest("POST", "/api/workflows/create", workflow);
    },
    onSuccess: () => {
      toast({
        title: "Workflow Created",
        description: "Your workflow has been created successfully.",
      });
      setShowCreateDialog(false);
      setNewWorkflow({
        name: "",
        description: "",
        triggerType: "manual",
        isActive: true,
        departmentId: undefined
      });
      queryClient.invalidateQueries({ queryKey: ["/api/workflows"] });
    },
    onError: () => {
      toast({
        title: "Creation Failed",
        description: "Failed to create workflow. Please try again.",
        variant: "destructive",
      });
    },
  });

  const executeWorkflowMutation = useMutation({
    mutationFn: async ({ workflowId, context }: { workflowId: number; context: any }) => {
      return await apiRequest("POST", `/api/workflows/${workflowId}/execute`, {
        context,
        executedBy: "current-user"
      });
    },
    onSuccess: () => {
      toast({
        title: "Workflow Executed",
        description: "The workflow has been started successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/workflows/executions/all"] });
    },
    onError: () => {
      toast({
        title: "Execution Failed",
        description: "Failed to execute workflow. Please try again.",
        variant: "destructive",
      });
    },
  });

  const createDefaultWorkflowsMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/workflows/create-defaults");
    },
    onSuccess: () => {
      toast({
        title: "Default Workflows Created",
        description: "Standard enterprise workflows have been created.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/workflows"] });
    },
    onError: () => {
      toast({
        title: "Creation Failed",
        description: "Failed to create default workflows.",
        variant: "destructive",
      });
    },
  });

  const handleCreateWorkflow = () => {
    if (!newWorkflow.name || !newWorkflow.description) {
      toast({
        title: "Invalid Input",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    const workflowData = {
      ...newWorkflow,
      triggerConditions: {},
      steps: [
        {
          stepNumber: 1,
          stepType: "approval" as const,
          configuration: {
            approvers: ["admin"],
            message: "Please review and approve this workflow execution."
          }
        }
      ]
    };

    createWorkflowMutation.mutate(workflowData);
  };

  const handleExecuteWorkflow = (workflowId: number) => {
    executeWorkflowMutation.mutate({
      workflowId,
      context: {
        trigger: "manual",
        timestamp: new Date().toISOString()
      }
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "failed":
        return <XCircle className="h-4 w-4 text-red-500" />;
      case "running":
        return <Clock className="h-4 w-4 text-blue-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "text-green-600";
      case "failed":
        return "text-red-600";
      case "running":
        return "text-blue-600";
      default:
        return "text-yellow-600";
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <UnifiedLayout title={t('workflowManagement.title', 'Workflow Management')}>
      <div className="p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center">
                <Settings className="h-6 w-6 mr-2" />
                {t('workflowManagement.title', 'Workflow Management')}
              </h1>
              <p className="text-gray-600 mt-1">
                {t('workflowManagement.description', 'Automate business processes and approvals')}
              </p>
            </div>
        <div className="flex gap-2">
          <Button onClick={createDefaultWorkflowsMutation.mutate} variant="outline">
            Create Default Workflows
          </Button>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create Workflow
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Workflow</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="workflow-name">Name</Label>
                  <Input
                    id="workflow-name"
                    value={newWorkflow.name}
                    onChange={(e) => setNewWorkflow({ ...newWorkflow, name: e.target.value })}
                    placeholder="Enter workflow name"
                  />
                </div>
                <div>
                  <Label htmlFor="workflow-description">Description</Label>
                  <Textarea
                    id="workflow-description"
                    value={newWorkflow.description}
                    onChange={(e) => setNewWorkflow({ ...newWorkflow, description: e.target.value })}
                    placeholder="Describe what this workflow does"
                  />
                </div>
                <div>
                  <Label htmlFor="trigger-type">Trigger Type</Label>
                  <Select value={newWorkflow.triggerType} onValueChange={(value: any) => setNewWorkflow({ ...newWorkflow, triggerType: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="manual">Manual</SelectItem>
                      <SelectItem value="automatic">Automatic</SelectItem>
                      <SelectItem value="scheduled">Scheduled</SelectItem>
                      <SelectItem value="event">Event-based</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="department">Department</Label>
                  <Select value={newWorkflow.departmentId?.toString()} onValueChange={(value) => setNewWorkflow({ ...newWorkflow, departmentId: value ? parseInt(value) : undefined })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      {departments?.map((dept: any) => (
                        <SelectItem key={dept.id} value={dept.id.toString()}>
                          {dept.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleCreateWorkflow} disabled={createWorkflowMutation.isPending}>
                    {createWorkflowMutation.isPending ? "Creating..." : "Create"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Workflow Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Workflows</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{workflows?.length || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Active Workflows</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{workflows?.filter(w => w.isActive).length || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Executions Today</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{executions?.length || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {executions?.length ? 
                Math.round((executions.filter(e => e.status === 'completed').length / executions.length) * 100) : 0}%
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Workflows Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {workflows?.map((workflow) => (
          <Card key={workflow.id} className="cursor-pointer hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{workflow.name}</CardTitle>
                <Badge variant={workflow.isActive ? "default" : "secondary"}>
                  {workflow.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
              <p className="text-sm text-gray-600">{workflow.description}</p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span>Trigger:</span>
                  <Badge variant="outline">{workflow.triggerType}</Badge>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span>Created:</span>
                  <span>{new Date(workflow.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    onClick={() => handleExecuteWorkflow(workflow.id)}
                    disabled={!workflow.isActive || executeWorkflowMutation.isPending}
                  >
                    <Play className="h-4 w-4 mr-1" />
                    Execute
                  </Button>
                  <Button size="sm" variant="outline">
                    <Settings className="h-4 w-4 mr-1" />
                    Configure
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Executions */}
      {executions && executions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Executions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {executions.slice(0, 10).map((execution) => (
                <div key={execution.id} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                  <div className="flex items-center gap-3">
                    {getStatusIcon(execution.status)}
                    <div>
                      <p className="font-medium">
                        Workflow #{execution.workflowId}
                      </p>
                      <p className="text-sm text-gray-600">
                        Executed by {execution.executedBy}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-medium ${getStatusColor(execution.status)}`}>
                      {execution.status}
                    </p>
                    <p className="text-sm text-gray-600">
                      {new Date(execution.startTime).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
        </div>
      </div>
    </UnifiedLayout>
  );
}