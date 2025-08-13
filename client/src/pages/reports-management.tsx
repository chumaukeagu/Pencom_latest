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
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  FileText, 
  Download, 
  Calendar, 
  TrendingUp, 
  Users, 
  Shield, 
  Database, 
  Activity,
  Plus,
  Play,
  Clock,
  AlertTriangle
} from "lucide-react";
import UnifiedLayout from "@/components/unified-layout";
import { useI18n } from "@/lib/i18n";

interface ReportType {
  id: string;
  name: string;
  description: string;
  category: string;
  filters: string[];
}

interface ReportData {
  id: string;
  title: string;
  description: string;
  type: 'analytics' | 'compliance' | 'operational' | 'financial' | 'security';
  data: any[];
  metadata: {
    generatedAt: Date;
    generatedBy: string;
    recordCount: number;
    dateRange?: {
      start: Date;
      end: Date;
    };
  };
  charts?: {
    type: 'bar' | 'line' | 'pie' | 'doughnut';
    data: any;
    labels: string[];
  }[];
}

interface ReportHistory {
  id: string;
  title: string;
  type: string;
  generatedAt: Date;
  generatedBy: string;
  recordCount: number;
  status: 'completed' | 'failed' | 'running';
}

export default function ReportsManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { t } = useI18n();
  const [selectedReportType, setSelectedReportType] = useState<string>("");
  const [dateRange, setDateRange] = useState({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });
  const [selectedDepartment, setSelectedDepartment] = useState<string>("all");
  const [customQuery, setCustomQuery] = useState({
    title: "",
    description: "",
    query: ""
  });
  const [generatedReport, setGeneratedReport] = useState<ReportData | null>(null);
  const [showCustomDialog, setShowCustomDialog] = useState(false);

  // Fetch available report types
  const { data: reportTypes = [] } = useQuery<ReportType[]>({
    queryKey: ["/api/reports/types"],
  });

  // Fetch departments for filtering
  const { data: departments = [] } = useQuery<any[]>({
    queryKey: ["/api/departments"],
  });

  // Fetch report history
  const { data: reportHistory = [] } = useQuery<ReportHistory[]>({
    queryKey: ["/api/reports/history"],
  });

  // Generate report mutation
  const generateReportMutation = useMutation({
    mutationFn: async (params: { reportType: string; filters: any }) => {
      const response = await apiRequest("POST", `/api/reports/generate/${params.reportType}`, params.filters);
      return response.json();
    },
    onSuccess: (data) => {
      setGeneratedReport(data);
      queryClient.invalidateQueries({ queryKey: ["/api/reports/history"] });
      toast({
        title: "Report Generated",
        description: `${data.title} has been generated successfully with ${data.metadata.recordCount} records.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Generation Failed",
        description: "Failed to generate report. Please try again.",
        variant: "destructive",
      });
    }
  });

  // Generate custom report mutation
  const generateCustomReportMutation = useMutation({
    mutationFn: async (params: { title: string; description: string; query: string; parameters?: any }) => {
      const response = await apiRequest("POST", "/api/reports/custom", params);
      return response.json();
    },
    onSuccess: (data) => {
      setGeneratedReport(data);
      setShowCustomDialog(false);
      setCustomQuery({ title: "", description: "", query: "" });
      queryClient.invalidateQueries({ queryKey: ["/api/reports/history"] });
      toast({
        title: "Custom Report Generated",
        description: `${data.title} has been generated successfully.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Generation Failed",
        description: "Failed to generate custom report. Please check your query.",
        variant: "destructive",
      });
    }
  });

  // Export to CSV mutation
  const exportCSVMutation = useMutation({
    mutationFn: async (reportData: ReportData) => {
      const response = await apiRequest("POST", "/api/reports/export/csv", { reportData });
      return response.blob();
    },
    onSuccess: (blob, reportData) => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${reportData.title || 'report'}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast({
        title: "Export Successful",
        description: "Report has been exported to CSV format.",
      });
    },
    onError: () => {
      toast({
        title: "Export Failed",
        description: "Failed to export report to CSV.",
        variant: "destructive",
      });
    }
  });

  const handleGenerateReport = () => {
    if (!selectedReportType) {
      toast({
        title: "Selection Required",
        description: "Please select a report type to generate.",
        variant: "destructive",
      });
      return;
    }

    const filters: any = {
      dateRange: {
        start: new Date(dateRange.start),
        end: new Date(dateRange.end)
      }
    };

    if (selectedDepartment && selectedDepartment !== "all") {
      filters.departmentId = parseInt(selectedDepartment);
    }

    generateReportMutation.mutate({
      reportType: selectedReportType,
      filters
    });
  };

  const handleGenerateCustomReport = () => {
    if (!customQuery.title || !customQuery.description || !customQuery.query) {
      toast({
        title: "Required Fields",
        description: "Please fill in all required fields for the custom report.",
        variant: "destructive",
      });
      return;
    }

    generateCustomReportMutation.mutate(customQuery);
  };

  const getCategoryIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case 'analytics': return <TrendingUp className="h-4 w-4" />;
      case 'security': return <Shield className="h-4 w-4" />;
      case 'operational': return <Activity className="h-4 w-4" />;
      case 'compliance': return <FileText className="h-4 w-4" />;
      default: return <Database className="h-4 w-4" />;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category.toLowerCase()) {
      case 'analytics': return 'bg-blue-100 text-blue-800';
      case 'security': return 'bg-red-100 text-red-800';
      case 'operational': return 'bg-green-100 text-green-800';
      case 'compliance': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'failed': return 'bg-red-100 text-red-800';
      case 'running': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <UnifiedLayout title={t('reportsManagement.title', 'Reports Management')}>
      <div className="p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center">
                <FileText className="h-6 w-6 mr-2" />
                {t('reportsManagement.title', 'Reports Management')}
              </h1>
              <p className="text-gray-600 mt-1">
                {t('reportsManagement.description', 'Generate and manage enterprise reports')}
              </p>
            </div>
          <p className="text-muted-foreground mt-2">
            Generate comprehensive reports and analytics from your enterprise data
          </p>
        </div>
        <div className="flex gap-2">
          <Dialog open={showCustomDialog} onOpenChange={setShowCustomDialog}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                Custom Report
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create Custom Report</DialogTitle>
                <DialogDescription>
                  Define a custom SQL query to generate specialized reports
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="title">Report Title</Label>
                  <Input
                    id="title"
                    value={customQuery.title}
                    onChange={(e) => setCustomQuery(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Enter report title"
                  />
                </div>
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Input
                    id="description"
                    value={customQuery.description}
                    onChange={(e) => setCustomQuery(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Enter report description"
                  />
                </div>
                <div>
                  <Label htmlFor="query">SQL Query</Label>
                  <Textarea
                    id="query"
                    value={customQuery.query}
                    onChange={(e) => setCustomQuery(prev => ({ ...prev, query: e.target.value }))}
                    placeholder="SELECT * FROM users WHERE..."
                    rows={8}
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setShowCustomDialog(false)}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleGenerateCustomReport}
                    disabled={generateCustomReportMutation.isPending}
                  >
                    {generateCustomReportMutation.isPending ? "Generating..." : "Generate Report"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs defaultValue="generator" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="generator">Report Generator</TabsTrigger>
          <TabsTrigger value="results">Results</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="generator" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Generate Standard Reports</CardTitle>
              <CardDescription>
                Select from predefined report types and apply filters
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {reportTypes.map((reportType) => (
                  <Card 
                    key={reportType.id} 
                    className={`cursor-pointer transition-all ${
                      selectedReportType === reportType.id 
                        ? 'ring-2 ring-primary bg-primary/5' 
                        : 'hover:bg-accent'
                    }`}
                    onClick={() => setSelectedReportType(reportType.id)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0">
                          {getCategoryIcon(reportType.category)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-sm">{reportType.name}</h3>
                          <p className="text-xs text-muted-foreground mt-1">
                            {reportType.description}
                          </p>
                          <div className="mt-2">
                            <Badge 
                              variant="secondary" 
                              className={`text-xs ${getCategoryColor(reportType.category)}`}
                            >
                              {reportType.category}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
                <div className="space-y-2">
                  <Label>Date Range</Label>
                  <div className="flex gap-2">
                    <Input
                      type="date"
                      value={dateRange.start}
                      onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                    />
                    <Input
                      type="date"
                      value={dateRange.end}
                      onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Department Filter</Label>
                  <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Departments" />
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

              <div className="flex justify-end">
                <Button 
                  onClick={handleGenerateReport}
                  disabled={generateReportMutation.isPending || !selectedReportType}
                >
                  <Play className="h-4 w-4 mr-2" />
                  {generateReportMutation.isPending ? "Generating..." : "Generate Report"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="results" className="space-y-6">
          {generatedReport ? (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>{generatedReport.title}</CardTitle>
                    <CardDescription>{generatedReport.description}</CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      onClick={() => exportCSVMutation.mutate(generatedReport)}
                      disabled={exportCSVMutation.isPending}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Export CSV
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                  <div className="text-center p-4 bg-primary/10 rounded-lg">
                    <div className="text-2xl font-bold text-primary">
                      {generatedReport.metadata.recordCount}
                    </div>
                    <div className="text-sm text-muted-foreground">Total Records</div>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">
                      {new Date(generatedReport.metadata.generatedAt).toLocaleDateString()}
                    </div>
                    <div className="text-sm text-muted-foreground">Generated Date</div>
                  </div>
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">
                      {generatedReport.metadata.generatedBy}
                    </div>
                    <div className="text-sm text-muted-foreground">Generated By</div>
                  </div>
                  <div className="text-center p-4 bg-orange-50 rounded-lg">
                    <div className="text-2xl font-bold text-orange-600">
                      <Badge className={getCategoryColor(generatedReport.type)}>
                        {generatedReport.type}
                      </Badge>
                    </div>
                    <div className="text-sm text-muted-foreground">Report Type</div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Report Data</h3>
                  <ScrollArea className="h-96 w-full border rounded-lg">
                    <div className="p-4">
                      <pre className="text-sm">
                        {JSON.stringify(generatedReport.data, null, 2)}
                      </pre>
                    </div>
                  </ScrollArea>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No Report Generated</h3>
                <p className="text-muted-foreground">
                  Generate a report using the Report Generator tab to view results here.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Report History</CardTitle>
              <CardDescription>
                View previously generated reports and their status
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {reportHistory.map((report) => (
                  <div 
                    key={report.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex-shrink-0">
                        <FileText className="h-5 w-5 text-muted-foreground" />
                      </div>
                      <div>
                        <h4 className="font-medium">{report.title}</h4>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline" className="text-xs">
                            {report.type}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {report.recordCount} records
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="text-sm text-muted-foreground">
                          {new Date(report.generatedAt).toLocaleDateString()}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          by {report.generatedBy}
                        </div>
                      </div>
                      <Badge className={getStatusColor(report.status)}>
                        {report.status}
                      </Badge>
                    </div>
                  </div>
                ))}
                {reportHistory.length === 0 && (
                  <div className="text-center py-8">
                    <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No Reports Yet</h3>
                    <p className="text-muted-foreground">
                      Generate your first report to see it appear in the history.
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
        </div>
    </UnifiedLayout>
  );
}