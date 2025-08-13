import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { 
  Database, 
  CheckCircle, 
  AlertCircle, 
  Search,
  Plus,
  Shield,
  Eye,
  Globe,
  Link,
  Table,
  Key,
  Hash,
  Calendar,
  FileText,
} from "lucide-react";
import UnifiedLayout from "@/components/unified-layout";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useI18n } from "@/lib/i18n";
import type { Department } from "@shared/schema";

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

interface DatabaseSource {
  id: number;
  name: string;
  description?: string;
  databaseType: string;
  departmentId?: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
  hasConnection: boolean;
}

interface ExternalSource {
  id: string;
  name: string;
  url: string;
  description: string;
  category: string;
  departmentId?: number | null;
  isActive: boolean;
  searchKeywords: string[];
  createdAt: string;
}

interface Integration {
  id: number;
  name: string;
  type: string;
  status: string;
  description: string;
  departmentId?: number | null;
  isActive: boolean;
  createdAt: string;
}

interface SourcesData {
  databaseSources: DatabaseSource[];
  externalSources: ExternalSource[];
  integrations: Integration[];
}

export default function DatabaseSources() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState<string>("all");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [testingConnection, setTestingConnection] = useState<number | null>(null);
  const [previewingData, setPreviewingData] = useState<number | null>(null);
  const [viewingTables, setViewingTables] = useState<number | null>(null);
  const [showPreviewDialog, setShowPreviewDialog] = useState(false);
  const [showTablesDialog, setShowTablesDialog] = useState(false);
  const [previewResult, setPreviewResult] = useState<any>(null);
  const [tablesData, setTablesData] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { t } = useI18n();

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ["/api/departments"],
  });

  const { data: sourcesData, isLoading: databaseSourcesLoading } = useQuery<SourcesData>({
    queryKey: ["/api/database-sources"],
  });

  // Extract different types of sources from the response
  const databaseSources = sourcesData?.databaseSources || [];
  const externalSources = sourcesData?.externalSources || [];
  const integrations = sourcesData?.integrations || [];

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

  const addDatabaseSourceMutation = useMutation({
    mutationFn: async (data: AddDatabaseSourceForm) => {
      return await apiRequest("POST", "/api/database-sources", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/database-sources"] });
      setShowAddDialog(false);
      form.reset();
      toast({
        title: t('databaseSources.addSuccess', "Database Source Added"),
        description: t('databaseSources.addSuccessDescription', "The database source has been successfully added."),
      });
    },
    onError: (error: any) => {
      toast({
        title: t('common.error', "Error"),
        description: error.message || t('databaseSources.addError', "Failed to add database source"),
        variant: "destructive",
      });
    },
  });

  const testConnection = async (sourceId: number) => {
    setTestingConnection(sourceId);
    try {
      const response = await apiRequest("POST", `/api/database-sources/database/${sourceId}/test`);
      toast({
        title: t('databaseSources.testSuccess', "Connection Test"),
        description: (response as any).success ? 
          t('databaseSources.connectionSuccess', "Connection successful") :
          t('databaseSources.connectionFailed', "Connection failed"),
        variant: (response as any).success ? "default" : "destructive",
      });
    } catch (error: any) {
      toast({
        title: t('common.error', "Connection Error"),
        description: error.message || t('databaseSources.testError', "Failed to test connection"),
        variant: "destructive",
      });
    } finally {
      setTestingConnection(null);
    }
  };

  const previewData = async (sourceId: number) => {
    setPreviewingData(sourceId);
    try {
      const response = await fetch(`/api/data-integration/preview/${sourceId}`);
      const result = await response.json();
      
      if (result.success) {
        setPreviewResult(result);
        setShowPreviewDialog(true);
        toast({
          title: t('common.success', "Preview Success"),
          description: t('databaseSources.previewSuccess', "Data preview completed successfully"),
        });
      } else {
        throw new Error(result.error || 'Preview failed');
      }
    } catch (error: any) {
      console.error('Preview error:', error);
      toast({
        title: t('common.error', "Preview Error"),
        description: error.message || t('databaseSources.previewError', "Failed to preview data"),
        variant: "destructive",
      });
    } finally {
      setPreviewingData(null);
    }
  };

  const viewTables = async (sourceId: number) => {
    setViewingTables(sourceId);
    try {
      const response = await fetch(`/api/data-integration/tables/${sourceId}`);
      const result = await response.json();
      
      if (result.success) {
        setTablesData(result);
        setShowTablesDialog(true);
        toast({
          title: t('common.success', "Tables Loaded"),
          description: `Found ${result.tables.length} tables in database`,
        });
      } else {
        throw new Error(result.error || 'Failed to load tables');
      }
    } catch (error: any) {
      console.error('Tables error:', error);
      toast({
        title: t('common.error', "Tables Error"),
        description: error.message || 'Failed to load table structure',
        variant: "destructive",
      });
    } finally {
      setViewingTables(null);
    }
  };

  const filteredSources = databaseSources.filter((source: DatabaseSource) => {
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

  const getDepartmentName = (departmentId: number | null | undefined) => {
    if (!departmentId) return t('common.global', 'Global');
    const department = departments.find(d => d.id === departmentId);
    return department?.name || t('common.unknown', 'Unknown');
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
        <div className="max-w-6xl mx-auto space-y-6">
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
            <Button onClick={() => setShowAddDialog(true)}>
              <Plus className="h-4 w-4 mr-2" />
              {t('databaseSources.addDatabase', 'Add Database')}
            </Button>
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
              <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('common.allDepartments', 'All Departments')}</SelectItem>
                  {departments.map((dept) => (
                    <SelectItem key={dept.id} value={dept.id.toString()}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Database Sources Section */}
          <div className="space-y-6">
            {databaseSourcesLoading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-2 text-gray-600">{t('common.loading', 'Loading database sources...')}</p>
              </div>
            ) : (
              <>
                {/* Database Sources */}
                <div>
                  <h2 className="text-xl font-semibold mb-4 flex items-center">
                    <Database className="h-5 w-5 mr-2 text-blue-600" />
                    Database Sources ({databaseSources.length})
                  </h2>
                  <div className="grid gap-4">
                    {filteredSources.length === 0 ? (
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
                        <Card key={source.id} className="hover:shadow-md transition-shadow">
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
                                  <span>{t('common.updated', 'Updated')}: {formatDate(source.updatedAt || source.createdAt)}</span>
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
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => viewTables(source.id)}
                                  disabled={viewingTables === source.id}
                                >
                                  {viewingTables === source.id ? (
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current" />
                                  ) : (
                                    <Table className="h-4 w-4" />
                                  )}
                                  View Tables
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))
                    )}
                  </div>
                </div>

                {/* External Sources */}
                <div>
                  <h2 className="text-xl font-semibold mb-4 flex items-center">
                    <Globe className="h-5 w-5 mr-2 text-green-600" />
                    External Sources ({externalSources.length})
                  </h2>
                  <div className="grid gap-4">
                    {externalSources.length === 0 ? (
                      <Card>
                        <CardContent className="text-center py-8">
                          <Globe className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                          <p className="text-gray-600">No external sources configured</p>
                        </CardContent>
                      </Card>
                    ) : (
                      externalSources.map((source) => (
                        <Card key={source.id} className="hover:shadow-md transition-shadow">
                          <CardContent className="p-6">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                  <Globe className="h-5 w-5 text-green-600" />
                                  <h3 className="text-lg font-semibold text-gray-900">{source.name}</h3>
                                  <Badge className={getStatusColor(source.isActive)}>
                                    {source.isActive ? t('common.active', 'Active') : t('common.inactive', 'Inactive')}
                                  </Badge>
                                  <Badge variant="outline">{source.category}</Badge>
                                </div>
                                {source.description && (
                                  <p className="text-gray-600 mb-3">{source.description}</p>
                                )}
                                <div className="flex items-center gap-4 text-sm text-gray-500">
                                  <span className="flex items-center gap-1">
                                    <Link className="h-3 w-3" />
                                    {source.url}
                                  </span>
                                  <span>Created: {formatDate(source.createdAt)}</span>
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))
                    )}
                  </div>
                </div>

                {/* Integrations */}
                <div>
                  <h2 className="text-xl font-semibold mb-4 flex items-center">
                    <Link className="h-5 w-5 mr-2 text-purple-600" />
                    Integrations ({integrations.length})
                  </h2>
                  <div className="grid gap-4">
                    {integrations.length === 0 ? (
                      <Card>
                        <CardContent className="text-center py-8">
                          <Link className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                          <p className="text-gray-600">No integrations configured</p>
                        </CardContent>
                      </Card>
                    ) : (
                      integrations.map((integration) => (
                        <Card key={integration.id} className="hover:shadow-md transition-shadow">
                          <CardContent className="p-6">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                  <Link className="h-5 w-5 text-purple-600" />
                                  <h3 className="text-lg font-semibold text-gray-900">{integration.name}</h3>
                                  <Badge className={getStatusColor(integration.isActive)}>
                                    {integration.isActive ? t('common.active', 'Active') : t('common.inactive', 'Inactive')}
                                  </Badge>
                                  <Badge variant="outline">{integration.type}</Badge>
                                </div>
                                {integration.description && (
                                  <p className="text-gray-600 mb-3">{integration.description}</p>
                                )}
                                <div className="flex items-center gap-4 text-sm text-gray-500">
                                  <span>Status: {integration.status}</span>
                                  <span>Created: {formatDate(integration.createdAt)}</span>
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Add Database Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t('databaseSources.addDatabase', 'Add Database Source')}</DialogTitle>
            <DialogDescription>
              {t('databaseSources.addDescription', 'Add a new database connection to your enterprise sources.')}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('common.name', 'Database Name')}</FormLabel>
                    <FormControl>
                      <Input placeholder={t('databaseSources.namePlaceholder', 'Enter database name')} {...field} />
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
                    <FormLabel>{t('common.type', 'Database Type')}</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={t('databaseSources.typePlaceholder', 'Select database type')} />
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
                    <FormLabel>{t('common.connectionString', 'Connection String')}</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder={t('databaseSources.connectionPlaceholder', 'Enter database connection string')}
                        className="min-h-[80px]"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('common.description', 'Description')}</FormLabel>
                    <FormControl>
                      <Textarea placeholder={t('databaseSources.descriptionPlaceholder', 'Enter description (optional)')} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setShowAddDialog(false)}>
                  {t('common.cancel', 'Cancel')}
                </Button>
                <Button type="submit" disabled={addDatabaseSourceMutation.isPending}>
                  {addDatabaseSourceMutation.isPending ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                      {t('common.adding', 'Adding...')}
                    </>
                  ) : (
                    t('databaseSources.addDatabase', 'Add Database')
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Data Preview Dialog */}
      <Dialog open={showPreviewDialog} onOpenChange={setShowPreviewDialog}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5" />
              Database Preview - {previewResult?.sourceName}
            </DialogTitle>
            <DialogDescription>
              Preview of data from {previewResult?.sourceName}. {previewResult?.message}
            </DialogDescription>
          </DialogHeader>
          
          {previewResult && (
            <div className="space-y-4">
              {/* Connection Status */}
              <div className="flex items-center gap-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <AlertCircle className="h-5 w-5 text-yellow-600" />
                <div>
                  <p className="font-medium text-yellow-800">Connection Status: {previewResult.connectionStatus}</p>
                  <p className="text-sm text-yellow-600">{previewResult.note}</p>
                </div>
              </div>

              {/* Summary Statistics */}
              {previewResult.summary && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Card>
                    <CardContent className="p-4">
                      <div className="text-2xl font-bold text-blue-600">{previewResult.summary.totalTables}</div>
                      <div className="text-sm text-gray-600">Total Tables</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4">
                      <div className="text-2xl font-bold text-green-600">{previewResult.summary.totalRecords.toLocaleString()}</div>
                      <div className="text-sm text-gray-600">Total Records</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4">
                      <div className="text-2xl font-bold text-purple-600">{previewResult.summary.databaseEngine}</div>
                      <div className="text-sm text-gray-600">Database Engine</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4">
                      <div className="text-2xl font-bold text-orange-600">{previewResult.data.length}</div>
                      <div className="text-sm text-gray-600">Sample Records</div>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Data Preview Table */}
              <div className="border rounded-lg overflow-hidden">
                <div className="bg-gray-50 px-4 py-2 border-b">
                  <h3 className="font-medium">Sample Data ({previewResult.data.length} records)</h3>
                </div>
                <div className="overflow-x-auto max-h-96">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        {previewResult.data[0] && Object.keys(previewResult.data[0]).map((key: string) => (
                          <th key={key} className="px-4 py-2 text-left font-medium text-gray-900">
                            {key.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {previewResult.data.map((row: any, index: number) => (
                        <tr key={index} className="border-b hover:bg-gray-50">
                          {Object.values(row).map((value: any, colIndex: number) => (
                            <td key={colIndex} className="px-4 py-2">
                              {typeof value === 'number' ? value.toLocaleString() : String(value)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Tables Structure Dialog */}
      <Dialog open={showTablesDialog} onOpenChange={setShowTablesDialog}>
        <DialogContent className="max-w-6xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Table className="h-5 w-5" />
              Database Tables - {tablesData?.sourceName}
            </DialogTitle>
            <DialogDescription>
              Table structure and schema information for {tablesData?.sourceName}
            </DialogDescription>
          </DialogHeader>
          
          {tablesData && (
            <div className="space-y-6">
              {/* Database Summary */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="text-2xl font-bold text-blue-600">{tablesData.summary.totalTables}</div>
                    <div className="text-sm text-gray-600">Tables</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="text-2xl font-bold text-green-600">{tablesData.summary.totalRecords.toLocaleString()}</div>
                    <div className="text-sm text-gray-600">Records</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="text-lg font-bold text-purple-600">{tablesData.summary.totalSize}</div>
                    <div className="text-sm text-gray-600">Total Size</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="text-lg font-bold text-orange-600">{tablesData.summary.databaseEngine}</div>
                    <div className="text-sm text-gray-600">Engine</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="text-sm font-bold text-gray-600">{tablesData.summary.charset}</div>
                    <div className="text-sm text-gray-600">Character Set</div>
                  </CardContent>
                </Card>
              </div>

              {/* Tables List */}
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {tablesData.tables.map((table: any, index: number) => (
                  <Card key={index} className="border-l-4 border-l-blue-500">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2 text-lg">
                          <Table className="h-5 w-5" />
                          {table.name}
                        </CardTitle>
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          <span className="flex items-center gap-1">
                            <Hash className="h-4 w-4" />
                            {table.rowCount.toLocaleString()} rows
                          </span>
                          <span className="flex items-center gap-1">
                            <FileText className="h-4 w-4" />
                            {table.sizeOnDisk}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            {new Date(table.lastModified).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <CardDescription>{table.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {/* Columns */}
                      <div className="space-y-3">
                        <h4 className="font-medium flex items-center gap-2">
                          <Database className="h-4 w-4" />
                          Columns ({table.columns.length})
                        </h4>
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm border rounded">
                            <thead className="bg-gray-50">
                              <tr>
                                <th className="px-3 py-2 text-left border-b">Column</th>
                                <th className="px-3 py-2 text-left border-b">Type</th>
                                <th className="px-3 py-2 text-left border-b">Key</th>
                                <th className="px-3 py-2 text-left border-b">Nullable</th>
                                <th className="px-3 py-2 text-left border-b">Description</th>
                                <th className="px-3 py-2 text-left border-b">Example</th>
                              </tr>
                            </thead>
                            <tbody>
                              {table.columns.map((column: any, colIndex: number) => (
                                <tr key={colIndex} className="hover:bg-gray-50">
                                  <td className="px-3 py-2 border-b font-mono text-blue-600">
                                    {column.name}
                                    {column.isPrimary && <Key className="inline h-3 w-3 ml-1 text-yellow-600" />}
                                  </td>
                                  <td className="px-3 py-2 border-b font-mono text-green-600">{column.type}</td>
                                  <td className="px-3 py-2 border-b">
                                    {column.isPrimary && <Badge variant="secondary">Primary</Badge>}
                                  </td>
                                  <td className="px-3 py-2 border-b">
                                    {column.isNullable !== undefined ? (
                                      column.isNullable ? 
                                        <Badge variant="outline">Nullable</Badge> : 
                                        <Badge variant="destructive">Not Null</Badge>
                                    ) : '-'}
                                  </td>
                                  <td className="px-3 py-2 border-b text-gray-600">{column.description}</td>
                                  <td className="px-3 py-2 border-b font-mono text-gray-500 text-xs">{column.example}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        {/* Indexes */}
                        {table.indexes && table.indexes.length > 0 && (
                          <div className="mt-4">
                            <h4 className="font-medium flex items-center gap-2 mb-2">
                              <Key className="h-4 w-4" />
                              Indexes ({table.indexes.length})
                            </h4>
                            <div className="flex flex-wrap gap-2">
                              {table.indexes.map((index: any, idxIndex: number) => (
                                <Badge key={idxIndex} variant={index.type.includes('PRIMARY') ? 'default' : 'secondary'}>
                                  {index.name} ({index.type})
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </UnifiedLayout>
  );
}