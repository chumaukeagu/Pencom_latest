import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Database, 
  Search, 
  Download, 
  RefreshCw, 
  Activity, 
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Clock,
  FileText,
  Zap,
  BarChart3,
  Filter,
  Play,
  RefreshCcw,
  Eye,
  Brain
} from "lucide-react";
import UnifiedLayout from "@/components/unified-layout";
import { useI18n } from "@/lib/i18n";

interface DatabaseSource {
  table: string;
  description: string;
  fields: string[];
  recordCount: number;
  lastUpdated: Date;
}

interface DataQuery {
  source: 'database' | 'documents' | 'combined';
  tables?: string[];
  filters?: Record<string, any>;
  dateRange?: {
    start: Date;
    end: Date;
  };
  limit?: number;
  orderBy?: string;
  includeRelated?: boolean;
}

interface DataSummary {
  id: string;
  title: string;
  description: string;
  source: string;
  dataPoints: number;
  keyInsights: string[];
  trends: {
    metric: string;
    direction: 'up' | 'down' | 'stable';
    percentage: number;
  }[];
  recommendations: string[];
  lastUpdated: Date;
  metadata: Record<string, any>;
}

interface DataHealth {
  sources: Array<{ 
    name: string; 
    health: 'healthy' | 'warning' | 'critical'; 
    issues: string[] 
  }>;
  overallHealth: 'healthy' | 'warning' | 'critical';
}

