import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FileText, Upload, Download, Calendar, Search, Filter, Lock } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import DocumentUpload from "@/components/document-upload";
import DragDropZone from "@/components/drag-drop-zone";
import { Link } from "wouter";
import logoPath from "@assets/PenComlogo_1752146298998.png";
import Footer from "@/components/footer";
import { useRoleAccess } from "@/hooks/use-role-access";

interface Policy {
  id: number;
  title: string;
  content: string;
  category: string;
  fileName?: string;
  uploadedAt: string;
  updatedAt: string;
}

export default function DocumentLibrary() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [showQuickUpload, setShowQuickUpload] = useState(false);
  const { canUploadDocuments, userRole } = useRoleAccess();

  const { data: policies = [], isLoading, refetch } = useQuery<Policy[]>({
    queryKey: ["/api/policies"],
  });

  const filteredPolicies = policies.filter(policy => {
    const matchesSearch = policy.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = !selectedCategory || policy.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = Array.from(new Set(policies.map(p => p.category)));

  const handleUploadComplete = () => {
    setShowUpload(false);
    setShowQuickUpload(false);
    refetch();
  };

  const handleQuickFileSelect = (file: File) => {
    // Store the selected file and show upload modal
    setShowUpload(true);
  };

  const formatFileSize = (content: string) => {
    const bytes = new Blob([content]).size;
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  return (
    <div className="min-h-screen flex flex-col">
      <div className="container mx-auto p-6 space-y-6 flex-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <FileText className="h-6 w-6 text-primary" />
            <h1 className="text-3xl font-bold">Document Library</h1>
          </div>
          <div className="flex items-center space-x-4">
            {canUploadDocuments ? (
              <Button onClick={() => setShowUpload(true)}>
                <Upload className="h-4 w-4 mr-2" />
                Upload Document
              </Button>
            ) : (
              <Button disabled variant="outline" className="opacity-50">
                <Lock className="h-4 w-4 mr-2" />
                Upload Restricted
              </Button>
            )}
            <Link href="/" className="flex items-center space-x-3 hover:opacity-80 transition-opacity">
              <img 
                src={logoPath} 
                alt="National Pension Commission" 
                className="w-16 h-16 object-contain"
              />
              <div>
                <h2 className="text-lg font-semibold text-foreground">PenCom HR Assistant</h2>
                <p className="text-sm text-muted-foreground">Policy & Support</p>
              </div>
            </Link>
          </div>
        </div>

        {/* Manager Restriction Notice */}
        {!canUploadDocuments && (
          <Alert>
            <Lock className="h-4 w-4" />
            <AlertDescription>
              Document uploads are restricted to managers within their department. 
              Your current role: <strong>{userRole}</strong>. Contact your manager for document upload assistance.
            </AlertDescription>
          </Alert>
        )}

      {/* Search and Filter */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Search className="h-5 w-5" />
            <span>Search Documents</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex space-x-2">
            <Input
              placeholder="Search documents by title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1"
            />
            <Button variant="outline">
              <Filter className="h-4 w-4 mr-2" />
              Filter
            </Button>
          </div>

          {/* Category Filter */}
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium">Category:</span>
            <Button
              variant={selectedCategory === null ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(null)}
            >
              All
            </Button>
            {categories.map(category => (
              <Button
                key={category}
                variant={selectedCategory === category ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(category)}
              >
                {category}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quick Upload Zone - Only for managers */}
      {canUploadDocuments && (
        <DragDropZone
          onFileSelect={handleQuickFileSelect}
          compact={true}
          className="mb-4"
        />
      )}

      {/* Document Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <FileText className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">Total Documents</p>
                <p className="text-2xl font-bold">{policies.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Filter className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-sm text-muted-foreground">Categories</p>
                <p className="text-2xl font-bold">{categories.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Calendar className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-sm text-muted-foreground">Last Updated</p>
                <p className="text-sm font-medium">
                  {policies.length > 0 ? new Date(Math.max(...policies.map(p => new Date(p.updatedAt).getTime()))).toLocaleDateString() : "N/A"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Search className="h-5 w-5 text-purple-600" />
              <div>
                <p className="text-sm text-muted-foreground">Search Results</p>
                <p className="text-2xl font-bold">{filteredPolicies.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Document List */}
      <Card>
        <CardHeader>
          <CardTitle>All Documents</CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-96">
            {isLoading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="animate-pulse flex items-center space-x-4 p-4 border rounded">
                    <div className="w-10 h-10 bg-muted rounded"></div>
                    <div className="flex-1">
                      <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                      <div className="h-3 bg-muted rounded w-1/2"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredPolicies.length === 0 ? (
              <div className="text-center py-8">
                {policies.length === 0 && canUploadDocuments ? (
                  <DragDropZone
                    onFileSelect={handleQuickFileSelect}
                    className="mx-auto max-w-md"
                  >
                    <div className="space-y-4">
                      <FileText className="h-16 w-16 text-muted-foreground mx-auto opacity-50" />
                      <div>
                        <h3 className="text-lg font-medium text-foreground">No documents yet</h3>
                        <p className="text-muted-foreground">
                          Upload your first document to get started
                        </p>
                      </div>
                    </div>
                  </DragDropZone>
                ) : (
                  <div className="text-muted-foreground">
                    <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No documents found matching your search.</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {filteredPolicies.map((policy) => (
                  <div key={policy.id} className="flex items-center space-x-4 p-4 border rounded hover:bg-muted/50 transition-colors">
                    <div className="w-10 h-10 bg-blue-100 rounded flex items-center justify-center">
                      <FileText className="h-5 w-5 text-blue-600" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium">{policy.title}</h3>
                      <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                        <span>{policy.category}</span>
                        <span>{formatFileSize(policy.content)}</span>
                        <span>Updated {new Date(policy.updatedAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge variant="outline">{policy.category}</Badge>
                      <Button variant="ghost" size="sm">
                        <Download className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Upload Dialog */}
      {showUpload && (
        <DocumentUpload
          onClose={() => setShowUpload(false)}
          onUpload={handleUploadComplete}
        />
      )}
      </div>
      <Footer />
    </div>
  );
}