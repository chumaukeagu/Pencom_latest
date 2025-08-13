import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  Shield, 
  Eye, 
  EyeOff, 
  Plus, 
  Trash2, 
  Download, 
  Upload,
  TestTube,
  BarChart3,
  FileText,
  AlertTriangle,
  CheckCircle,
  Clock,
  Globe,
  Zap,
  Lock,
  Settings
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import UnifiedLayout from '@/components/unified-layout';
import { useI18n } from '@/lib/i18n';

interface RedactionRule {
  id: string;
  name: string;
  pattern: string;
  type: 'regex' | 'ner' | 'predefined';
  category: 'pii' | 'phi' | 'financial' | 'custom';
  industry?: string;
  department?: string;
  priority: number;
  enabled: boolean;
  maskingFormat: 'redacted' | 'masked' | 'generic' | 'partial';
  customMask?: string;
  confidence?: number;
}

interface DetectedEntity {
  text: string;
  type: string;
  category: 'pii' | 'phi' | 'financial' | 'custom';
  start: number;
  end: number;
  confidence: number;
  redactedValue: string;
  ruleId: string;
}

interface RedactionResult {
  id: string;
  originalText: string;
  redactedText: string;
  entities: DetectedEntity[];
  confidence: number;
  language: string;
  timestamp: Date;
}

interface RedactionStatistics {
  totalRedactions: number;
  activeRules: number;
  totalRules: number;
  redactionsByTimeframe: {
    lastDay: number;
    lastWeek: number;
    lastMonth: number;
  };
}

interface ComplianceReport {
  totalRedactions: number;
  averageConfidence: number;
  recentActivity: any[];
  byConfidence: Record<string, number>;
}

