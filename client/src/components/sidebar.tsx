import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
  MessageCircle, 
  Search, 
  FileText, 
  History, 
  HelpCircle,
  Plus,
  Calendar,
  Heart,
  GraduationCap,
  Phone,
  Trash2,
  Users,
  Globe,
  Building,
  Database,
  BarChart3,
  Shield,
  Workflow,
  Settings,
  FileBarChart,
  GitMerge,
  Brain,
  Sparkles,
  BookOpen
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Conversation, Department } from "@shared/schema";
import logoPath from "@assets/PenComlogo_1752146298998.png";
import UserMenu from "@/components/user-menu";
import { useRoleAccess } from "@/hooks/use-role-access";

interface SidebarProps {
  currentConversationId: number | null;
  onMobileClose?: () => void;
}

export default function Sidebar({ currentConversationId, onMobileClose }: SidebarProps) {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState<string>("all");
  const [showAIQuery, setShowAIQuery] = useState(false);
  const [aiQueryText, setAIQueryText] = useState("");
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const permissions = useRoleAccess();

  const { data: conversations = [] } = useQuery<Conversation[]>({
    queryKey: ["/api/conversations"],
  });

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ["/api/departments"],
  });

  const createConversationMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/conversations", {
        title: "New Conversation"
      });
      return response.json();
    },
    onSuccess: (newConversation) => {
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      setLocation(`/chat/${newConversation.id}`);
      onMobileClose?.();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create new conversation",
        variant: "destructive"
      });
    }
  });

  const deleteConversationMutation = useMutation({
    mutationFn: async (conversationId: number) => {
      await apiRequest("DELETE", `/api/conversations/${conversationId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      if (currentConversationId) {
        setLocation("/");
      }
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete conversation",
        variant: "destructive"
      });
    }
  });

  const executeAIQueryMutation = useMutation({
    mutationFn: async (params: { naturalLanguageQuery: string; context?: string }) => {
      const response = await apiRequest("POST", "/api/data-integration/query/advanced", params);
      return response.json();
    },
    onSuccess: (data) => {
      setLocation("/data-integration-management");
      setShowAIQuery(false);
      setAIQueryText("");
      onMobileClose?.();
      toast({
        title: "AI Query Executed",
        description: `Found ${data.results.length} relevant records from your query.`,
      });
    },
    onError: () => {
      toast({
        title: "AI Query Failed",
        description: "Failed to process your natural language query.",
        variant: "destructive",
      });
    }
  });

  const filteredConversations = conversations.filter(conv =>
    conv.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleNewChat = () => {
    createConversationMutation.mutate();
  };

  const handleDeleteConversation = (e: React.MouseEvent, conversationId: number) => {
    e.preventDefault();
    e.stopPropagation();
    deleteConversationMutation.mutate(conversationId);
  };

  const handleAIQuery = () => {
    if (!aiQueryText.trim()) {
      toast({
        title: "Query Required",
        description: "Please enter a natural language query.",
        variant: "destructive",
      });
      return;
    }

    executeAIQueryMutation.mutate({
      naturalLanguageQuery: aiQueryText.trim(),
      context: "User sidebar query"
    });
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 flex items-center justify-center">
              <img 
                src={logoPath} 
                alt="National Pension Commission" 
                className="w-52 h-52 object-contain"
              />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-foreground">PenCom Enterprise Assistant</h1>
              <p className="text-sm text-muted-foreground">Multi-Department Support</p>
            </div>
          </div>
          <UserMenu />
        </div>
      </div>

      {/* Department Selector */}
      <div className="p-4 border-b border-gray-200">
        <div className="space-y-2">
          <label className="text-sm font-medium text-muted-foreground">Department</label>
          <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
            <SelectTrigger>
              <SelectValue placeholder="Select department" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Departments</SelectItem>
              {departments.map((dept) => (
                <SelectItem key={dept.id} value={dept.id.toString()}>
                  <div className="flex items-center space-x-2">
                    <Building className="h-4 w-4" />
                    <span>{dept.name}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="p-4 border-b border-gray-200 space-y-2">
        <Button 
          onClick={handleNewChat}
          disabled={createConversationMutation.isPending}
          className="w-full"
        >
          <Plus className="h-4 w-4 mr-2" />
          New Conversation
        </Button>
        
        <Dialog open={showAIQuery} onOpenChange={setShowAIQuery}>
          <DialogTrigger asChild>
            <Button variant="outline" className="w-full">
              <Sparkles className="h-4 w-4 mr-2" />
              AI Query
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>AI-Powered Data Query</DialogTitle>
              <DialogDescription>
                Ask questions about your enterprise data using natural language. The AI will search across all your databases and documents.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="aiQuery">Ask a question about your data</Label>
                <Textarea
                  id="aiQuery"
                  value={aiQueryText}
                  onChange={(e) => setAIQueryText(e.target.value)}
                  placeholder="Examples:
• Show me security incidents from last week
• Which policies are accessed most frequently?
• Find conversations about employee support services
• What are the trending topics in departmental discussions?"
                  rows={6}
                  className="mt-2"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowAIQuery(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleAIQuery}
                  disabled={executeAIQueryMutation.isPending}
                  className="min-w-[120px]"
                >
                  {executeAIQueryMutation.isPending ? (
                    <>
                      <Brain className="h-4 w-4 mr-2 animate-pulse" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Brain className="h-4 w-4 mr-2" />
                      Execute Query
                    </>
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Button 
          variant="outline" 
          className="w-full"
          onClick={() => {
            setLocation("/document-summarization");
            onMobileClose?.();
          }}
        >
          <BookOpen className="h-4 w-4 mr-2" />
          Document Summarization
        </Button>
      </div>

      {/* Navigation Menu */}
      <nav className="p-4 space-y-2">
        <Link 
          href="/"
          className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
            !currentConversationId ? 'bg-blue-50 text-primary' : 'text-muted-foreground hover:bg-gray-50'
          }`}
          onClick={onMobileClose}
        >
          <MessageCircle className="h-4 w-4" />
          <span className="font-medium">Chat Assistant</span>
        </Link>
        
        <Link 
          href="/policy-search"
          className="flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors text-muted-foreground hover:bg-gray-50"
          onClick={onMobileClose}
        >
          <Search className="h-4 w-4" />
          <span>Policy Search</span>
        </Link>
        
        <Link 
          href="/document-library"
          className="flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors text-muted-foreground hover:bg-gray-50"
          onClick={onMobileClose}
        >
          <FileText className="h-4 w-4" />
          <span>Document Library</span>
        </Link>
        
        <Link 
          href="/conversation-history"
          className="flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors text-muted-foreground hover:bg-gray-50"
          onClick={onMobileClose}
        >
          <History className="h-4 w-4" />
          <span>Conversation History</span>
        </Link>
        
        <Link 
          href="/faq"
          className="flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors text-muted-foreground hover:bg-gray-50"
          onClick={onMobileClose}
        >
          <HelpCircle className="h-4 w-4" />
          <span>FAQ</span>
        </Link>
        
        {permissions.canAccessExternalSources && (
          <Link 
            href="/external-sources"
            className="flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors text-muted-foreground hover:bg-gray-50"
            onClick={onMobileClose}
          >
            <Globe className="h-4 w-4" />
            <span>External Sources</span>
            <Badge variant="destructive" className="ml-auto text-xs">ADMIN</Badge>
          </Link>
        )}

        {permissions.canAccessDataIntegration && (
          <Link 
            href="/database-sources"
            className="flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors text-muted-foreground hover:bg-gray-50"
            onClick={onMobileClose}
          >
            <Database className="h-4 w-4" />
            <span>Database Sources</span>
            <Badge variant="destructive" className="ml-auto text-xs">ADMIN</Badge>
          </Link>
        )}

        {/* Enterprise Features Section */}
        <div className="pt-4 border-t border-gray-200">
          <p className="text-xs font-medium text-muted-foreground mb-2 px-4">Enterprise Features</p>
          
          {permissions.canAccessAdmin && (
            <Link 
              href="/admin-dashboard"
              className="flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors text-muted-foreground hover:bg-gray-50"
              onClick={onMobileClose}
            >
              <BarChart3 className="h-4 w-4" />
              <span>Admin Dashboard</span>
              <Badge variant="destructive" className="ml-auto text-xs">ADMIN</Badge>
            </Link>
          )}
          
          {permissions.canAccessSecurity && (
            <Link 
              href="/security-settings"
              className="flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors text-muted-foreground hover:bg-gray-50"
              onClick={onMobileClose}
            >
              <Shield className="h-4 w-4" />
              <span>Security Settings</span>
              <Badge variant="destructive" className="ml-auto text-xs">ADMIN</Badge>
            </Link>
          )}
          
          {permissions.canAccessWorkflows && (
            <Link 
              href="/workflow-management"
              className="flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors text-muted-foreground hover:bg-gray-50"
              onClick={onMobileClose}
            >
              <Workflow className="h-4 w-4" />
              <span>Workflow Management</span>
              <Badge variant="secondary" className="ml-auto text-xs">MGR</Badge>
            </Link>
          )}
          
          {permissions.canAccessIntegration && (
            <Link 
              href="/integration-management"
              className="flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors text-muted-foreground hover:bg-gray-50"
              onClick={onMobileClose}
            >
              <Settings className="h-4 w-4" />
              <span>Integration Management</span>
              <Badge variant="destructive" className="ml-auto text-xs">ADMIN</Badge>
            </Link>
          )}
          
          {permissions.canAccessReports && (
            <Link 
              href="/reports-management"
              className="flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors text-muted-foreground hover:bg-gray-50"
              onClick={onMobileClose}
            >
              <FileBarChart className="h-4 w-4" />
              <span>Reports Management</span>
              <Badge variant="secondary" className="ml-auto text-xs">MGR</Badge>
            </Link>
          )}
          
          {permissions.canAccessDataIntegration && (
            <Link 
              href="/data-integration-management"
              className="flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors text-muted-foreground hover:bg-gray-50"
              onClick={onMobileClose}
            >
              <GitMerge className="h-4 w-4" />
              <span>Data Integration</span>
              <Badge variant="destructive" className="ml-auto text-xs">ADMIN</Badge>
            </Link>
          )}
          
          <Link 
            href="/document-summarization"
            className="flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors text-muted-foreground hover:bg-gray-50"
            onClick={onMobileClose}
          >
            <BookOpen className="h-4 w-4" />
            <span>Document Summarization</span>
          </Link>
          
          {permissions.canAccessIntentAuthorization && (
            <Link 
              href="/intent-authorization"
              className="flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors text-muted-foreground hover:bg-gray-50"
              onClick={onMobileClose}
            >
              <Brain className="h-4 w-4" />
              <span>Intent Authorization</span>
              <Badge variant="destructive" className="ml-auto text-xs">ADMIN</Badge>
            </Link>
          )}
        </div>
      </nav>

      {/* Conversations List */}
      <div className="flex-1 p-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-foreground">Recent Conversations</h3>
            <Badge variant="secondary" className="text-xs">
              {conversations.length}
            </Badge>
          </div>
          
          {conversations.length > 0 && (
            <Input
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="text-sm"
            />
          )}
          
          <ScrollArea className="h-64">
            <div className="space-y-2">
              {filteredConversations.map((conversation) => (
                <Card key={conversation.id} className="p-0">
                  <Link 
                    href={`/chat/${conversation.id}`}
                    className={`block p-3 hover:bg-gray-50 transition-colors ${
                      currentConversationId === conversation.id ? 'bg-blue-50' : ''
                    }`}
                    onClick={onMobileClose}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">
                          {conversation.title}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(conversation.updatedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => handleDeleteConversation(e, conversation.id)}
                        className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </Link>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="p-4 border-t border-gray-200">
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
            Quick Actions
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" className="h-auto p-3 flex-col">
              <Calendar className="h-4 w-4 mb-1" />
              <span className="text-xs">Schedule Request</span>
            </Button>
            <Button variant="outline" size="sm" className="h-auto p-3 flex-col">
              <Heart className="h-4 w-4 mb-1" />
              <span className="text-xs">Employee Support</span>
            </Button>
            <Button variant="outline" size="sm" className="h-auto p-3 flex-col">
              <GraduationCap className="h-4 w-4 mb-1" />
              <span className="text-xs">Development</span>
            </Button>
            <Button variant="outline" size="sm" className="h-auto p-3 flex-col">
              <Phone className="h-4 w-4 mb-1" />
              <span className="text-xs">Department Support</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
