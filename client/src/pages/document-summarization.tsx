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
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  FileText, 
  Search, 
  Brain, 
  Clock, 
  Users, 
  Target, 
  CheckCircle, 
  AlertCircle, 
  BarChart3, 
  Download, 
  Sparkles,
  BookOpen,
  Eye,
  Settings,
  Zap
} from "lucide-react";
import UnifiedLayout from "@/components/unified-layout";
import { useI18n } from "@/lib/i18n";

interface Document {
  id: number;
  title: string;
  category: string;
  fileSize: number;
  uploadedAt: Date;
  wordCount: number;
  canSummarize: boolean;
}

interface DocumentSummary {
  id: string;
  documentId: number;
  title: string;
  originalLength: number;
  summaryLength: number;
  keyPoints: string[];
  mainTopics: string[];
  actionItems: string[];
  compliance: {
    requirements: string[];
    obligations: string[];
    deadlines: string[];
  };
  relevantDepartments: string[];
  summary: string;
  executiveSummary: string;
  technicalSummary: string;
  confidence: number;
  language: string;
  generatedAt: Date;
  metadata: {
    wordCount: number;
    readingTime: number;
    complexity: 'low' | 'medium' | 'high';
    documentType: string;
    lastUpdated: Date;
  };
}

interface Template {
  id: string;
  name: string;
  description: string;
  summaryType: string;
  targetLength: string;
  includeActionItems?: boolean;
  includeCompliance?: boolean;
  focusAreas?: string[];
}

