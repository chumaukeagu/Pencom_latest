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
  Server,
  Eye,
  Table
} from "lucide-react";
import UnifiedLayout from "@/components/unified-layout";
import { useIsMobile } from "@/hooks/use-mobile";
import { useI18n } from "@/lib/i18n";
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
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [testingConnection, setTestingConnection] = useState<number | null>(null);
  const [previewingData, setPreviewingData] = useState<number | null>(null);
  const [previewData, setPreviewData] = useState<any>(null);
  const [showPreviewDialog, setShowPreviewDialog] = useState(false);
  const isMobile = useIsMobile();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { t } = useI18n();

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

  // Preview database content mutation
  const previewDataMutation = useMutation({
    mutationFn: async (sourceId: number) => {
      const response = await apiRequest("POST", `/api/database-sources/${sourceId}/preview`);
      return response; // Response is already parsed by apiRequest
    },
    onSuccess: (result: any, sourceId: number) => {
      console.log("Preview data received:", result);
      console.log("Preview data type:", typeof result);
      console.log("Preview data keys:", Object.keys(result || {}));
      console.log("Preview data tables:", result?.tables?.length || 0);
      
      const sourceName = databaseSources.find(s => s.id === sourceId)?.name || "Database";
      setPreviewData(result);
      setShowPreviewDialog(true);
      setPreviewingData(null);
      console.log("Dialog should be shown now, showPreviewDialog:", true);
      toast({
        title: "Data preview loaded",
        description: `Successfully loaded sample data from ${sourceName}`
      });
    },
    onError: (error: any, sourceId: number) => {
      const sourceName = databaseSources.find(s => s.id === sourceId)?.name || "Database";
      setPreviewingData(null);
      toast({
        title: "Preview failed",
        description: `Failed to preview data from ${sourceName}: ${error.message || 'Unable to retrieve data'}`,
        variant: "destructive"
      });
    }
  });

  const handlePreviewData = (sourceId: number) => {
    console.log("Starting preview for source:", sourceId);
    setPreviewingData(sourceId);
    previewDataMutation.mutate(sourceId);
  };

  // Debug function to test dialog
  const testDialog = () => {
    console.log("Testing dialog - setting showPreviewDialog to true");
    setShowPreviewDialog(true);
    setPreviewData({
      databaseName: "Test Database",
      databaseType: "postgresql",
      totalRecords: 10,
      sampleSize: 5,
      tables: [{
        name: "test_table",
        description: "Test table for debugging",
        recordCount: 5,
        columns: ["id", "name", "email"],
        sampleData: [
          { id: 1, name: "Test User", email: "test@example.com" },
          { id: 2, name: "Another User", email: "another@example.com" }
        ]
      }]
    });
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
    <UnifiedLayout title={t('databaseSources.title', 'Database Sources')}>
      <div className="p-6">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Header Section */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center">
                <Database className="h-6 w-6 mr-2" />
                {t('databaseSources.title', 'Database Sources')}
              </h1>
              <p className="text-gray-600 mt-1">
                {t('databaseSources.description', 'Manage and monitor enterprise database connections')}
              </p>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => setShowAddDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                {t('databaseSources.addDatabase', 'Add Database')}
              </Button>
              <Button onClick={testDialog} variant="outline">
                {t('common.test', 'Test Dialog')}
              </Button>
            </div>
          </div>

          {/* Search and Filters */}
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <Label htmlFor="search">{t('common.search', 'Search databases')}</Label>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  id="search"
                  placeholder={t('databaseSources.searchPlaceholder', 'Search by name or description...')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="md:w-48">
              <Label>{t('common.department', 'Department')}</Label>
              <select 
                value={selectedDepartment} 
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="w-full p-2 border rounded-md"
              >
                <option value="all">{t('common.allDepartments', 'All Departments')}</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id.toString()}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Database Sources Grid */}
          <div className="grid gap-4">
            {databaseSourcesLoading ? (
              <div className="text-center py-8">Loading database sources...</div>
            ) : filteredSources.length === 0 ? (
              <Card>
                <CardContent className="text-center py-8">
                  <Database className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    {t('databaseSources.noSources', 'No database sources found')}
                  </h3>
                  <p className="text-gray-600 mb-4">
                    {searchQuery ? 
                      t('databaseSources.noSearchResults', 'No sources match your search criteria') :
                      t('databaseSources.getStarted', 'Add your first database source to get started')
                    }
                  </p>
                  <Button onClick={() => setShowAddDialog(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    {t('databaseSources.addFirst', 'Add Database Source')}
                  </Button>
                </CardContent>
              </Card>
            ) : (
              filteredSources.map((source) => (
                <Card key={source.id}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <Database className="h-5 w-5 text-blue-600" />
                          <h3 className="text-lg font-semibold text-gray-900">{source.name}</h3>
                          <Badge className={getStatusColor(source.isActive)}>
                            {source.isActive ? t('common.active', 'Active') : t('common.inactive', 'Inactive')}
                          </Badge>
                          <Badge variant="outline">{source.databaseType.toUpperCase()}</Badge>
                        </div>
                        {source.description && (
                          <p className="text-gray-600 mb-3">{source.description}</p>
                        )}
                        <div className="flex items-center gap-4 text-sm text-gray-500">
                          <span>{t('common.department', 'Department')}: {getDepartmentName(source.departmentId)}</span>
                          <span>{t('common.updated', 'Updated')}: {formatDate(source.updatedAt!)}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {getStatusIcon(source.isActive)}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => testConnection(source.id)}
                          disabled={testingConnection === source.id}
                        >
                          {testingConnection === source.id ? (
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current" />
                          ) : (
                            <Shield className="h-4 w-4" />
                          )}
                          {t('common.testConnection', 'Test')}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => previewData(source.id)}
                          disabled={previewingData === source.id}
                        >
                          {previewingData === source.id ? (
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                          {t('common.preview', 'Preview')}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Add Database Dialog */}}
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
                        <div className="flex justify-between items-center mt-4 gap-2">
                          <Button variant="outline" size="sm">
                            <Settings className="h-4 w-4 mr-2" />
                            Configure
                          </Button>
                          <div className="flex gap-2">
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
                                  Test
                                </>
                              )}
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handlePreviewData(source.id)}
                              disabled={previewingData === source.id || !source.isActive}
                            >
                              {previewingData === source.id ? (
                                <>
                                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2"></div>
                                  Loading...
                                </>
                              ) : (
                                <>
                                  <Eye className="h-4 w-4 mr-2" />
                                  Preview
                                </>
                              )}
                            </Button>
                          </div>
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
      {/* Database Preview Dialog */}
      <Dialog open={showPreviewDialog} onOpenChange={setShowPreviewDialog}>
        <DialogContent className="max-w-6xl w-[90vw] h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <Table className="h-5 w-5 mr-2" />
              Database Preview
            </DialogTitle>
            <DialogDescription>
              Sample data from the connected database source
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100" style={{ maxHeight: 'calc(85vh - 140px)' }}>
            {previewData ? (
              <div className="space-y-4">
                {/* Database Info */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Database</p>
                    <p className="text-lg font-semibold">{previewData.databaseName}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">Tables</p>
                    <p className="text-lg font-semibold">{previewData.tables?.length || 0}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Records</p>
                    <p className="text-lg font-semibold">{previewData.totalRecords || 0}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">Sample Size</p>
                    <p className="text-lg font-semibold">{previewData.sampleSize || 0}</p>
                  </div>
                </div>

                {/* Sample Data Tables */}
                {previewData.tables?.map((table: any, index: number) => (
                  <div key={index} className="border rounded-lg">
                    <div className="p-4 border-b bg-gray-50">
                      <h3 className="font-semibold flex items-center">
                        <Database className="h-4 w-4 mr-2" />
                        {table.name}
                        <Badge variant="outline" className="ml-2">{table.recordCount} records</Badge>
                      </h3>
                      <p className="text-sm text-gray-600 mt-1">{table.description}</p>
                    </div>
                    
                    {table.sampleData?.length > 0 ? (
                      <div className="overflow-x-auto max-h-80 overflow-y-auto">
                        <table className="w-full text-sm">
                          <thead className="bg-gray-50">
                            <tr>
                              {table.columns?.map((column: string, colIndex: number) => (
                                <th key={colIndex} className="px-4 py-2 text-left font-medium text-gray-600 border-b">
                                  {column}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {table.sampleData.slice(0, 5).map((row: any, rowIndex: number) => (
                              <tr key={rowIndex} className="border-b hover:bg-gray-50">
                                {table.columns?.map((column: string, colIndex: number) => (
                                  <td key={colIndex} className="px-4 py-2 text-gray-700">
                                    {row[column] !== null && row[column] !== undefined 
                                      ? String(row[column]).length > 50 
                                        ? String(row[column]).substring(0, 50) + "..." 
                                        : String(row[column])
                                      : "NULL"
                                    }
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="p-4 text-center text-gray-500">
                        No sample data available
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-32">
                <div className="text-center">
                  <Database className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                  <p className="text-gray-500">No preview data available</p>
                </div>
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPreviewDialog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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

      {/* Preview Data Dialog */}
      <Dialog open={showPreviewDialog} onOpenChange={setShowPreviewDialog}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>{t('databaseSources.dataPreview', 'Database Preview')}</DialogTitle>
            <DialogDescription>
              {previewData?.databaseName && (
                t('databaseSources.previewDescription', `Showing sample data from ${previewData.databaseName}`)
              )}
            </DialogDescription>
          </DialogHeader>
          
          {previewData && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <strong>{t('common.database', 'Database')}:</strong> {previewData.databaseName}
                </div>
                <div>
                  <strong>{t('common.type', 'Type')}:</strong> {previewData.databaseType?.toUpperCase()}
                </div>
                <div>
                  <strong>{t('common.totalRecords', 'Total Records')}:</strong> {previewData.totalRecords?.toLocaleString()}
                </div>
                <div>
                  <strong>{t('common.sampleSize', 'Sample Size')}:</strong> {previewData.sampleSize}
                </div>
              </div>

              {previewData.tables?.map((table, index) => (
                <Card key={index}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Table className="h-5 w-5" />
                      {table.name}
                      <Badge variant="outline">{table.recordCount?.toLocaleString()} {t('common.records', 'records')}</Badge>
                    </CardTitle>
                    {table.description && (
                      <CardDescription>{table.description}</CardDescription>
                    )}
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <h4 className="font-medium mb-2">{t('common.columns', 'Columns')}:</h4>
                        <div className="flex flex-wrap gap-2">
                          {table.columns?.map((column, colIndex) => (
                            <Badge key={colIndex} variant="secondary">
                              {column}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      {table.sampleData && table.sampleData.length > 0 && (
                        <div>
                          <h4 className="font-medium mb-2">{t('common.sampleData', 'Sample Data')}:</h4>
                          <ScrollArea className="h-64 w-full">
                            <div className="overflow-x-auto">
                              <table className="w-full text-sm border-collapse border border-gray-300">
                                <thead>
                                  <tr className="bg-gray-50">
                                    {table.columns?.map((column, colIndex) => (
                                      <th key={colIndex} className="border border-gray-300 px-3 py-2 text-left font-medium">
                                        {column}
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody>
                                  {table.sampleData.map((row, rowIndex) => (
                                    <tr key={rowIndex} className="hover:bg-gray-50">
                                      {table.columns?.map((column, colIndex) => (
                                        <td key={colIndex} className="border border-gray-300 px-3 py-2">
                                          {row[column]?.toString() || '-'}
                                        </td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </ScrollArea>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </UnifiedLayout>
  );
}