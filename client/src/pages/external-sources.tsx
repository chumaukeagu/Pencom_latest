import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Edit, Trash2, ExternalLink, Globe, AlertTriangle, Lock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import UnifiedLayout from '@/components/unified-layout';
import { useI18n } from '@/lib/i18n';

interface ExternalDataSource {
  id: string;
  name: string;
  url: string;
  description: string;
  category: string;
  isActive: boolean;
  searchKeywords: string[];
}

const externalSourceSchema = z.object({
  name: z.string().min(1, "Name is required"),
  url: z.string().url("Please enter a valid URL"),
  description: z.string().min(1, "Description is required"),
  category: z.string().min(1, "Category is required"),
  isActive: z.boolean(),
  searchKeywords: z.string().min(1, "At least one keyword is required")
});

type ExternalSourceFormData = z.infer<typeof externalSourceSchema>;

export default function ExternalSources() {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingSource, setEditingSource] = useState<ExternalDataSource | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { t } = useI18n();

  const { data: sources, isLoading, error } = useQuery({
    queryKey: ['/api/external-sources'],
    queryFn: async () => {
      const token = localStorage.getItem('auth_token');
      if (!token) {
        throw new Error('Authentication required. Please login as an administrator.');
      }
      
      const response = await fetch('/api/external-sources', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.status === 401) {
        throw new Error('Authentication failed. Please login as an administrator.');
      }
      
      if (response.status === 403) {
        throw new Error('Administrator privileges required to manage external sources.');
      }
      
      if (!response.ok) {
        throw new Error('Failed to fetch external sources');
      }
      
      return response.json();
    }
  });

  const addSourceMutation = useMutation({
    mutationFn: async (data: ExternalSourceFormData) => {
      const sourceData = {
        ...data,
        id: data.name.toLowerCase().replace(/\s+/g, '-'),
        searchKeywords: data.searchKeywords.split(',').map(k => k.trim())
      };
      return apiRequest('POST', '/api/external-sources', sourceData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/external-sources'] });
      setIsAddDialogOpen(false);
      toast({ title: "Success", description: "External source added successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: "Failed to add external source", variant: "destructive" });
    }
  });

  const updateSourceMutation = useMutation({
    mutationFn: async (data: ExternalSourceFormData) => {
      const sourceData = {
        ...data,
        searchKeywords: data.searchKeywords.split(',').map(k => k.trim())
      };
      return apiRequest('PUT', `/api/external-sources/${editingSource?.id}`, sourceData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/external-sources'] });
      setEditingSource(null);
      toast({ title: "Success", description: "External source updated successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: "Failed to update external source", variant: "destructive" });
    }
  });

  const deleteSourceMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest('DELETE', `/api/external-sources/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/external-sources'] });
      toast({ title: "Success", description: "External source deleted successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: "Failed to delete external source", variant: "destructive" });
    }
  });

  const toggleSourceMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      return apiRequest('PUT', `/api/external-sources/${id}`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/external-sources'] });
    }
  });

  const form = useForm<ExternalSourceFormData>({
    resolver: zodResolver(externalSourceSchema),
    defaultValues: {
      name: '',
      url: '',
      description: '',
      category: '',
      isActive: true,
      searchKeywords: ''
    }
  });

  const editForm = useForm<ExternalSourceFormData>({
    resolver: zodResolver(externalSourceSchema),
    defaultValues: {
      name: '',
      url: '',
      description: '',
      category: '',
      isActive: true,
      searchKeywords: ''
    }
  });

  const handleEdit = (source: ExternalDataSource) => {
    setEditingSource(source);
    editForm.reset({
      name: source.name,
      url: source.url,
      description: source.description,
      category: source.category,
      isActive: source.isActive,
      searchKeywords: source.searchKeywords.join(', ')
    });
  };

  const onSubmit = (data: ExternalSourceFormData) => {
    addSourceMutation.mutate(data);
  };

  const onEditSubmit = (data: ExternalSourceFormData) => {
    updateSourceMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <UnifiedLayout title={t('externalSources.title', 'External Data Sources')}>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </UnifiedLayout>
    );
  }

  if (error) {
    return (
      <UnifiedLayout title={t('externalSources.title', 'External Data Sources')}>
        <div className="p-6">
          <div className="max-w-4xl mx-auto">
            <Card className="border-red-200 bg-red-50">
              <CardContent className="p-8 text-center">
                <div className="flex flex-col items-center space-y-4">
                  <div className="bg-red-100 p-3 rounded-full">
                    <Lock className="h-8 w-8 text-red-600" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-red-800 mb-2">
                      Authentication Required
                    </h2>
                    <p className="text-red-700 mb-4">
                      {(error as Error)?.message || 'You need administrator privileges to access external data sources.'}
                    </p>
                    <div className="bg-white p-4 rounded-lg border border-red-200 text-left">
                      <h3 className="font-medium text-red-800 mb-2">To access this page:</h3>
                      <ol className="text-sm text-red-700 space-y-1">
                        <li>1. Login using the admin account: <code className="bg-red-100 px-2 py-1 rounded">admin@pencom.gov.ng</code></li>
                        <li>2. Use the password: <code className="bg-red-100 px-2 py-1 rounded">@Sn123456.</code></li>
                        <li>3. Only administrators can manage external data sources</li>
                      </ol>
                    </div>
                    <Button 
                      className="mt-4" 
                      onClick={() => window.location.href = '/auth'}
                    >
                      Go to Login Page
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </UnifiedLayout>
    );
  }

  return (
    <UnifiedLayout title={t('externalSources.title', 'External Data Sources')}>
      <div className="p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center">
                <Globe className="h-6 w-6 mr-2" />
                {t('externalSources.title', 'External Data Sources')}
              </h1>
              <p className="text-gray-600 mt-1">
                {t('externalSources.description', 'Manage external websites and data sources for AI responses')}
              </p>
            </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Source
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Add External Data Source</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Ministry of Labour" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="url"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Website URL</FormLabel>
                      <FormControl>
                        <Input placeholder="https://example.com" {...field} />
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
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea placeholder="What information does this source provide?" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Government, Regulatory, Official" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="searchKeywords"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Search Keywords</FormLabel>
                      <FormControl>
                        <Input placeholder="pension, retirement, benefits (comma-separated)" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                      <div className="space-y-0.5">
                        <FormLabel>Active</FormLabel>
                        <div className="text-sm text-muted-foreground">
                          Enable this source for AI responses
                        </div>
                      </div>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={addSourceMutation.isPending}>
                    {addSourceMutation.isPending ? 'Adding...' : 'Add Source'}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sources?.map((source: ExternalDataSource) => (
          <Card key={source.id} className="relative">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Globe className="h-5 w-5 text-blue-600" />
                  <CardTitle className="text-lg">{source.name}</CardTitle>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={source.isActive}
                    onCheckedChange={(checked) => 
                      toggleSourceMutation.mutate({ id: source.id, isActive: checked })
                    }
                  />
                </div>
              </div>
              <Badge variant="secondary" className="w-fit">
                {source.category}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                {source.description}
              </p>
              <div className="flex items-center space-x-2">
                <ExternalLink className="h-4 w-4 text-blue-600" />
                <a 
                  href={source.url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-sm text-blue-600 hover:underline truncate"
                >
                  {source.url}
                </a>
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-medium">Keywords:</Label>
                <div className="flex flex-wrap gap-1">
                  {source.searchKeywords.map((keyword, index) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      {keyword}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleEdit(source)}
                >
                  <Edit className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => deleteSourceMutation.mutate(source.id)}
                  disabled={deleteSourceMutation.isPending}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Edit Dialog */}
      <Dialog open={editingSource !== null} onOpenChange={() => setEditingSource(null)}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Edit External Data Source</DialogTitle>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4">
              <FormField
                control={editForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Ministry of Labour" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="url"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Website URL</FormLabel>
                    <FormControl>
                      <Input placeholder="https://example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea placeholder="What information does this source provide?" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Government, Regulatory, Official" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="searchKeywords"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Search Keywords</FormLabel>
                    <FormControl>
                      <Input placeholder="pension, retirement, benefits (comma-separated)" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel>Active</FormLabel>
                      <div className="text-sm text-muted-foreground">
                        Enable this source for AI responses
                      </div>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setEditingSource(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={updateSourceMutation.isPending}>
                  {updateSourceMutation.isPending ? 'Updating...' : 'Update Source'}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
        </div>
      </div>
    </UnifiedLayout>
  );
}