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
} from "lucide-react";
import UnifiedLayout from "@/components/unified-layout";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useI18n } from "@/lib/i18n";
import type { Department, DatabaseSource } from "@shared/schema";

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
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { t } = useI18n();

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ["/api/departments"],
  });

  const { data: databaseSources = [], isLoading: databaseSourcesLoading } = useQuery<DatabaseSource[]>({
    queryKey: ["/api/data-integration/database-sources"],
  });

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
      return await apiRequest("POST", "/api/data-integration/database-sources", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/data-integration/database-sources"] });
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
      const response = await apiRequest("POST", `/api/data-integration/test-connection/${sourceId}`);
      toast({
        title: t('databaseSources.testSuccess', "Connection Test"),
        description: response.success ? 
          t('databaseSources.connectionSuccess', "Connection successful") :
          t('databaseSources.connectionFailed', "Connection failed"),
        variant: response.success ? "default" : "destructive",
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
      await apiRequest("GET", `/api/data-integration/preview/${sourceId}`);
      toast({
        title: t('databaseSources.previewTitle', "Data Preview"),
        description: t('databaseSources.previewSuccess', "Data preview generated successfully"),
      });
    } catch (error: any) {
      toast({
        title: t('common.error', "Preview Error"),
        description: error.message || t('databaseSources.previewError', "Failed to preview data"),
        variant: "destructive",
      });
    } finally {
      setPreviewingData(null);
    }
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

          {/* Database Sources Grid */}
          <div className="grid gap-4">
            {databaseSourcesLoading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-2 text-gray-600">{t('common.loading', 'Loading database sources...')}</p>
              </div>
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
                    <FormLabel>{t('databaseSources.connectionString', 'Connection String')}</FormLabel>
                    <FormControl>
                      <Input 
                        type="password" 
                        placeholder={t('databaseSources.connectionPlaceholder', 'Enter connection string')} 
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
                    <FormLabel>{t('databaseSources.department', 'Department (Optional)')}</FormLabel>
                    <Select onValueChange={(value) => field.onChange(value === "null" ? null : parseInt(value))}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={t('databaseSources.departmentPlaceholder', 'Select department')} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="null">{t('common.globalAccess', 'Global Access')}</SelectItem>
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
                    <FormLabel>{t('common.description', 'Description (Optional)')}</FormLabel>
                    <FormControl>
                      <Textarea placeholder={t('common.descriptionPlaceholder', 'Enter description')} {...field} />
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
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2"></div>
                      {t('common.adding', 'Adding...')}
                    </>
                  ) : (
                    t('databaseSources.addButton', 'Add Database')
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </UnifiedLayout>
  );
}