export default function RedactionManagement() {
  const [testText, setTestText] = useState('John Doe called from 555-123-4567 about his SSN 123-45-6789 and credit card ending in 1234.');
  const [selectedRule, setSelectedRule] = useState<string>('');
  const [previewMode, setPreviewMode] = useState(true);
  const [newRule, setNewRule] = useState<Partial<RedactionRule>>({
    type: 'regex',
    category: 'pii',
    priority: 1,
    enabled: true,
    maskingFormat: 'redacted'
  });
  const [redactionResult, setRedactionResult] = useState<RedactionResult | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { t } = useI18n();

  // Fetch redaction rules
  const { data: rules = [], isLoading: rulesLoading } = useQuery<RedactionRule[]>({
    queryKey: ['/api/redaction/rules'],
  });

  // Fetch statistics
  const { data: statistics, error: statsError } = useQuery<RedactionStatistics>({
    queryKey: ['/api/redaction/statistics'],
    retry: 1,
    staleTime: 30000,
  });

  // Fetch compliance report
  const { data: complianceReport, error: complianceError } = useQuery<ComplianceReport>({
    queryKey: ['/api/redaction/compliance-report'],
    retry: 1,
    staleTime: 30000,
  });

  // Test redaction mutation
  const testRedactionMutation = useMutation({
    mutationFn: async () => {
      try {
        const response = await apiRequest('POST', '/api/redaction/process', {
          text: testText,
          previewMode,
          config: {
            confidenceThreshold: 0.5,
            strictMode: false
          }
        });
        
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.message || `Authentication failed. Please log in as an administrator to access redaction features.`);
        }
        
        return response.json();
      } catch (error: any) {
        if (error.message.includes('Authentication') || error.message.includes('Access denied')) {
          throw new Error('Administrator access required for redaction testing. Please log in with admin credentials.');
        }
        throw error;
      }
    },
    onSuccess: (data) => {
      if (previewMode) {
        setRedactionResult({
          id: 'test',
          originalText: testText,
          redactedText: testText,
          entities: data.entities,
          confidence: 0.8,
          language: 'en',
          timestamp: new Date()
        });
      } else {
        setRedactionResult(data);
      }
      toast({
        title: "Redaction test completed",
        description: `${previewMode ? 'Analyzed' : 'Redacted'} text successfully`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Test failed",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Add rule mutation
  const addRuleMutation = useMutation({
    mutationFn: async (rule: Partial<RedactionRule>) => {
      const response = await apiRequest('POST', '/api/redaction/rules', rule);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/redaction/rules'] });
      setNewRule({
        type: 'regex',
        category: 'pii',
        priority: 1,
        enabled: true,
        maskingFormat: 'redacted'
      });
      toast({
        title: "Rule added",
        description: "Redaction rule has been created successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to add rule",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Delete rule mutation
  const deleteRuleMutation = useMutation({
    mutationFn: async (ruleId: string) => {
      await apiRequest('DELETE', `/api/redaction/rules/${ruleId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/redaction/rules'] });
      toast({
        title: "Rule deleted",
        description: "Redaction rule has been removed",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to delete rule",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Toggle rule mutation
  const toggleRuleMutation = useMutation({
    mutationFn: async ({ ruleId, enabled }: { ruleId: string; enabled: boolean }) => {
      await apiRequest('PUT', `/api/redaction/rules/${ruleId}`, { enabled });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/redaction/rules'] });
    }
  });

  const handleAddRule = () => {
    if (!newRule.name || !newRule.pattern) {
      toast({
        title: "Missing information",
        description: "Name and pattern are required",
        variant: "destructive",
      });
      return;
    }
    addRuleMutation.mutate(newRule);
  };

  const handleExportRules = async () => {
    try {
      const response = await fetch('/api/redaction/rules/export', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'redaction-rules.json';
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      toast({
        title: "Export failed",
        description: "Could not export redaction rules",
        variant: "destructive",
      });
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'pii': return <Lock className="h-4 w-4" />;
      case 'phi': return <Shield className="h-4 w-4" />;
      case 'financial': return <BarChart3 className="h-4 w-4" />;
      default: return <Settings className="h-4 w-4" />;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'pii': return 'bg-blue-500';
      case 'phi': return 'bg-red-500';
      case 'financial': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <UnifiedLayout title={t('redactionManagement.title', 'AI Redaction Management')}>
      <div className="p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center">
                <Shield className="h-6 w-6 mr-2" />
                {t('redactionManagement.title', 'AI Redaction Management')}
              </h1>
              <p className="text-gray-600 mt-1">
                {t('redactionManagement.description', 'Advanced PII/PHI detection and redaction with real-time processing')}
              </p>
            </div>
          </div>

      {/* Error Messages */}
      {(statsError || complianceError) && (
        <Alert variant="destructive" className="mb-4">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            {statsError ? 'Failed to load statistics. Please ensure you have administrator access.' : 
             complianceError ? 'Failed to load compliance data. Please ensure you have administrator access.' : 
             'Error loading redaction data.'}
          </AlertDescription>
        </Alert>
      )}

      {/* Statistics Cards */}
      {statistics && !statsError && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="bg-white border border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center space-x-3">
                <div className="bg-blue-50 p-2 rounded-lg">
                  <Zap className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Redactions</p>
                  <p className="text-2xl font-bold text-gray-900">{statistics.totalRedactions}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white border border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center space-x-3">
                <div className="bg-green-50 p-2 rounded-lg">
                  <Settings className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Rules</p>
                  <p className="text-2xl font-bold text-gray-900">{statistics.activeRules}/{statistics.totalRules}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white border border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center space-x-3">
                <div className="bg-orange-50 p-2 rounded-lg">
                  <Clock className="h-5 w-5 text-orange-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Last 24h</p>
                  <p className="text-2xl font-bold text-gray-900">{statistics.redactionsByTimeframe.lastDay}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white border border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center space-x-3">
                <div className="bg-purple-50 p-2 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Compliance Score</p>
                  <p className="text-2xl font-bold text-gray-900">{complianceReport ? (complianceReport.averageConfidence * 100).toFixed(1) : 0}%</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs defaultValue="test" className="space-y-6">
        <TabsList className="bg-white border border-gray-200">
          <TabsTrigger value="test" className="flex items-center space-x-2">
            <TestTube className="h-4 w-4" />
            <span>Test & Preview</span>
          </TabsTrigger>
          <TabsTrigger value="rules" className="flex items-center space-x-2">
            <Settings className="h-4 w-4" />
            <span>Redaction Rules</span>
          </TabsTrigger>
          <TabsTrigger value="compliance" className="flex items-center space-x-2">
            <BarChart3 className="h-4 w-4" />
            <span>Compliance Report</span>
          </TabsTrigger>
          <TabsTrigger value="audit" className="flex items-center space-x-2">
            <FileText className="h-4 w-4" />
            <span>Audit Log</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="test" className="space-y-6">
          {/* Authentication Notice */}
          <Alert className="bg-blue-50 border-blue-200">
            <Shield className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-700">
              <strong>Administrator Access Required:</strong> Redaction testing requires administrator privileges. 
              Please log in with admin credentials to test the AI redaction features.
            </AlertDescription>
          </Alert>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Test Input */}
            <Card className="bg-white border border-gray-200">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 text-gray-900">
                  <TestTube className="h-5 w-5 text-blue-600" />
                  <span>Redaction Testing</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="test-text" className="text-gray-700 font-medium">Test Text</Label>
                  <Textarea
                    id="test-text"
                    value={testText}
                    onChange={(e) => setTestText(e.target.value)}
                    placeholder="Enter text to test redaction... Example: John Doe called from 555-123-4567 about his SSN 123-45-6789"
                    rows={6}
                    className="bg-white border border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Switch
                      checked={previewMode}
                      onCheckedChange={setPreviewMode}
                    />
                    <Label>Preview Mode (no redaction)</Label>
                  </div>
                  
                  <Button
                    onClick={() => testRedactionMutation.mutate()}
                    disabled={testRedactionMutation.isPending || !testText}
                    className="bg-blue-600 text-white hover:bg-blue-700"
                  >
                    {testRedactionMutation.isPending ? (
                      <>
                        <Zap className="h-4 w-4 mr-2 animate-pulse" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <Eye className="h-4 w-4 mr-2" />
                        {previewMode ? 'Analyze' : 'Redact'} Text
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Test Results */}
            <Card className="bg-white border border-gray-200">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-gray-900">
                    <FileText className="h-5 w-5 text-green-600" />
                    <span>Results</span>
                  </div>
                  {redactionResult && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowOriginal(!showOriginal)}
                      className="bg-white border border-gray-300 hover:bg-gray-50"
                    >
                      {showOriginal ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {redactionResult ? (
                  <>
                    <div className="space-y-2">
                      <Label className="text-gray-700 font-medium">Processed Text</Label>
                      <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                        <p className="text-sm font-mono text-gray-900">
                          {showOriginal ? redactionResult.originalText : redactionResult.redactedText}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-gray-700 font-medium">Detected Entities ({redactionResult.entities.length})</Label>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {redactionResult.entities.map((entity, index) => (
                          <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
                            <div className="flex items-center space-x-3">
                              <div className="text-gray-600">
                                {getCategoryIcon(entity.category)}
                              </div>
                              <div>
                                <p className="text-sm font-medium text-gray-900">{entity.type}</p>
                                <p className="text-xs text-gray-600">
                                  {showOriginal ? entity.text : entity.redactedValue}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Badge variant="outline" className={`${getCategoryColor(entity.category)} text-white text-xs border-0`}>
                                {entity.category.toUpperCase()}
                              </Badge>
                              <Badge variant="secondary" className="text-xs bg-gray-200 text-gray-800">
                                {(entity.confidence * 100).toFixed(0)}%
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                      <div className="flex items-center space-x-1">
                        <Globe className="h-4 w-4" />
                        <span>Language: {redactionResult.language}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <BarChart3 className="h-4 w-4" />
                        <span>Confidence: {(redactionResult.confidence * 100).toFixed(1)}%</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-center p-8 text-muted-foreground">
                    <TestTube className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Enter text above and click analyze to see redaction results</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="rules" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Add New Rule */}
            <Card className="glass-morphism border-white/20">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Plus className="h-5 w-5" />
                  <span>Add New Rule</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="rule-name">Rule Name</Label>
                  <Input
                    id="rule-name"
                    value={newRule.name || ''}
                    onChange={(e) => setNewRule(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g., Credit Card Detection"
                    className="glass-morphism border-white/20"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="rule-pattern">Pattern (Regex)</Label>
                  <Textarea
                    id="rule-pattern"
                    value={newRule.pattern || ''}
                    onChange={(e) => setNewRule(prev => ({ ...prev, pattern: e.target.value }))}
                    placeholder="e.g., \b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b"
                    rows={3}
                    className="glass-morphism border-white/20 font-mono text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Category</Label>
                    <Select 
                      value={newRule.category} 
                      onValueChange={(value) => setNewRule(prev => ({ ...prev, category: value as any }))}
                    >
                      <SelectTrigger className="glass-morphism border-white/20">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pii">PII</SelectItem>
                        <SelectItem value="phi">PHI</SelectItem>
                        <SelectItem value="financial">Financial</SelectItem>
                        <SelectItem value="custom">Custom</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Masking Format</Label>
                    <Select 
                      value={newRule.maskingFormat} 
                      onValueChange={(value) => setNewRule(prev => ({ ...prev, maskingFormat: value as any }))}
                    >
                      <SelectTrigger className="glass-morphism border-white/20">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="redacted">[REDACTED]</SelectItem>
                        <SelectItem value="masked">***masked***</SelectItem>
                        <SelectItem value="generic">[TYPE]</SelectItem>
                        <SelectItem value="partial">Partial hiding</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="custom-mask">Custom Mask (optional)</Label>
                  <Input
                    id="custom-mask"
                    value={newRule.customMask || ''}
                    onChange={(e) => setNewRule(prev => ({ ...prev, customMask: e.target.value }))}
                    placeholder="e.g., [CREDIT_CARD] or ****-{last4}"
                    className="glass-morphism border-white/20"
                  />
                </div>

                <Button
                  onClick={handleAddRule}
                  disabled={addRuleMutation.isPending}
                  className="w-full gradient-primary text-white hover-lift"
                >
                  {addRuleMutation.isPending ? (
                    <>
                      <Plus className="h-4 w-4 mr-2 animate-spin" />
                      Adding...
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Rule
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Rules List */}
            <div className="lg:col-span-2">
              <Card className="glass-morphism border-white/20">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center space-x-2">
                      <Settings className="h-5 w-5" />
                      <span>Active Rules ({rules.filter(r => r.enabled).length}/{rules.length})</span>
                    </CardTitle>
                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleExportRules}
                        className="glass-morphism border-white/20"
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Export
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        className="glass-morphism border-white/20"
                      >
                        <Upload className="h-4 w-4 mr-2" />
                        Import
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {rules.map((rule) => (
                      <div key={rule.id} className="flex items-center justify-between p-3 bg-white/5 rounded glass-morphism border border-white/10">
                        <div className="flex items-center space-x-3">
                          <Switch
                            checked={rule.enabled}
                            onCheckedChange={(enabled) => toggleRuleMutation.mutate({ ruleId: rule.id, enabled })}
                          />
                          <div className="flex items-center space-x-2">
                            {getCategoryIcon(rule.category)}
                            <div>
                              <p className="font-medium">{rule.name}</p>
                              <p className="text-xs text-muted-foreground font-mono">{rule.pattern}</p>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge variant="outline" className={`${getCategoryColor(rule.category)} text-white text-xs`}>
                            {rule.category.toUpperCase()}
                          </Badge>
                          <Badge variant="secondary" className="text-xs">
                            P{rule.priority}
                          </Badge>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteRuleMutation.mutate(rule.id)}
                            className="text-red-500 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="compliance" className="space-y-6">
          <Card className="glass-morphism border-white/20">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <BarChart3 className="h-5 w-5" />
                <span>Compliance Dashboard</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {complianceReport && !complianceError ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-blue-600">{complianceReport.totalRedactions}</p>
                      <p className="text-sm text-muted-foreground">Total Redactions</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-green-600">{(complianceReport.averageConfidence * 100).toFixed(1)}%</p>
                      <p className="text-sm text-muted-foreground">Average Confidence</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-purple-600">{complianceReport.recentActivity.length}</p>
                      <p className="text-sm text-muted-foreground">Recent Activities</p>
                    </div>
                  </div>

                  <Separator />

                  <div>
                    <h3 className="text-lg font-medium mb-4">Confidence Distribution</h3>
                    <div className="space-y-2">
                      {Object.entries(complianceReport.byConfidence).map(([range, count]) => (
                        <div key={range} className="flex items-center space-x-4">
                          <div className="w-24 text-sm">{range}</div>
                          <Progress value={(Number(count) / complianceReport.totalRedactions) * 100} className="flex-1" />
                          <div className="w-12 text-sm text-right">{Number(count)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center p-8 text-muted-foreground">
                  <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>{complianceError ? 'Unable to load compliance data' : 'No compliance data available yet'}</p>
                  {complianceError && (
                    <p className="text-sm text-red-500 mt-2">Please check your administrator permissions</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="audit" className="space-y-6">
          <Card className="glass-morphism border-white/20">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <FileText className="h-5 w-5" />
                <span>Audit Trail</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center p-8 text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Audit log feature coming soon</p>
                <p className="text-sm">All redaction activities will be logged here for compliance</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={(e) => {
          // Handle file import logic here
          console.log('Import file:', e.target.files?.[0]);
        }}
      />
        </div>
      </div>
    </UnifiedLayout>
  );
}