export default function DocumentSummarization() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [customFocusAreas, setCustomFocusAreas] = useState("");
  const [currentSummary, setCurrentSummary] = useState<DocumentSummary | null>(null);
  const [activeTab, setActiveTab] = useState("documents");
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t } = useI18n();

  // Fetch available documents
  const { data: documents = [], isLoading: documentsLoading } = useQuery({
    queryKey: ["/api/document-summarization/documents"],
    enabled: true
  });

  // Fetch summarization templates
  const { data: templates = [], isLoading: templatesLoading } = useQuery({
    queryKey: ["/api/document-summarization/templates"],
    enabled: true
  });

  // Fetch summarization statistics
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/document-summarization/stats"],
    enabled: true
  });

  // Search documents
  const { data: searchResults = [], isLoading: searchLoading } = useQuery({
    queryKey: ["/api/document-summarization/documents/search", searchQuery],
    enabled: searchQuery.length > 2
  });

  // Generate summary mutation
  const generateSummaryMutation = useMutation({
    mutationFn: async (params: {
      documentId: number;
      summaryType: string;
      targetLength: string;
      focusAreas?: string[];
      includeActionItems?: boolean;
      includeCompliance?: boolean;
    }) => {
      const response = await apiRequest("POST", "/api/document-summarization/summarize", params);
      return response.json();
    },
    onSuccess: (data) => {
      setCurrentSummary(data);
      setActiveTab("summary");
      toast({
        title: "Summary Generated",
        description: `Successfully generated ${data.metadata.complexity} complexity summary with ${data.confidence * 100}% confidence.`
      });
    },
    onError: (error) => {
      toast({
        title: "Summarization Failed",
        description: error.message || "Failed to generate document summary",
        variant: "destructive"
      });
    }
  });

  // Quick summarize mutation
  const quickSummarizeMutation = useMutation({
    mutationFn: async (params: { documentId: number; template: string }) => {
      const response = await apiRequest("POST", "/api/document-summarization/quick-summarize", params);
      return response.json();
    },
    onSuccess: (data) => {
      setCurrentSummary(data);
      setActiveTab("summary");
      toast({
        title: "Quick Summary Generated",
        description: `Generated ${data.metadata.complexity} complexity summary in ${data.metadata.readingTime} minutes reading time.`
      });
    },
    onError: (error) => {
      toast({
        title: "Quick Summary Failed",
        description: error.message || "Failed to generate quick summary",
        variant: "destructive"
      });
    }
  });

  const handleGenerateSummary = () => {
    if (!selectedDocument || !selectedTemplate) {
      toast({
        title: "Selection Required",
        description: "Please select both a document and a template",
        variant: "destructive"
      });
      return;
    }

    const focusAreas = customFocusAreas
      ? customFocusAreas.split(',').map(area => area.trim()).filter(area => area)
      : selectedTemplate.focusAreas || [];

    generateSummaryMutation.mutate({
      documentId: selectedDocument.id,
      summaryType: selectedTemplate.summaryType,
      targetLength: selectedTemplate.targetLength,
      focusAreas,
      includeActionItems: selectedTemplate.includeActionItems,
      includeCompliance: selectedTemplate.includeCompliance
    });
  };

  const handleQuickSummarize = (documentId: number, templateId: string) => {
    quickSummarizeMutation.mutate({
      documentId,
      template: templateId
    });
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (date: Date | string): string => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getComplexityColor = (complexity: string): string => {
    switch (complexity) {
      case 'low': return 'bg-green-100 text-green-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'high': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const displayedDocuments = searchQuery.length > 2 ? searchResults : documents;

  return (
    <UnifiedLayout title={t('documentSummarization.title', 'Document Summarization')}>
      <div className="p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center">
                <FileText className="h-6 w-6 mr-2" />
                {t('documentSummarization.title', 'Document Summarization')}
              </h1>
              <p className="text-gray-600 mt-1">
                {t('documentSummarization.description', 'AI-powered document analysis and summarization')}
              </p>
            </div>
          </div>

      {/* Features and Status */}
      <div className="flex items-center justify-center gap-4 mb-6">
        <Badge variant="outline" className="flex items-center gap-1">
          <Brain className="h-3 w-3" />
          AI Powered
        </Badge>
        <Badge variant="outline" className="flex items-center gap-1">
          <Sparkles className="h-3 w-3" />
          Enterprise Ready
        </Badge>
        <Badge variant="outline" className="flex items-center gap-1">
          <BookOpen className="h-3 w-3" />
          Policy Analysis
        </Badge>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Documents</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalDocuments || 0}</div>
            <p className="text-xs text-muted-foreground">Available for analysis</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Summarizable</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.availableForSummarization || 0}</div>
            <p className="text-xs text-muted-foreground">Ready for AI processing</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Words</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalWords?.toLocaleString() || 0}</div>
            <p className="text-xs text-muted-foreground">Across all documents</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Average Length</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.averageWordCount?.toLocaleString() || 0}</div>
            <p className="text-xs text-muted-foreground">Words per document</p>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="documents" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Documents
          </TabsTrigger>
          <TabsTrigger value="templates" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Templates
          </TabsTrigger>
          <TabsTrigger value="generate" className="flex items-center gap-2">
            <Zap className="h-4 w-4" />
            Generate
          </TabsTrigger>
          <TabsTrigger value="summary" className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            Summary
          </TabsTrigger>
        </TabsList>

        <TabsContent value="documents" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Available Documents</CardTitle>
              <CardDescription>
                Select documents to analyze and summarize with AI
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Search className="h-4 w-4 text-gray-500" />
                  <Input
                    placeholder="Search documents..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="flex-1"
                  />
                </div>

                <div className="grid gap-2">
                  {documentsLoading ? (
                    <div className="text-center py-8">
                      <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
                      <p className="text-sm text-gray-500 mt-2">Loading documents...</p>
                    </div>
                  ) : displayedDocuments.length === 0 ? (
                    <div className="text-center py-8">
                      <FileText className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                      <p className="text-sm text-gray-500">No documents found</p>
                    </div>
                  ) : (
                    displayedDocuments.map((doc: Document) => (
                      <div
                        key={doc.id}
                        className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                          selectedDocument?.id === doc.id
                            ? 'border-primary bg-primary/5'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                        onClick={() => setSelectedDocument(doc)}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="font-medium">{doc.title}</h3>
                            <div className="flex items-center gap-4 text-sm text-gray-500 mt-1">
                              <span className="flex items-center gap-1">
                                <FileText className="h-3 w-3" />
                                {doc.category}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {formatDate(doc.uploadedAt)}
                              </span>
                              <span>{formatFileSize(doc.fileSize)}</span>
                              <span>{doc.wordCount.toLocaleString()} words</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {doc.canSummarize ? (
                              <Badge variant="outline" className="text-green-600">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Ready
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-red-600">
                                <AlertCircle className="h-3 w-3 mr-1" />
                                Too Short
                              </Badge>
                            )}
                            <div className="flex gap-1">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleQuickSummarize(doc.id, 'executive');
                                }}
                                disabled={!doc.canSummarize || quickSummarizeMutation.isPending}
                              >
                                <Sparkles className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="templates" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Summarization Templates</CardTitle>
              <CardDescription>
                Choose a template that best fits your summarization needs
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4">
                {templatesLoading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
                    <p className="text-sm text-gray-500 mt-2">Loading templates...</p>
                  </div>
                ) : (
                  templates.map((template: Template) => (
                    <div
                      key={template.id}
                      className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                        selectedTemplate?.id === template.id
                          ? 'border-primary bg-primary/5'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => setSelectedTemplate(template)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-medium">{template.name}</h3>
                          <p className="text-sm text-gray-600 mt-1">{template.description}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge variant="outline">{template.summaryType}</Badge>
                            <Badge variant="outline">{template.targetLength}</Badge>
                            {template.includeActionItems && (
                              <Badge variant="outline">Action Items</Badge>
                            )}
                            {template.includeCompliance && (
                              <Badge variant="outline">Compliance</Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Target className="h-4 w-4 text-gray-500" />
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="generate" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Generate Summary</CardTitle>
              <CardDescription>
                Configure and generate a custom document summary
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4">
                <div>
                  <Label>Selected Document</Label>
                  <div className="mt-2 p-3 bg-gray-50 rounded-lg">
                    {selectedDocument ? (
                      <div>
                        <p className="font-medium">{selectedDocument.title}</p>
                        <p className="text-sm text-gray-600">
                          {selectedDocument.wordCount.toLocaleString()} words • {selectedDocument.category}
                        </p>
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500">No document selected</p>
                    )}
                  </div>
                </div>

                <div>
                  <Label>Selected Template</Label>
                  <div className="mt-2 p-3 bg-gray-50 rounded-lg">
                    {selectedTemplate ? (
                      <div>
                        <p className="font-medium">{selectedTemplate.name}</p>
                        <p className="text-sm text-gray-600">{selectedTemplate.description}</p>
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500">No template selected</p>
                    )}
                  </div>
                </div>

                <div>
                  <Label htmlFor="focusAreas">Custom Focus Areas (optional)</Label>
                  <Textarea
                    id="focusAreas"
                    placeholder="Enter focus areas separated by commas (e.g., Security, Compliance, Implementation)"
                    value={customFocusAreas}
                    onChange={(e) => setCustomFocusAreas(e.target.value)}
                    className="mt-2"
                  />
                </div>

                <div className="flex justify-end">
                  <Button
                    onClick={handleGenerateSummary}
                    disabled={!selectedDocument || !selectedTemplate || generateSummaryMutation.isPending}
                    className="flex items-center gap-2"
                  >
                    {generateSummaryMutation.isPending ? (
                      <>
                        <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Brain className="h-4 w-4" />
                        Generate Summary
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="summary" className="space-y-4">
          {currentSummary ? (
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <BookOpen className="h-5 w-5" />
                        {currentSummary.title}
                      </CardTitle>
                      <CardDescription>
                        Generated on {formatDate(currentSummary.generatedAt)}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={getComplexityColor(currentSummary.metadata.complexity)}>
                        {currentSummary.metadata.complexity} complexity
                      </Badge>
                      <Badge variant="outline">
                        {Math.round(currentSummary.confidence * 100)}% confidence
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div className="text-center">
                      <div className="text-2xl font-bold">{currentSummary.metadata.readingTime}</div>
                      <div className="text-sm text-gray-500">minutes to read</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold">{currentSummary.metadata.wordCount.toLocaleString()}</div>
                      <div className="text-sm text-gray-500">words in original</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold">{Math.round((currentSummary.summaryLength / currentSummary.originalLength) * 100)}%</div>
                      <div className="text-sm text-gray-500">compression ratio</div>
                    </div>
                  </div>

                  <Tabs defaultValue="executive" className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                      <TabsTrigger value="executive">Executive Summary</TabsTrigger>
                      <TabsTrigger value="detailed">Detailed Summary</TabsTrigger>
                      <TabsTrigger value="technical">Technical Summary</TabsTrigger>
                    </TabsList>
                    <TabsContent value="executive" className="space-y-4">
                      <div className="prose max-w-none">
                        <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                          {currentSummary.executiveSummary}
                        </p>
                      </div>
                    </TabsContent>
                    <TabsContent value="detailed" className="space-y-4">
                      <div className="prose max-w-none">
                        <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                          {currentSummary.summary}
                        </p>
                      </div>
                    </TabsContent>
                    <TabsContent value="technical" className="space-y-4">
                      <div className="prose max-w-none">
                        <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                          {currentSummary.technicalSummary}
                        </p>
                      </div>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Target className="h-4 w-4" />
                      Key Points
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {currentSummary.keyPoints.map((point, index) => (
                        <li key={index} className="flex items-start gap-2">
                          <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                          <span className="text-sm">{point}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      Relevant Departments
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {currentSummary.relevantDepartments.map((dept, index) => (
                        <Badge key={index} variant="outline">{dept}</Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {currentSummary.actionItems.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Zap className="h-4 w-4" />
                      Action Items
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {currentSummary.actionItems.map((item, index) => (
                        <li key={index} className="flex items-start gap-2">
                          <AlertCircle className="h-4 w-4 text-orange-500 mt-0.5 flex-shrink-0" />
                          <span className="text-sm">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {(currentSummary.compliance.requirements.length > 0 || 
                currentSummary.compliance.obligations.length > 0) && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4" />
                      Compliance Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {currentSummary.compliance.requirements.length > 0 && (
                        <div>
                          <h4 className="font-medium mb-2">Requirements</h4>
                          <ul className="space-y-1">
                            {currentSummary.compliance.requirements.map((req, index) => (
                              <li key={index} className="text-sm text-gray-600">{req}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {currentSummary.compliance.obligations.length > 0 && (
                        <div>
                          <h4 className="font-medium mb-2">Obligations</h4>
                          <ul className="space-y-1">
                            {currentSummary.compliance.obligations.map((obligation, index) => (
                              <li key={index} className="text-sm text-gray-600">{obligation}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No Summary Generated</h3>
                <p className="text-gray-600 mb-4">
                  Select a document and template to generate an AI-powered summary
                </p>
                <Button onClick={() => setActiveTab("generate")}>
                  Get Started
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
        </div>
      </div>
    </UnifiedLayout>
  );
}