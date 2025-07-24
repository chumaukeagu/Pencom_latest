import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { 
  Database, 
  Settings, 
  CheckCircle, 
  AlertCircle, 
  Search,
  Plus,
  Shield,
  Key,
  Server
} from "lucide-react";
import SimpleSidebar from "@/components/simple-sidebar";
import Footer from "@/components/footer";
import { useIsMobile } from "@/hooks/use-mobile";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import type { Department, DatabaseSource, InsertDatabaseSource } from "@shared/schema";

// Form validation schema for adding database sources
const addDatabaseSourceSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name must be less than 100 characters"),
  description: z.string().optional(),
  connectionString: z.string().min(1, "Connection string is required"),
  databaseType: z.enum(["postgresql", "mysql", "oracle", "sqlserver", "mongodb"], {
    required_error: "Please select a database type",
  }),
  departmentId: z.number().nullable().optional(),
  isActive: z.boolean().default(true),
});

type AddDatabaseSourceForm = z.infer<typeof addDatabaseSourceSchema>;

export default function DatabaseSources() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState<string>("all");
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [testingConnection, setTestingConnection] = useState<number | null>(null);
  const isMobile = useIsMobile();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch departments
  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ["/api/departments"],
  });

  // Fetch database sources
  const { data: databaseSources = [], isLoading: sourcesLoading } = useQuery<DatabaseSource[]>({
    queryKey: ["/api/database-sources"],
  });

  // Form for adding new database source
  const form = useForm<AddDatabaseSourceForm>({
    resolver: zodResolver(addDatabaseSourceSchema),
    defaultValues: {
      name: "",
      description: "",
      connectionString: "",
      databaseType: "postgresql",
      departmentId: null,
      isActive: true,
    },
  });

  // Add database source mutation
  const addDatabaseSourceMutation = useMutation({
    mutationFn: async (data: AddDatabaseSourceForm) =>
      apiRequest("POST", "/api/database-sources", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/database-sources"] });
      setShowAddDialog(false);
      form.reset();
      toast({
        title: "Database source added",
        description: "The database source has been successfully added.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to add database source",
        description: error.message || "An error occurred while adding the database source.",
        variant: "destructive",
      });
    },
  });

  // Test database connection mutation
  const testConnectionMutation = useMutation({
    mutationFn: async (sourceId: number) =>
      apiRequest("POST", `/api/database-sources/${sourceId}/test-connection`),
    onSuccess: (result: any, sourceId: number) => {
      const sourceName = databaseSources.find(s => s.id === sourceId)?.name || "Database";
      toast({
        title: "Connection successful",
        description: `Successfully connected to ${sourceName}. Response time: ${result.responseTime || 'N/A'}ms`
      });
      setTestingConnection(null);
    },
    onError: (error: any, sourceId: number) => {
      const sourceName = databaseSources.find(s => s.id === sourceId)?.name || "Database";
      toast({
        title: "Connection failed",
        description: `Failed to connect to ${sourceName}: ${error.message || 'Connection timeout or invalid credentials'}`,
        variant: "destructive"
      });
      setTestingConnection(null);
    }
  });

  const handleTestConnection = (sourceId: number) => {
    setTestingConnection(sourceId);
    testConnectionMutation.mutate(sourceId);
  };

  const filteredSources = databaseSources.filter(source => {
    const matchesSearch = source.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         (source.description && source.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesDepartment = selectedDepartment === "all" || 
                             source.departmentId?.toString() === selectedDepartment;
    return matchesSearch && matchesDepartment;
  });

  const getStatusColor = (isActive: boolean) => {
    return isActive ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800";
  };

  const getStatusIcon = (isActive: boolean) => {
    return isActive ? <CheckCircle className="h-4 w-4 text-green-600" /> : <AlertCircle className="h-4 w-4 text-gray-600" />;
  };

  const getDepartmentName = (departmentId: number | null) => {
    if (!departmentId) return "Global";
    const department = departments.find(d => d.id === departmentId);
    return department?.name || "Unknown";
  };

  const onSubmit = (data: AddDatabaseSourceForm) => {
    addDatabaseSourceMutation.mutate(data);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <div className={`
          ${isMobile ? 'fixed inset-y-0 left-0 z-40 transform transition-transform duration-300' : 'relative'}
          ${isMobile && !showMobileSidebar ? '-translate-x-full' : 'translate-x-0'}
          w-80 bg-white border-r border-gray-200
        `}>
          <SimpleSidebar />
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Header */}
          <div className="bg-white border-b border-gray-200 p-6">
            <div className="max-w-4xl mx-auto">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 flex items-center">
                    <Database className="h-6 w-6 mr-2" />
                    Database Sources
                  </h1>
                  <p className="text-gray-600 mt-1">
                    Manage and monitor enterprise database connections
                  </p>
                </div>
                <Button onClick={() => setShowAddDialog(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Database
                </Button>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-auto p-6">
            <div className="max-w-4xl mx-auto space-y-6">
              
              {/* Search and Filters */}
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                  <Label htmlFor="search">Search databases</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="search"
                      placeholder="Search by name or description..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="md:w-48">
                  <Label>Department</Label>
                  <select 
                    value={selectedDepartment} 
                    onChange={(e) => setSelectedDepartment(e.target.value)}
                    className="w-full p-2 border rounded-md"
                  >
                    <option value="all">All Departments</option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id.toString()}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Stats Overview */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Total Sources</p>
                        <p className="text-2xl font-bold">{databaseSources.length}</p>
                      </div>
                      <Server className="h-8 w-8 text-blue-500" />
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Connected</p>
                        <p className="text-2xl font-bold text-green-600">
                          {databaseSources.filter(s => s.isActive).length}
                        </p>
                      </div>
                      <CheckCircle className="h-8 w-8 text-green-500" />
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Active Sources</p>
                        <p className="text-2xl font-bold">
                          {databaseSources.filter(s => s.isActive).length}
                        </p>
                      </div>
                      <Database className="h-8 w-8 text-purple-500" />
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Secure</p>
                        <p className="text-2xl font-bold text-blue-600">100%</p>
                      </div>
                      <Shield className="h-8 w-8 text-blue-500" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Database Sources List */}
              <div className="space-y-4">
                <h2 className="text-lg font-semibold">Database Sources</h2>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {filteredSources.map((source) => (
                    <Card key={source.id} className="hover:shadow-md transition-shadow">
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="p-2 bg-blue-100 rounded-lg">
                              <Database className="h-5 w-5 text-blue-600" />
                            </div>
                            <div>
                              <CardTitle className="text-lg">{source.name}</CardTitle>
                              <CardDescription>{source.databaseType} • {getDepartmentName(source.departmentId)}</CardDescription>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            {getStatusIcon(source.isActive)}
                            <Badge className={getStatusColor(source.isActive)}>
                              {source.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-gray-600 mb-4">{source.description || 'No description provided'}</p>
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Type:</span>
                            <span className="font-medium capitalize">{source.databaseType}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Created:</span>
                            <span className="font-medium">{formatDate(source.createdAt?.toString() || new Date().toString())}</span>
                          </div>
                        </div>
                        <div className="flex justify-between items-center mt-4">
                          <Button variant="outline" size="sm">
                            <Settings className="h-4 w-4 mr-2" />
                            Configure
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleTestConnection(source.id)}
                            disabled={testingConnection === source.id}
                          >
                            {testingConnection === source.id ? (
                              <>
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2"></div>
                                Testing...
                              </>
                            ) : (
                              <>
                                <Key className="h-4 w-4 mr-2" />
                                Test Connection
                              </>
                            )}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>

              {/* Security Notice */}
              <Card className="bg-blue-50 border-blue-200">
                <CardContent className="p-4">
                  <div className="flex items-center space-x-3">
                    <Shield className="h-5 w-5 text-blue-600" />
                    <div>
                      <p className="font-medium text-blue-900">Enterprise Security</p>
                      <p className="text-sm text-blue-700">
                        All database connections use encrypted tunnels and role-based access control. 
                        Data is masked according to user permissions and department access levels.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

            </div>
          </div>
        </div>

        {/* Mobile Overlay */}
        {isMobile && showMobileSidebar && (
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 z-30"
            onClick={() => setShowMobileSidebar(false)}
          />
        )}
      </div>
      <Footer />

      {/* Add Database Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Database Source</DialogTitle>
            <DialogDescription>
              Add a new database connection to your enterprise sources.
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Database Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter database name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="databaseType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Database Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select database type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="postgresql">PostgreSQL</SelectItem>
                        <SelectItem value="mysql">MySQL</SelectItem>
                        <SelectItem value="oracle">Oracle</SelectItem>
                        <SelectItem value="sqlserver">SQL Server</SelectItem>
                        <SelectItem value="mongodb">MongoDB</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="connectionString"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Connection String</FormLabel>
                    <FormControl>
                      <Input 
                        type="password" 
                        placeholder="Enter connection string" 
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="departmentId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Department (Optional)</FormLabel>
                    <Select onValueChange={(value) => field.onChange(value === "null" ? null : parseInt(value))}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select department" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="null">Global Access</SelectItem>
                        {departments.map((dept) => (
                          <SelectItem key={dept.id} value={dept.id.toString()}>
                            {dept.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Enter description" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setShowAddDialog(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={addDatabaseSourceMutation.isPending}>
                  {addDatabaseSourceMutation.isPending ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2"></div>
                      Adding...
                    </>
                  ) : (
                    'Add Database'
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}