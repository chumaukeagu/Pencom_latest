import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Search,
  FileText,
  Upload,
  ExternalLink,
  Phone,
  Mail,
  AlertTriangle,
  Clock,
  X
} from "lucide-react";
import DocumentUpload from "./document-upload";
import type { Policy } from "@shared/schema";

interface PolicySidebarProps {
  onMobileClose?: () => void;
}

export default function PolicySidebar({ onMobileClose }: PolicySidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [showUploadModal, setShowUploadModal] = useState(false);

  const { data: policies = [] } = useQuery<Policy[]>({
    queryKey: ["/api/policies"],
  });

  const { data: searchResults = [] } = useQuery<Policy[]>({
    queryKey: ["/api/policies/search", searchQuery],
    enabled: searchQuery.length > 0,
    queryFn: async () => {
      const response = await fetch(`/api/policies/search?q=${encodeURIComponent(searchQuery)}`);
      return response.json();
    },
  });

  const recentPolicies = policies.slice(0, 5);
  const displayedPolicies = searchQuery ? searchResults : recentPolicies;

  const popularTopics = [
    { name: "Employee Support", color: "bg-blue-100 text-blue-800" },
    { name: "Time Management", color: "bg-green-100 text-green-800" },
    { name: "Professional Development", color: "bg-purple-100 text-purple-800" },
    { name: "Work Arrangements", color: "bg-orange-100 text-orange-800" },
    { name: "Ethics & Compliance", color: "bg-red-100 text-red-800" },
    { name: "Financial Procedures", color: "bg-gray-100 text-gray-800" },
  ];

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Modern Header */}
      <div className="p-6 border-b border-white/20">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent">
            Policy Search
          </h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={onMobileClose}
            className="lg:hidden hover-lift glass-morphism border-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="relative mt-4">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search policies..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 glass-morphism border-white/20"
          />
        </div>
      </div>

      {/* Modern Upload Button */}
      <div className="p-4 border-b border-white/10">
        <Button
          onClick={() => setShowUploadModal(true)}
          className="w-full gradient-primary text-white hover-lift border-0 font-medium"
        >
          <Upload className="h-4 w-4 mr-2" />
          Upload Policy
        </Button>
      </div>

      {/* Modern Recent/Search Results */}
      <div className="flex-1 p-4 border-b border-white/10 overflow-hidden">
        <h4 className="text-sm font-medium text-foreground mb-4">
          {searchQuery ? `Search Results (${searchResults.length})` : "Recent Policies"}
        </h4>
        
        <ScrollArea className="h-64">
          <div className="space-y-3">
            {displayedPolicies.length > 0 ? (
              displayedPolicies.map((policy) => (
                <div key={policy.id} className="group">
                  <Card className="p-4 glass-morphism border-white/20 hover-lift cursor-pointer transition-all duration-300 group-hover:shadow-lg">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <p className="text-sm font-medium text-foreground line-clamp-2 group-hover:text-blue-700 transition-colors">
                          {policy.title}
                        </p>
                        <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0 ml-2 group-hover:text-blue-600 transition-colors" />
                      </div>
                      <div className="flex items-center justify-between">
                        <Badge variant="outline" className="text-xs glass-morphism border-white/30">
                          {policy.category}
                        </Badge>
                        <div className="flex items-center text-xs text-muted-foreground">
                          <Clock className="h-3 w-3 mr-1" />
                          {new Date(policy.updatedAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  </Card>
                </div>
              ))
            ) : (
              <div className="text-center py-12">
                <div className="glass-morphism rounded-2xl p-8">
                  <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">
                    {searchQuery ? "No policies found" : "No policies available"}
                  </p>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Modern Popular Topics */}
      <div className="p-4 border-b border-white/10">
        <h4 className="text-sm font-medium text-foreground mb-4">Popular Topics</h4>
        <div className="flex flex-wrap gap-2">
          {popularTopics.map((topic) => (
            <Badge
              key={topic.name}
              variant="secondary"
              className="text-xs cursor-pointer glass-morphism border-white/20 hover-lift transition-all duration-300 hover:shadow-md"
              onClick={() => setSearchQuery(topic.name)}
            >
              {topic.name}
            </Badge>
          ))}
        </div>
      </div>

      {/* Modern Contact Support */}
      <div className="p-4 mt-auto">
        <Card className="glass-morphism border-amber-200/50 bg-gradient-to-br from-amber-50/80 to-orange-50/80">
          <CardHeader className="pb-3">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <CardTitle className="text-sm text-amber-800">
                Need Additional Support?
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-xs text-amber-700 mb-3">
              For complex issues or urgent matters, contact your department support team directly.
            </p>
            <div className="space-y-2">
              <Button 
                size="sm" 
                className="w-full bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white hover-lift border-0"
              >
                <ExternalLink className="h-3 w-3 mr-2" />
                Contact Support Team
              </Button>
              <div className="flex items-center justify-center space-x-4 text-xs text-amber-700">
                <div className="flex items-center">
                  <Phone className="h-3 w-3 mr-1" />
                  (555) 123-4567
                </div>
                <div className="flex items-center">
                  <Mail className="h-3 w-3 mr-1" />
                  support@pencom.gov.ng
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Document Upload Modal */}
      {showUploadModal && (
        <DocumentUpload
          onClose={() => setShowUploadModal(false)}
          onUpload={() => {
            setShowUploadModal(false);
            // Refresh policies list
            window.location.reload();
          }}
        />
      )}
    </div>
  );
}