export default function DataIntegrationManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { t } = useI18n();
  
  const [selectedSources, setSelectedSources] = useState<string[]>([]);
  const [queryType, setQueryType] = useState<'database' | 'documents' | 'combined'>('combined');
  const [dateRange, setDateRange] = useState({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });
  const [queryFilters, setQueryFilters] = useState<Record<string, any>>({});
  const [queryLimit, setQueryLimit] = useState(100);
  const [naturalLanguageQuery, setNaturalLanguageQuery] = useState("");
  const [queryResults, setQueryResults] = useState<any[]>([]);
  const [dataSummary, setDataSummary] = useState<DataSummary | null>(null);
  const [showAdvancedQuery, setShowAdvancedQuery] = useState(false);

  // Fetch database sources
  const { data: databaseSources = [] } = useQuery<DatabaseSource[]>({
    queryKey: ["/api/data-integration/sources"],
  });

  // Fetch data health
  const { data: dataHealth } = useQuery<DataHealth>({
    queryKey: ["/api/data-integration/health"],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Execute data query mutation
  const executeQueryMutation = useMutation({
    mutationFn: async (query: DataQuery) => {
      const response = await apiRequest("POST", "/api/data-integration/query", query);
      return response.json();
    },
    onSuccess: (data) => {
      setQueryResults(data);
      toast({
        title: "Query Executed",
        description: `Retrieved ${data.length} records from selected sources.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Query Failed",
        description: "Failed to execute data query. Please check your parameters.",
        variant: "destructive",
      });
    }
  });

  // Generate data summary mutation
  const generateSummaryMutation = useMutation({
    mutationFn: async (params: { data: any[]; context: string }) => {
      const response = await apiRequest("POST", "/api/data-integration/summarize", params);
      return response.json();
    },
    onSuccess: (summary) => {
      setDataSummary(summary);
      toast({
        title: "Summary Generated",
        description: `Generated insights from ${summary.dataPoints} data points.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Summary Failed",
        description: "Failed to generate data summary.",
        variant: "destructive",
      });
    }
  });

  // Execute advanced query mutation
  const executeAdvancedQueryMutation = useMutation({
    mutationFn: async (params: { naturalLanguageQuery: string; context?: string }) => {
      const response = await apiRequest("POST", "/api/data-integration/query/advanced", params);
      return response.json();
    },
    onSuccess: (data) => {
      setQueryResults(data.results);
      setDataSummary(data.summary);
      toast({
        title: "Advanced Query Executed",
        description: `AI processed your query and found ${data.results.length} relevant records.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Advanced Query Failed",
        description: "Failed to process natural language query.",
        variant: "destructive",
      });
    }
  });

  // Sync data sources mutation
  const syncDataMutation = useMutation({
    mutationFn: async (params: { sourceA: string; sourceB: string }) => {
      const response = await apiRequest("POST", "/api/data-integration/sync", params);
      return response.json();
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["/api/data-integration/sources"] });
      queryClient.invalidateQueries({ queryKey: ["/api/data-integration/health"] });
      toast({
        title: "Data Sync Complete",
        description: `Synchronized ${result.synced} records between sources.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Sync Failed",
        description: "Failed to synchronize data sources.",
        variant: "destructive",
      });
    }
  });

  // Export data mutation
  const exportDataMutation = useMutation({
    mutationFn: async (params: { query: DataQuery; format: 'json' | 'csv' }) => {
      const response = await apiRequest("POST", "/api/data-integration/export", params);
      return response.blob();
    },
    onSuccess: (blob, variables) => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `data-export.${variables.format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast({
        title: "Export Complete",
        description: `Data exported successfully as ${variables.format.toUpperCase()}.`,
      });
    },
    onError: () => {
      toast({
        title: "Export Failed",
        description: "Failed to export data.",
        variant: "destructive",
      });
    }
  });

  const handleExecuteQuery = () => {
    if (selectedSources.length === 0 && queryType === 'database') {
      toast({
        title: "Selection Required",
        description: "Please select at least one data source.",
        variant: "destructive",
      });
      return;
    }

    const query: DataQuery = {
      source: queryType,
      tables: selectedSources,
      filters: queryFilters,
      dateRange: {
        start: new Date(dateRange.start),
        end: new Date(dateRange.end)
      },
      limit: queryLimit,
      includeRelated: true
    };

    executeQueryMutation.mutate(query);
  };

  const handleGenerateSummary = () => {
    if (queryResults.length === 0) {
      toast({
        title: "No Data",
        description: "Please execute a query first to generate a summary.",
        variant: "destructive",
      });
      return;
    }

    generateSummaryMutation.mutate({
      data: queryResults,
      context: `Data analysis from ${selectedSources.join(', ')} sources`
    });
  };

  const handleAdvancedQuery = () => {
    if (!naturalLanguageQuery.trim()) {
      toast({
        title: "Query Required",
        description: "Please enter a natural language query.",
        variant: "destructive",
      });
      return;
    }

    executeAdvancedQueryMutation.mutate({
      naturalLanguageQuery: naturalLanguageQuery.trim(),
      context: "Advanced data analysis"
    });
  };

  const handleExport = (format: 'json' | 'csv') => {
    if (queryResults.length === 0) {
      toast({
        title: "No Data",
        description: "Please execute a query first to export data.",
        variant: "destructive",
      });
      return;
    }

    const query: DataQuery = {
      source: queryType,
      tables: selectedSources,
      filters: queryFilters,
      dateRange: {
        start: new Date(dateRange.start),
        end: new Date(dateRange.end)
      },
      limit: queryLimit
    };

    exportDataMutation.mutate({ query, format });
  };

  const getHealthColor = (health: string) => {
    switch (health) {
      case 'healthy': return 'text-green-600 bg-green-50';
      case 'warning': return 'text-yellow-600 bg-yellow-50';
      case 'critical': return 'text-red-600 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getHealthIcon = (health: string) => {
    switch (health) {
      case 'healthy': return <CheckCircle className="h-4 w-4" />;
      case 'warning': return <AlertCircle className="h-4 w-4" />;
      case 'critical': return <AlertCircle className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getTrendIcon = (direction: string) => {
    switch (direction) {
      case 'up': return <TrendingUp className="h-4 w-4 text-green-600" />;
      case 'down': return <TrendingUp className="h-4 w-4 text-red-600 transform rotate-180" />;
      case 'stable': return <Activity className="h-4 w-4 text-blue-600" />;
      default: return <Activity className="h-4 w-4 text-gray-600" />;
    }
  };

  return (
    <UnifiedLayout title={t('dataIntegration.title', 'Data Integration Management')}>
      <div className="p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center">
                <Database className="h-6 w-6 mr-2" />
                {t('dataIntegration.title', 'Data Integration Management')}
              </h1>
              <p className="text-gray-600 mt-1">
                {t('dataIntegration.description', 'Fetch, analyze, and summarize data from internal databases and document sources')}
              </p>
            </div>
        <div className="flex gap-2">
          <Dialog open={showAdvancedQuery} onOpenChange={setShowAdvancedQuery}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Brain className="h-4 w-4 mr-2" />
                AI Query
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Advanced AI Query</DialogTitle>
                <DialogDescription>
                  Use natural language to query your data sources with AI assistance
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="nlQuery">Natural Language Query</Label>
                  <Textarea
                    id="nlQuery"
                    value={naturalLanguageQuery}
                    onChange={(e) => setNaturalLanguageQuery(e.target.value)}
                    placeholder="Show me security incidents from last week..."
                    rows={4}
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setShowAdvancedQuery(false)}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleAdvancedQuery}
                    disabled={executeAdvancedQueryMutation.isPending}
                  >
                    {executeAdvancedQueryMutation.isPending ? "Processing..." : "Execute Query"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Data Health Overview */}
      {dataHealth && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Data Health Overview
            </CardTitle>
            <CardDescription>
              Monitor the health and status of your data sources
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="text-center p-4 bg-primary/10 rounded-lg">
                <div className="text-2xl font-bold text-primary flex items-center justify-center gap-2">
                  {getHealthIcon(dataHealth.overallHealth)}
                  {dataHealth.overallHealth}
                </div>
                <div className="text-sm text-muted-foreground">Overall Health</div>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">
                  {dataHealth.sources.filter(s => s.health === 'healthy').length}
                </div>
                <div className="text-sm text-muted-foreground">Healthy Sources</div>
              </div>
              <div className="text-center p-4 bg-yellow-50 rounded-lg">
                <div className="text-2xl font-bold text-yellow-600">
                  {dataHealth.sources.filter(s => s.health === 'warning').length}
                </div>
                <div className="text-sm text-muted-foreground">Warning Sources</div>
              </div>
              <div className="text-center p-4 bg-red-50 rounded-lg">
                <div className="text-2xl font-bold text-red-600">
                  {dataHealth.sources.filter(s => s.health === 'critical').length}
                </div>
                <div className="text-sm text-muted-foreground">Critical Sources</div>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {dataHealth.sources.map((source) => (
                <Card key={source.name} className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">{source.name}</span>
                    <Badge className={getHealthColor(source.health)}>
                      {getHealthIcon(source.health)}
                      <span className="ml-1">{source.health}</span>
                    </Badge>
                  </div>
                  {source.issues.length > 0 && (
                    <div className="text-sm text-muted-foreground">
                      {source.issues.map((issue, index) => (
                        <div key={index} className="flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" />
                          {issue}
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="query" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="query">Data Query</TabsTrigger>
          <TabsTrigger value="sources">Data Sources</TabsTrigger>
          <TabsTrigger value="results">Results & Summary</TabsTrigger>
          <TabsTrigger value="sync">Data Sync</TabsTrigger>
        </TabsList>

        <TabsContent value="query" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Execute Data Query</CardTitle>
              <CardDescription>
                Query your internal databases and document sources
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Query Type</Label>
                  <Select value={queryType} onValueChange={(value: any) => setQueryType(value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select query type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="database">Database Only</SelectItem>
                      <SelectItem value="documents">Documents Only</SelectItem>
                      <SelectItem value="combined">Combined Sources</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Record Limit</Label>
                  <Input
                    type="number"
                    value={queryLimit}
                    onChange={(e) => setQueryLimit(parseInt(e.target.value) || 100)}
                    min="1"
                    max="1000"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Start Date</Label>
                  <Input
                    type="date"
                    value={dateRange.start}
                    onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>End Date</Label>
                  <Input
                    type="date"
                    value={dateRange.end}
                    onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                  />
                </div>
              </div>

              {queryType === 'database' && (
                <div className="space-y-2">
                  <Label>Select Data Sources</Label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {databaseSources.map((source) => (
                      <div key={source.table} className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id={source.table}
                          checked={selectedSources.includes(source.table)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedSources(prev => [...prev, source.table]);
                            } else {
                              setSelectedSources(prev => prev.filter(s => s !== source.table));
                            }
                          }}
                          className="rounded border-gray-300"
                        />
                        <label htmlFor={source.table} className="text-sm font-medium">
                          {source.table}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2">
                <Button 
                  onClick={handleExecuteQuery}
                  disabled={executeQueryMutation.isPending}
                >
                  <Play className="h-4 w-4 mr-2" />
                  {executeQueryMutation.isPending ? "Executing..." : "Execute Query"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sources" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Database Sources</CardTitle>
              <CardDescription>
                Overview of available internal database sources
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {databaseSources.map((source) => (
                  <Card key={source.table} className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Database className="h-4 w-4" />
                        <span className="font-medium">{source.table}</span>
                      </div>
                      <Badge variant="outline">{source.recordCount} records</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">
                      {source.description}
                    </p>
                    <div className="space-y-2">
                      <div className="text-xs text-muted-foreground">
                        <strong>Fields:</strong> {source.fields.slice(0, 3).join(', ')}
                        {source.fields.length > 3 && ` +${source.fields.length - 3} more`}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        <strong>Last Updated:</strong> {new Date(source.lastUpdated).toLocaleDateString()}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="results" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Query Results</CardTitle>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleGenerateSummary}
                      disabled={generateSummaryMutation.isPending || queryResults.length === 0}
                    >
                      <BarChart3 className="h-4 w-4 mr-2" />
                      Summarize
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleExport('json')}
                      disabled={queryResults.length === 0}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      JSON
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleExport('csv')}
                      disabled={queryResults.length === 0}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      CSV
                    </Button>
                  </div>
                </div>
                <CardDescription>
                  {queryResults.length > 0 ? 
                    `${queryResults.length} records retrieved` : 
                    'No query results yet'
                  }
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-96">
                  {queryResults.length > 0 ? (
                    <pre className="text-sm">
                      {JSON.stringify(queryResults.slice(0, 5), null, 2)}
                      {queryResults.length > 5 && `\n... and ${queryResults.length - 5} more records`}
                    </pre>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <Search className="h-12 w-12 mx-auto mb-4" />
                      <p>Execute a query to see results here</p>
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Data Summary & Insights</CardTitle>
                <CardDescription>
                  AI-powered analysis of your query results
                </CardDescription>
              </CardHeader>
              <CardContent>
                {dataSummary ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center p-3 bg-blue-50 rounded-lg">
                        <div className="text-2xl font-bold text-blue-600">
                          {dataSummary.dataPoints}
                        </div>
                        <div className="text-sm text-muted-foreground">Data Points</div>
                      </div>
                      <div className="text-center p-3 bg-green-50 rounded-lg">
                        <div className="text-2xl font-bold text-green-600">
                          {dataSummary.keyInsights.length}
                        </div>
                        <div className="text-sm text-muted-foreground">Key Insights</div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h4 className="font-semibold">Key Insights</h4>
                      {dataSummary.keyInsights.map((insight, index) => (
                        <div key={index} className="flex items-start gap-2">
                          <Eye className="h-4 w-4 mt-0.5 text-blue-500" />
                          <span className="text-sm">{insight}</span>
                        </div>
                      ))}
                    </div>

                    {dataSummary.trends.length > 0 && (
                      <div className="space-y-3">
                        <h4 className="font-semibold">Trends</h4>
                        {dataSummary.trends.map((trend, index) => (
                          <div key={index} className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              {getTrendIcon(trend.direction)}
                              <span className="text-sm">{trend.metric}</span>
                            </div>
                            <Badge variant="outline">
                              {trend.percentage.toFixed(1)}%
                            </Badge>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="space-y-3">
                      <h4 className="font-semibold">Recommendations</h4>
                      {dataSummary.recommendations.map((rec, index) => (
                        <div key={index} className="flex items-start gap-2">
                          <Zap className="h-4 w-4 mt-0.5 text-yellow-500" />
                          <span className="text-sm">{rec}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <BarChart3 className="h-12 w-12 mx-auto mb-4" />
                    <p>Generate a summary from your query results</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="sync" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Data Synchronization</CardTitle>
              <CardDescription>
                Sync data between different sources to ensure consistency
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Data synchronization will update records to ensure consistency between sources. 
                  This operation may take some time depending on the amount of data.
                </AlertDescription>
              </Alert>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Button
                  onClick={() => syncDataMutation.mutate({ sourceA: 'users', sourceB: 'conversations' })}
                  disabled={syncDataMutation.isPending}
                  className="h-20 flex flex-col items-center justify-center"
                >
                  <RefreshCcw className="h-6 w-6 mb-2" />
                  <span>Sync Users & Conversations</span>
                </Button>
                
                <Button
                  onClick={() => syncDataMutation.mutate({ sourceA: 'conversations', sourceB: 'messages' })}
                  disabled={syncDataMutation.isPending}
                  className="h-20 flex flex-col items-center justify-center"
                >
                  <RefreshCcw className="h-6 w-6 mb-2" />
                  <span>Sync Conversations & Messages</span>
                </Button>
              </div>

              {syncDataMutation.isPending && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Synchronizing data sources...
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
        </div>
      </div>
    </UnifiedLayout>
  );
}