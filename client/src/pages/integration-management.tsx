import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Plus, Settings, TestTube, AlertCircle, CheckCircle, Globe, MessageSquare, Calendar, FileText } from "lucide-react";
import { Link } from "wouter";
import UnifiedLayout from "@/components/unified-layout";
import { useI18n } from "@/lib/i18n";

interface Integration {
  id: number;
  name: string;
  type: string;
  status: 'active' | 'inactive' | 'error';
  endpoint: string;
  lastSync: string;
  createdAt: string;
}

export default function IntegrationManagement() {
  const [selectedIntegration, setSelectedIntegration] = useState<Integration | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [integrationType, setIntegrationType] = useState<'hris' | 'erp' | 'teams' | 'slack'>('hris');
  const [connectionData, setConnectionData] = useState({
    endpoint: "",
    apiKey: "",
    type: "",
    tenantId: "",
    clientId: "",
    clientSecret: "",
    webhookUrl: "",
    botToken: "",
    signingSecret: ""
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { t } = useI18n();

  const { data: integrations, isLoading } = useQuery<Integration[]>({
    queryKey: ["/api/integrations"],
  });

  const connectHRISMutation = useMutation({
    mutationFn: async (config: any) => {
      return await apiRequest("POST", "/api/integrations/hris/connect", config);
    },
    onSuccess: () => {
      toast({
        title: "HRIS Connected",
        description: "Successfully connected to HRIS system.",
      });
      setShowCreateDialog(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ["/api/integrations"] });
    },
    onError: () => {
      toast({
        title: "Connection Failed",
        description: "Failed to connect to HRIS system.",
        variant: "destructive",
      });
    },
  });

  const connectERPMutation = useMutation({
    mutationFn: async (config: any) => {
      return await apiRequest("POST", "/api/integrations/erp/connect", config);
    },
    onSuccess: () => {
      toast({
        title: "ERP Connected",
        description: "Successfully connected to ERP system.",
      });
      setShowCreateDialog(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ["/api/integrations"] });
    },
    onError: () => {
      toast({
        title: "Connection Failed",
        description: "Failed to connect to ERP system.",
        variant: "destructive",
      });
    },
  });

  const connectTeamsMutation = useMutation({
    mutationFn: async (config: any) => {
      return await apiRequest("POST", "/api/integrations/teams/connect", config);
    },
    onSuccess: () => {
      toast({
        title: "Teams Connected",
        description: "Successfully connected to Microsoft Teams.",
      });
      setShowCreateDialog(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ["/api/integrations"] });
    },
    onError: () => {
      toast({
        title: "Connection Failed",
        description: "Failed to connect to Microsoft Teams.",
        variant: "destructive",
      });
    },
  });

  const connectSlackMutation = useMutation({
    mutationFn: async (config: any) => {
      return await apiRequest("POST", "/api/integrations/slack/connect", config);
    },
    onSuccess: () => {
      toast({
        title: "Slack Connected",
        description: "Successfully connected to Slack.",
      });
      setShowCreateDialog(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ["/api/integrations"] });
    },
    onError: () => {
      toast({
        title: "Connection Failed",
        description: "Failed to connect to Slack.",
        variant: "destructive",
      });
    },
  });

  const testIntegrationMutation = useMutation({
    mutationFn: async (integrationId: number) => {
      return await apiRequest("POST", `/api/integrations/${integrationId}/test`);
    },
    onSuccess: () => {
      toast({
        title: "Test Successful",
        description: "Integration is working correctly.",
      });
    },
    onError: () => {
      toast({
        title: "Test Failed",
        description: "Integration test failed. Please check configuration.",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setConnectionData({
      endpoint: "",
      apiKey: "",
      type: "",
      tenantId: "",
      clientId: "",
      clientSecret: "",
      webhookUrl: "",
      botToken: "",
      signingSecret: ""
    });
  };

  const handleConnect = () => {
    switch (integrationType) {
      case 'hris':
        connectHRISMutation.mutate({
          endpoint: connectionData.endpoint,
          apiKey: connectionData.apiKey,
          type: connectionData.type || 'bamboo'
        });
        break;
      case 'erp':
        connectERPMutation.mutate({
          endpoint: connectionData.endpoint,
          credentials: { apiKey: connectionData.apiKey },
          type: connectionData.type || 'sap'
        });
        break;
      case 'teams':
        connectTeamsMutation.mutate({
          tenantId: connectionData.tenantId,
          clientId: connectionData.clientId,
          clientSecret: connectionData.clientSecret,
          webhookUrl: connectionData.webhookUrl
        });
        break;
      case 'slack':
        connectSlackMutation.mutate({
          botToken: connectionData.botToken,
          signingSecret: connectionData.signingSecret,
          webhookUrl: connectionData.webhookUrl
        });
        break;
    }
  };

  const getIntegrationIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'hris':
        return <Globe className="h-5 w-5" />;
      case 'erp':
        return <Settings className="h-5 w-5" />;
      case 'teams':
        return <MessageSquare className="h-5 w-5" />;
      case 'slack':
        return <MessageSquare className="h-5 w-5" />;
      case 'calendar':
        return <Calendar className="h-5 w-5" />;
      case 'document':
        return <FileText className="h-5 w-5" />;
      default:
        return <Globe className="h-5 w-5" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'text-green-600';
      case 'error':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-500" />;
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
    <UnifiedLayout title={t('integrationManagement.title', 'Integration Management')}>
      <div className="p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center">
                <Settings className="h-6 w-6 mr-2" />
                {t('integrationManagement.title', 'Integration Management')}
              </h1>
              <p className="text-gray-600 mt-1">
                {t('integrationManagement.description', 'Connect and manage external systems')}
              </p>
            </div>
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Integration
                </Button>
              </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add New Integration</DialogTitle>
            </DialogHeader>
            <Tabs value={integrationType} onValueChange={(value: any) => setIntegrationType(value)}>
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="hris">HRIS</TabsTrigger>
                <TabsTrigger value="erp">ERP</TabsTrigger>
                <TabsTrigger value="teams">Teams</TabsTrigger>
                <TabsTrigger value="slack">Slack</TabsTrigger>
              </TabsList>
              
              <TabsContent value="hris" className="space-y-4">
                <div>
                  <Label>HRIS Type</Label>
                  <Select value={connectionData.type} onValueChange={(value) => setConnectionData({...connectionData, type: value})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select HRIS type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bamboo">BambooHR</SelectItem>
                      <SelectItem value="workday">Workday</SelectItem>
                      <SelectItem value="adp">ADP</SelectItem>
                      <SelectItem value="peoplesoft">PeopleSoft</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>API Endpoint</Label>
                  <Input 
                    value={connectionData.endpoint}
                    onChange={(e) => setConnectionData({...connectionData, endpoint: e.target.value})}
                    placeholder="https://api.bamboohr.com/api/gateway.php"
                  />
                </div>
                <div>
                  <Label>API Key</Label>
                  <Input 
                    type="password"
                    value={connectionData.apiKey}
                    onChange={(e) => setConnectionData({...connectionData, apiKey: e.target.value})}
                    placeholder="Enter API key"
                  />
                </div>
              </TabsContent>
              
              <TabsContent value="erp" className="space-y-4">
                <div>
                  <Label>ERP Type</Label>
                  <Select value={connectionData.type} onValueChange={(value) => setConnectionData({...connectionData, type: value})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select ERP type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sap">SAP</SelectItem>
                      <SelectItem value="oracle">Oracle</SelectItem>
                      <SelectItem value="dynamics">Dynamics 365</SelectItem>
                      <SelectItem value="custom">Custom ERP</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>API Endpoint</Label>
                  <Input 
                    value={connectionData.endpoint}
                    onChange={(e) => setConnectionData({...connectionData, endpoint: e.target.value})}
                    placeholder="https://api.sap.com/v1"
                  />
                </div>
                <div>
                  <Label>API Key</Label>
                  <Input 
                    type="password"
                    value={connectionData.apiKey}
                    onChange={(e) => setConnectionData({...connectionData, apiKey: e.target.value})}
                    placeholder="Enter API key"
                  />
                </div>
              </TabsContent>
              
              <TabsContent value="teams" className="space-y-4">
                <div>
                  <Label>Tenant ID</Label>
                  <Input 
                    value={connectionData.tenantId}
                    onChange={(e) => setConnectionData({...connectionData, tenantId: e.target.value})}
                    placeholder="Enter Microsoft Tenant ID"
                  />
                </div>
                <div>
                  <Label>Client ID</Label>
                  <Input 
                    value={connectionData.clientId}
                    onChange={(e) => setConnectionData({...connectionData, clientId: e.target.value})}
                    placeholder="Enter Client ID"
                  />
                </div>
                <div>
                  <Label>Client Secret</Label>
                  <Input 
                    type="password"
                    value={connectionData.clientSecret}
                    onChange={(e) => setConnectionData({...connectionData, clientSecret: e.target.value})}
                    placeholder="Enter Client Secret"
                  />
                </div>
                <div>
                  <Label>Webhook URL</Label>
                  <Input 
                    value={connectionData.webhookUrl}
                    onChange={(e) => setConnectionData({...connectionData, webhookUrl: e.target.value})}
                    placeholder="https://your-app.com/webhook/teams"
                  />
                </div>
              </TabsContent>
              
              <TabsContent value="slack" className="space-y-4">
                <div>
                  <Label>Bot Token</Label>
                  <Input 
                    type="password"
                    value={connectionData.botToken}
                    onChange={(e) => setConnectionData({...connectionData, botToken: e.target.value})}
                    placeholder="xoxb-your-bot-token"
                  />
                </div>
                <div>
                  <Label>Signing Secret</Label>
                  <Input 
                    type="password"
                    value={connectionData.signingSecret}
                    onChange={(e) => setConnectionData({...connectionData, signingSecret: e.target.value})}
                    placeholder="Enter signing secret"
                  />
                </div>
                <div>
                  <Label>Webhook URL</Label>
                  <Input 
                    value={connectionData.webhookUrl}
                    onChange={(e) => setConnectionData({...connectionData, webhookUrl: e.target.value})}
                    placeholder="https://your-app.com/webhook/slack"
                  />
                </div>
              </TabsContent>
            </Tabs>
            
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleConnect}>
                Connect
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Integration Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Integrations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{integrations?.length || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Active</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {integrations?.filter(i => i.status === 'active').length || 0}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Errors</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {integrations?.filter(i => i.status === 'error').length || 0}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">API Calls Today</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1,247</div>
          </CardContent>
        </Card>
      </div>

      {/* Integrations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {integrations?.map((integration) => (
          <Card key={integration.id} className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {getIntegrationIcon(integration.type)}
                  <CardTitle className="text-lg">{integration.name}</CardTitle>
                </div>
                <Badge variant={integration.status === 'active' ? 'default' : 'destructive'}>
                  {integration.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  {getStatusIcon(integration.status)}
                  <span className={`text-sm font-medium ${getStatusColor(integration.status)}`}>
                    {integration.status === 'active' ? 'Connected' : 'Connection Error'}
                  </span>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Type:</span>
                    <Badge variant="outline">{integration.type}</Badge>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Last Sync:</span>
                    <span>{new Date(integration.lastSync).toLocaleDateString()}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => testIntegrationMutation.mutate(integration.id)}
                    disabled={testIntegrationMutation.isPending}
                  >
                    <TestTube className="h-4 w-4 mr-1" />
                    Test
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

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Button variant="outline" className="h-20 flex-col">
              <MessageSquare className="h-6 w-6 mb-2" />
              Send Teams Message
            </Button>
            <Button variant="outline" className="h-20 flex-col">
              <Calendar className="h-6 w-6 mb-2" />
              Create Calendar Event
            </Button>
            <Button variant="outline" className="h-20 flex-col">
              <Globe className="h-6 w-6 mb-2" />
              Sync Employee Data
            </Button>
            <Button variant="outline" className="h-20 flex-col">
              <FileText className="h-6 w-6 mb-2" />
              Upload Document
            </Button>
          </div>
        </CardContent>
      </Card>
        </div>
      </div>
    </UnifiedLayout>
  );
}