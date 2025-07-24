import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Shield, 
  Users, 
  Settings, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Lock, 
  Unlock, 
  Eye,
  Building,
  Key,
  Activity,
  FileText,
  Database,
  UserCheck,
  AlertCircle,
  Plus,
  Edit,
  Trash2,
  Search
} from "lucide-react";
import logoPath from "@assets/PenComlogo_1752146298998.png";

interface IntentDefinition {
  id: string;
  name: string;
  description: string;
  category: string;
  requiredClearance: string;
  restrictionTypes: string[];
  examples: string[];
}

interface IntentPermission {
  id: number;
  intent: string;
  roleId: number;
  departmentId?: number;
  isAllowed: boolean;
  restrictions: any;
  roleName?: string;
}

interface Role {
  id: number;
  name: string;
  departmentId?: number;
  description?: string;
  securityClearance: string;
}

interface Department {
  id: number;
  name: string;
  code: string;
  description?: string;
}

interface AuthorizationStatus {
  userContext: any;
  authorizationStatus: Record<string, any>;
  rolePermissions: IntentPermission[];
  summary: {
    totalIntents: number;
    allowedIntents: number;
    deniedIntents: number;
  };
}

export default function IntentAuthorization() {
  const [activeTab, setActiveTab] = useState("intents");
  const [selectedRole, setSelectedRole] = useState<string>("");
  const [selectedDepartment, setSelectedDepartment] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingPermission, setEditingPermission] = useState<IntentPermission | null>(null);
  const [userContextData, setUserContextData] = useState({
    userId: "test-user",
    roleId: 1,
    departmentId: 1,
    securityClearance: "basic",
    permissions: ["basic-access"]
  });

  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch intent definitions
  const { data: intents = [], isLoading: intentsLoading } = useQuery<IntentDefinition[]>({
    queryKey: ["/api/intent-authorization/intents"],
  });

  // Fetch roles
  const { data: roles = [], isLoading: rolesLoading } = useQuery<Role[]>({
    queryKey: ["/api/roles"],
  });

  // Fetch departments
  const { data: departments = [], isLoading: departmentsLoading } = useQuery<Department[]>({
    queryKey: ["/api/departments"],
  });

  // Fetch role permissions
  const { data: rolePermissions = [] } = useQuery<IntentPermission[]>({
    queryKey: ["/api/intent-authorization/permissions/role", selectedRole],
    enabled: !!selectedRole && selectedRole !== "all",
  });

  // Fetch department permissions
  const { data: departmentPermissions = [] } = useQuery<IntentPermission[]>({
    queryKey: ["/api/intent-authorization/permissions/department", selectedDepartment],
    enabled: !!selectedDepartment && selectedDepartment !== "all",
  });

  // Test authorization status
  const { data: authStatus, isLoading: authStatusLoading } = useQuery<AuthorizationStatus>({
    queryKey: ["/api/intent-authorization/user-authorization-status", userContextData],
    enabled: false, // Only fetch when manually triggered
  });

  // Test authorization mutation
  const testAuthorizationMutation = useMutation({
    mutationFn: async (userContext: any) =>
      apiRequest("POST", "/api/intent-authorization/user-authorization-status", { userContext }),
    onSuccess: (result: any) => {
      queryClient.setQueryData(["/api/intent-authorization/user-authorization-status", userContextData], result);
      toast({
        title: "Authorization test completed",
        description: `Found ${result.summary?.allowedIntents || 0} allowed and ${result.summary?.deniedIntents || 0} denied intents`,
      });
    },
    onError: (error: any) => {
      const isAuthError = error.message?.includes("Authentication") || error.message?.includes("token") || error.message?.includes("Access denied");
      toast({
        title: "Authorization test failed",
        description: isAuthError ? "You must be logged in as an administrator to test user authorization" : error.message,
        variant: "destructive"
      });
    }
  });

  // Create permission mutation
  const createPermissionMutation = useMutation({
    mutationFn: async (data: { intentId: string; roleId: number; departmentId?: number; restrictions?: any }) =>
      apiRequest("POST", "/api/intent-authorization/permissions", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/intent-authorization/permissions"] });
      toast({ title: "Permission created successfully" });
      setShowCreateDialog(false);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to create permission",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Update permission mutation
  const updatePermissionMutation = useMutation({
    mutationFn: async ({ id, ...data }: { id: number; isAllowed?: boolean; restrictions?: any }) =>
      apiRequest("PUT", `/api/intent-authorization/permissions/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/intent-authorization/permissions"] });
      toast({ title: "Permission updated successfully" });
      setEditingPermission(null);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to update permission",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Delete permission mutation
  const deletePermissionMutation = useMutation({
    mutationFn: async (id: number) =>
      apiRequest("DELETE", `/api/intent-authorization/permissions/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/intent-authorization/permissions"] });
      toast({ title: "Permission revoked successfully" });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to revoke permission",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Validate intent mutation
  const validateIntentMutation = useMutation({
    mutationFn: async (data: { intentId: string; userContext: any; additionalContext?: any }) =>
      apiRequest("POST", "/api/intent-authorization/validate", data),
    onSuccess: (result: any) => {
      toast({
        title: "Intent Validation Result",
        description: result.isAllowed ? "Access granted" : `Access denied: ${result.reason}`,
        variant: result.isAllowed ? "default" : "destructive"
      });
    }
  });

  const getClearanceBadgeVariant = (clearance: string) => {
    switch (clearance) {
      case "basic": return "outline";
      case "confidential": return "secondary";
      case "restricted": return "destructive";
      case "secret": return "default";
      case "top_secret": return "default";
      default: return "outline";
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "Communication": return <Activity className="h-4 w-4" />;
      case "Document Access": return <FileText className="h-4 w-4" />;
      case "Document Management": return <Settings className="h-4 w-4" />;
      case "Data Access": return <Database className="h-4 w-4" />;
      case "Data Management": return <Database className="h-4 w-4" />;
      case "Reporting": return <FileText className="h-4 w-4" />;
      case "Administration": return <UserCheck className="h-4 w-4" />;
      case "Security": return <Shield className="h-4 w-4" />;
      default: return <Key className="h-4 w-4" />;
    }
  };

  const filteredIntents = intents.filter(intent =>
    intent.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    intent.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    intent.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const permissionsToShow = selectedRole && selectedRole !== "all" ? rolePermissions : 
                            selectedDepartment && selectedDepartment !== "all" ? departmentPermissions : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="flex justify-center mb-4">
          <img src={logoPath} alt="PenCom Logo" className="h-16 w-auto" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Intent-Level Authorization</h1>
        <p className="text-gray-600">Fine-grained access control for PenCom Enterprise Assistant</p>
      </div>

      {/* Features and Status */}
      <div className="flex items-center justify-center gap-4 mb-6">
        <Badge variant="outline" className="flex items-center gap-1">
          <Shield className="h-3 w-3" />
          Enterprise Security
        </Badge>
        <Badge variant="outline" className="flex items-center gap-1">
          <Lock className="h-3 w-3" />
          Role-Based Access
        </Badge>
        <Badge variant="outline" className="flex items-center gap-1">
          <Eye className="h-3 w-3" />
          Audit Ready
        </Badge>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="intents" className="flex items-center gap-2">
            <Key className="h-4 w-4" />
            Intent Definitions
          </TabsTrigger>
          <TabsTrigger value="permissions" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Permissions Management
          </TabsTrigger>
          <TabsTrigger value="test" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Authorization Testing
          </TabsTrigger>
          <TabsTrigger value="audit" className="flex items-center gap-2">
            <Eye className="h-4 w-4" />
            Audit & Monitoring
          </TabsTrigger>
        </TabsList>

        {/* Intent Definitions Tab */}
        <TabsContent value="intents" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4" />
              <Input
                placeholder="Search intents..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-64"
              />
            </div>
            <Badge variant="outline">{filteredIntents.length} Intent{filteredIntents.length !== 1 ? 's' : ''}</Badge>
          </div>

          <div className="grid gap-4">
            {filteredIntents.map((intent) => (
              <Card key={intent.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      {getCategoryIcon(intent.category)}
                      <div>
                        <CardTitle className="text-lg">{intent.name}</CardTitle>
                        <CardDescription>ID: {intent.id}</CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{intent.category}</Badge>
                      <Badge variant={getClearanceBadgeVariant(intent.requiredClearance)}>
                        {intent.requiredClearance.toUpperCase()}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 mb-4">{intent.description}</p>
                  
                  {intent.restrictionTypes.length > 0 && (
                    <div className="mb-4">
                      <Label className="text-sm font-medium">Restriction Types:</Label>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {intent.restrictionTypes.map((restriction) => (
                          <Badge key={restriction} variant="secondary" className="text-xs">
                            {restriction.replace(/_/g, ' ')}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  <div>
                    <Label className="text-sm font-medium">Examples:</Label>
                    <ul className="text-sm text-gray-600 mt-1 list-disc list-inside">
                      {intent.examples.map((example, index) => (
                        <li key={index}>{example}</li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Permissions Management Tab */}
        <TabsContent value="permissions" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                <Label>Role:</Label>
                <Select value={selectedRole} onValueChange={setSelectedRole}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Roles</SelectItem>
                    {roles.map((role) => (
                      <SelectItem key={role.id} value={role.id.toString()}>
                        {role.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="flex items-center gap-2">
                <Building className="h-4 w-4" />
                <Label>Department:</Label>
                <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Departments</SelectItem>
                    {departments.map((dept) => (
                      <SelectItem key={dept.id} value={dept.id.toString()}>
                        {dept.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button onClick={() => setShowCreateDialog(true)} className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Create Permission
            </Button>
          </div>

          {permissionsToShow.length > 0 ? (
            <div className="grid gap-4">
              {permissionsToShow.map((permission) => (
                <Card key={permission.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-lg flex items-center gap-2">
                          {permission.isAllowed ? (
                            <CheckCircle className="h-5 w-5 text-green-500" />
                          ) : (
                            <XCircle className="h-5 w-5 text-red-500" />
                          )}
                          {permission.intent}
                        </CardTitle>
                        <CardDescription>
                          Role: {permission.roleName || permission.roleId}
                          {permission.departmentId && ` • Department: ${permission.departmentId}`}
                        </CardDescription>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingPermission(permission)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => deletePermissionMutation.mutate(permission.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  {permission.restrictions && Object.keys(permission.restrictions).length > 0 && (
                    <CardContent>
                      <Label className="text-sm font-medium">Restrictions:</Label>
                      <pre className="text-xs bg-gray-50 p-2 rounded mt-1 overflow-x-auto">
                        {JSON.stringify(permission.restrictions, null, 2)}
                      </pre>
                    </CardContent>
                  )}
                </Card>
              ))}
            </div>
          ) : (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                No permissions found. {selectedRole || selectedDepartment ? 
                  'Try selecting a different role or department.' : 
                  'Select a role or department to view permissions.'}
              </AlertDescription>
            </Alert>
          )}
        </TabsContent>

        {/* Authorization Testing Tab */}
        <TabsContent value="test" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Test User Authorization</CardTitle>
              <CardDescription>
                Configure a test user context and see their authorization status across all intents.
                <br />
                <span className="text-orange-600 font-medium">
                  Note: This feature requires administrator access. Please log in as admin to test user authorization.
                </span>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>User ID</Label>
                  <Input
                    value={userContextData.userId}
                    onChange={(e) => setUserContextData(prev => ({ ...prev, userId: e.target.value }))}
                  />
                </div>
                <div>
                  <Label>Security Clearance</Label>
                  <Select
                    value={userContextData.securityClearance}
                    onValueChange={(value) => setUserContextData(prev => ({ ...prev, securityClearance: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="basic">Basic</SelectItem>
                      <SelectItem value="confidential">Confidential</SelectItem>
                      <SelectItem value="restricted">Restricted</SelectItem>
                      <SelectItem value="secret">Secret</SelectItem>
                      <SelectItem value="top_secret">Top Secret</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Role</Label>
                  <Select
                    value={userContextData.roleId.toString()}
                    onValueChange={(value) => setUserContextData(prev => ({ ...prev, roleId: parseInt(value) }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {roles.map((role) => (
                        <SelectItem key={role.id} value={role.id.toString()}>
                          {role.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Department</Label>
                  <Select
                    value={userContextData.departmentId.toString()}
                    onValueChange={(value) => setUserContextData(prev => ({ ...prev, departmentId: parseInt(value) }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map((dept) => (
                        <SelectItem key={dept.id} value={dept.id.toString()}>
                          {dept.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="flex justify-center pt-4">
                <Button 
                  onClick={() => testAuthorizationMutation.mutate(userContextData)}
                  disabled={testAuthorizationMutation.isPending}
                  className="flex items-center gap-2"
                >
                  {testAuthorizationMutation.isPending ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current"></div>
                      Testing Authorization...
                    </>
                  ) : (
                    <>
                      <UserCheck className="h-4 w-4" />
                      Test User Authorization
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          {authStatus && authStatus.summary && (
            <Card>
              <CardHeader>
                <CardTitle>Authorization Summary</CardTitle>
                <div className="flex items-center gap-4">
                  <Badge variant="outline" className="flex items-center gap-1">
                    <CheckCircle className="h-3 w-3 text-green-500" />
                    {authStatus.summary.allowedIntents || 0} Allowed
                  </Badge>
                  <Badge variant="destructive" className="flex items-center gap-1">
                    <XCircle className="h-3 w-3" />
                    {authStatus.summary.deniedIntents || 0} Denied
                  </Badge>
                  <Badge variant="outline">
                    {authStatus.summary.totalIntents || 0} Total Intents
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {authStatus.authorizationStatus && Object.entries(authStatus.authorizationStatus).map(([intentId, validation]: [string, any]) => (
                    <div key={intentId} className="flex items-center justify-between p-2 border rounded">
                      <div className="flex items-center gap-2">
                        {validation.isAllowed ? (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-500" />
                        )}
                        <span className="font-medium">{intentId}</span>
                      </div>
                      {!validation.isAllowed && (
                        <span className="text-sm text-red-600">{validation.reason}</span>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Audit & Monitoring Tab */}
        <TabsContent value="audit" className="space-y-4">
          <Alert>
            <Eye className="h-4 w-4" />
            <AlertDescription>
              Audit logging is enabled. All intent validation requests are automatically logged for security monitoring.
              Check server logs for detailed audit trails.
            </AlertDescription>
          </Alert>

          <Card>
            <CardHeader>
              <CardTitle>System Security Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">{intents.length}</div>
                  <div className="text-sm text-gray-600">Defined Intents</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">{roles.length}</div>
                  <div className="text-sm text-gray-600">Active Roles</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Permission Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Permission</DialogTitle>
            <DialogDescription>
              Grant or restrict access to a specific intent for a role.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Intent</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Select intent" />
                </SelectTrigger>
                <SelectContent>
                  {intents.map((intent) => (
                    <SelectItem key={intent.id} value={intent.id}>
                      {intent.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Role</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role.id} value={role.id.toString()}>
                      {role.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Restrictions (JSON)</Label>
              <Textarea placeholder='{"department_only": true}' />
            </div>
            <Button className="w-full">Create Permission</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}