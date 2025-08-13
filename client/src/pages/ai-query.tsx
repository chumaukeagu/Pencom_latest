import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Brain, Sparkles, Search, BarChart3, Database, Clock, Info } from "lucide-react";
import UnifiedLayout from "@/components/unified-layout";
import { useI18n } from "@/lib/i18n";

interface QueryResult {
  query: string;
  structuredQuery: any;
  results: any[];
  summary: {
    totalRecords: number;
    keyInsights: string[];
    trends: string[];
    recommendations: string[];
    confidence: number;
  };
}

export default function AIQuery() {
  const [queryText, setQueryText] = useState("");
  const [queryResult, setQueryResult] = useState<QueryResult | null>(null);
  const { toast } = useToast();
  const { t } = useI18n();

  const executeQueryMutation = useMutation({
    mutationFn: async (naturalLanguageQuery: string) => {
      const response = await apiRequest("POST", "/api/data-integration/query/advanced", {
        naturalLanguageQuery,
        context: "Enterprise data analysis"
      });
      return response.json();
    },
    onSuccess: (data: QueryResult) => {
      setQueryResult(data);
      toast({
        title: "Query Executed Successfully",
        description: `Found ${data.results.length} relevant records from your query.`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Query Failed",
        description: error.message || "Failed to process your natural language query.",
        variant: "destructive",
      });
    }
  });

  const handleExecuteQuery = () => {
    if (!queryText.trim()) {
      toast({
        title: "Query Required",
        description: "Please enter a question about your data.",
        variant: "destructive",
      });
      return;
    }
    executeQueryMutation.mutate(queryText);
  };

  const exampleQueries = [
    "Show me security incidents from last week",
    "Which policies are accessed most frequently?",
    "Find conversations about employee support services",
    "What are the trending topics in departmental discussions?",
    "Who are the most active users in the system?",
    "What documents were uploaded in the last month?"
  ];

  return (
    <UnifiedLayout title={t('aiQuery.title', 'AI-Powered Data Query')}>
      <div className="p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center">
                <Brain className="h-6 w-6 mr-2" />
                {t('aiQuery.title', 'AI-Powered Data Query')}
              </h1>
              <p className="text-gray-600 mt-1">
                {t('aiQuery.description', 'Ask questions about your enterprise data using natural language')}
              </p>
            </div>
          </div>

      <Alert className="bg-blue-50 border-blue-200">
        <Info className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-700">
          <strong>Smart Data Analysis:</strong> The AI will search across all your databases, 
          documents, and conversations to provide comprehensive insights based on your questions.
        </AlertDescription>
      </Alert>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Query Input */}
        <Card className="bg-white border border-gray-200">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-gray-900">
              <Brain className="h-5 w-5 text-blue-600" />
              <span>Ask Your Question</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="query-text" className="text-gray-700 font-medium">
                Natural Language Query
              </Label>
              <Textarea
                id="query-text"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="Ask any question about your enterprise data..."
                rows={6}
                className="bg-white border border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              />
            </div>

            <Button
              onClick={handleExecuteQuery}
              disabled={executeQueryMutation.isPending || !queryText.trim()}
              className="w-full bg-blue-600 text-white hover:bg-blue-700"
            >
              {executeQueryMutation.isPending ? (
                <>
                  <Brain className="h-4 w-4 mr-2 animate-pulse" />
                  Processing Query...
                </>
              ) : (
                <>
                  <Search className="h-4 w-4 mr-2" />
                  Execute AI Query
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Example Queries */}
        <Card className="bg-white border border-gray-200">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-gray-900">
              <Sparkles className="h-5 w-5 text-purple-600" />
              <span>Example Queries</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-gray-600 mb-4">
              Try these example questions to get started:
            </p>
            <div className="space-y-2">
              {exampleQueries.map((query, index) => (
                <Button
                  key={index}
                  variant="outline"
                  className="w-full text-left justify-start bg-gray-50 hover:bg-gray-100 border-gray-200 text-gray-700"
                  onClick={() => setQueryText(query)}
                >
                  <span className="text-sm">{query}</span>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Query Results */}
      {queryResult && (
        <div className="space-y-6">
          <h2 className="text-2xl font-bold text-gray-900">Query Results</h2>
          
          {/* Summary Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="bg-white border border-gray-200">
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <Database className="h-5 w-5 text-blue-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-600">Records Found</p>
                    <p className="text-xl font-bold text-gray-900">{queryResult.results.length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-white border border-gray-200">
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <BarChart3 className="h-5 w-5 text-green-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-600">Confidence</p>
                    <p className="text-xl font-bold text-gray-900">
                      {(queryResult.summary.confidence * 100).toFixed(0)}%
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-white border border-gray-200">
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <Sparkles className="h-5 w-5 text-purple-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-600">Key Insights</p>
                    <p className="text-xl font-bold text-gray-900">{queryResult.summary.keyInsights.length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-white border border-gray-200">
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <Clock className="h-5 w-5 text-orange-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Records</p>
                    <p className="text-xl font-bold text-gray-900">{queryResult.summary.totalRecords}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Insights and Recommendations */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="bg-white border border-gray-200">
              <CardHeader>
                <CardTitle className="text-gray-900">Key Insights</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {queryResult.summary.keyInsights.map((insight, index) => (
                    <div key={index} className="flex items-start space-x-2">
                      <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                        {index + 1}
                      </Badge>
                      <p className="text-sm text-gray-700">{insight}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border border-gray-200">
              <CardHeader>
                <CardTitle className="text-gray-900">Recommendations</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {queryResult.summary.recommendations.map((recommendation, index) => (
                    <div key={index} className="flex items-start space-x-2">
                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                        {index + 1}
                      </Badge>
                      <p className="text-sm text-gray-700">{recommendation}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Raw Results Preview */}
          {queryResult.results.length > 0 && (
            <Card className="bg-white border border-gray-200">
              <CardHeader>
                <CardTitle className="text-gray-900">Data Preview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-gray-50 rounded-lg p-4 max-h-64 overflow-y-auto">
                  <pre className="text-sm text-gray-800">
                    {JSON.stringify(queryResult.results.slice(0, 3), null, 2)}
                  </pre>
                  {queryResult.results.length > 3 && (
                    <p className="text-sm text-gray-600 mt-2">
                      ... and {queryResult.results.length - 3} more records
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
        </div>
      </div>
    </UnifiedLayout>
  );
}