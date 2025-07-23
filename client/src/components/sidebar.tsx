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
  BookOpen,
  Layers,
  Lock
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
    <div className="h-full flex flex-col overflow-hidden">
      {/* Modern Header */}
      <div className="p-6 border-b border-white/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 flex items-center justify-center rounded-xl glass-morphism">
              <img 
                src={logoPath} 
                alt="National Pension Commission" 
                className="w-10 h-10 object-contain"
              />
            </div>
            <div>
              <h2 className="text-lg font-semibold bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent">
                PenCom
              </h2>
              <p className="text-xs text-muted-foreground">Enterprise Assistant</p>
            </div>
          </div>
          <UserMenu />
        </div>
      </div>

      {/* Department Selector */}
      <div className="p-4 border-b border-white/10">
        <div className="space-y-3">
          <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Department</label>
          <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
            <SelectTrigger className="glass-morphism border-white/20 hover-lift">
              <SelectValue placeholder="Select department" />
            </SelectTrigger>
            <SelectContent className="glass-morphism border-white/20">
              <SelectItem value="all">
                <div className="flex items-center space-x-2">
                  <Users className="h-4 w-4" />
                  <span>All Departments</span>
                </div>
              </SelectItem>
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
      <div className="p-4 border-b border-white/10 space-y-3">
        <Button 
          onClick={handleNewChat}
          disabled={createConversationMutation.isPending}
          className="w-full gradient-primary text-white hover-lift border-0 font-medium"
        >
          <Plus className="h-4 w-4 mr-2" />
          New Conversation
        </Button>
        
        <Dialog open={showAIQuery} onOpenChange={setShowAIQuery}>
          <DialogTrigger asChild>
            <Button variant="outline" className="w-full glass-morphism border-white/20 hover-lift">
              <Sparkles className="h-4 w-4 mr-2" />
              AI Query
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl glass-morphism border-white/20">
            <DialogHeader>
              <DialogTitle className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                AI-Powered Data Query
              </DialogTitle>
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
                  className="mt-2 glass-morphism border-white/20"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowAIQuery(false)} className="glass-morphism border-white/20">
                  Cancel
                </Button>
                <Button 
                  onClick={handleAIQuery}
                  disabled={executeAIQueryMutation.isPending}
                  className="min-w-[120px] gradient-primary text-white border-0"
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
          className="w-full glass-morphism border-white/20 hover-lift"
          onClick={() => {
            setLocation("/document-summarization");
            onMobileClose?.();
          }}
        >
          <BookOpen className="h-4 w-4 mr-2" />
          Document Summarization
        </Button>
      </div>

      {/* Modern Navigation Menu */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        <div className="space-y-1">
          <Link 
            href="/"
            className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 group hover-lift ${
              !currentConversationId 
                ? 'glass-morphism bg-gradient-to-r from-blue-50 to-purple-50 text-blue-700 shadow-lg' 
                : 'text-muted-foreground hover:glass-morphism hover:text-foreground'
            }`}
            onClick={onMobileClose}
          >
            <MessageCircle className="h-5 w-5 transition-transform group-hover:scale-110" />
            <span className="font-medium">Chat Assistant</span>
          </Link>
          
          <Link 
            href="/policy-search"
            className="flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 text-muted-foreground hover:glass-morphism hover:text-foreground group hover-lift"
            onClick={onMobileClose}
          >
            <Search className="h-5 w-5 transition-transform group-hover:scale-110" />
            <span>Policy Search</span>
          </Link>
          
          <Link 
            href="/document-library"
            className="flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 text-muted-foreground hover:glass-morphism hover:text-foreground group hover-lift"
            onClick={onMobileClose}
          >
            <FileText className="h-5 w-5 transition-transform group-hover:scale-110" />
            <span>Document Library</span>
          </Link>
          
          <Link 
            href="/conversation-history"
            className="flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 text-muted-foreground hover:glass-morphism hover:text-foreground group hover-lift"
            onClick={onMobileClose}
          >
            <History className="h-5 w-5 transition-transform group-hover:scale-110" />
            <span>Conversation History</span>
          </Link>
          
          <Link 
            href="/faq"
            className="flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 text-muted-foreground hover:glass-morphism hover:text-foreground group hover-lift"
            onClick={onMobileClose}
          >
            <HelpCircle className="h-5 w-5 transition-transform group-hover:scale-110" />
            <span>FAQ</span>
          </Link>

          {permissions.canUploadDocuments && (
            <Link 
              href="/advanced-upload"
              className="flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 text-muted-foreground hover:glass-morphism hover:text-foreground group hover-lift"
              onClick={onMobileClose}
            >
              <Layers className="h-5 w-5 transition-transform group-hover:scale-110" />
              <span>Advanced Upload</span>
              <Badge variant="secondary" className="ml-auto text-xs">NEW</Badge>
            </Link>
          )}
        
          {/* Enterprise Features */}
          <div className="mt-6 pt-4 border-t border-white/10">
            <p className="text-xs font-medium text-muted-foreground mb-3 px-4 uppercase tracking-wide">Enterprise Features</p>
            
            {permissions.canAccessExternalSources && (
              <Link 
                href="/external-sources"
                className="flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 text-muted-foreground hover:glass-morphism hover:text-foreground group hover-lift"
                onClick={onMobileClose}
              >
                <Globe className="h-5 w-5 transition-transform group-hover:scale-110" />
                <span>External Sources</span>
                <Badge variant="destructive" className="ml-auto text-xs">ADMIN</Badge>
              </Link>
            )}

            {permissions.canAccessDataIntegration && (
              <Link 
                href="/database-sources"
                className="flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 text-muted-foreground hover:glass-morphism hover:text-foreground group hover-lift"
                onClick={onMobileClose}
              >
                <Database className="h-5 w-5 transition-transform group-hover:scale-110" />
                <span>Database Sources</span>
                <Badge variant="destructive" className="ml-auto text-xs">ADMIN</Badge>
              </Link>
            )}

            {permissions.canAccessAdmin && (
              <Link 
                href="/admin-dashboard"
                className="flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 text-muted-foreground hover:glass-morphism hover:text-foreground group hover-lift"
                onClick={onMobileClose}
              >
                <BarChart3 className="h-5 w-5 transition-transform group-hover:scale-110" />
                <span>Admin Dashboard</span>
                <Badge variant="destructive" className="ml-auto text-xs">ADMIN</Badge>
              </Link>
            )}
            
            {permissions.canAccessSecurity && (
              <Link 
                href="/security-settings"
                className="flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 text-muted-foreground hover:glass-morphism hover:text-foreground group hover-lift"
                onClick={onMobileClose}
              >
                <Shield className="h-5 w-5 transition-transform group-hover:scale-110" />
                <span>Security Settings</span>
                <Badge variant="destructive" className="ml-auto text-xs">ADMIN</Badge>
              </Link>
            )}

            {permissions.canAccessSecurity && (
              <Link 
                href="/redaction-management"
                className="flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 text-muted-foreground hover:glass-morphism hover:text-foreground group hover-lift"
                onClick={onMobileClose}
              >
                <Lock className="h-5 w-5 transition-transform group-hover:scale-110" />
                <span>AI Redaction</span>
                <Badge variant="destructive" className="ml-auto text-xs">ADMIN</Badge>
              </Link>
            )}
            
            {permissions.canAccessWorkflows && (
              <Link 
                href="/workflow-management"
                className="flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 text-muted-foreground hover:glass-morphism hover:text-foreground group hover-lift"
                onClick={onMobileClose}
              >
                <Workflow className="h-5 w-5 transition-transform group-hover:scale-110" />
                <span>Workflow Management</span>
                <Badge variant="secondary" className="ml-auto text-xs">MGR</Badge>
              </Link>
            )}
            
            {permissions.canAccessIntegration && (
              <Link 
                href="/integration-management"
                className="flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 text-muted-foreground hover:glass-morphism hover:text-foreground group hover-lift"
                onClick={onMobileClose}
              >
                <Settings className="h-5 w-5 transition-transform group-hover:scale-110" />
                <span>Integration Management</span>
                <Badge variant="destructive" className="ml-auto text-xs">ADMIN</Badge>
              </Link>
            )}
            
            {permissions.canAccessReports && (
              <Link 
                href="/reports-management"
                className="flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 text-muted-foreground hover:glass-morphism hover:text-foreground group hover-lift"
                onClick={onMobileClose}
              >
                <FileBarChart className="h-5 w-5 transition-transform group-hover:scale-110" />
                <span>Reports Management</span>
                <Badge variant="secondary" className="ml-auto text-xs">MGR</Badge>
              </Link>
            )}
            
            {permissions.canAccessDataIntegration && (
              <Link 
                href="/data-integration-management"
                className="flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 text-muted-foreground hover:glass-morphism hover:text-foreground group hover-lift"
                onClick={onMobileClose}
              >
                <GitMerge className="h-5 w-5 transition-transform group-hover:scale-110" />
                <span>Data Integration</span>
                <Badge variant="destructive" className="ml-auto text-xs">ADMIN</Badge>
              </Link>
            )}
            
            {permissions.canAccessIntentAuthorization && (
              <Link 
                href="/intent-authorization"
                className="flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 text-muted-foreground hover:glass-morphism hover:text-foreground group hover-lift"
                onClick={onMobileClose}
              >
                <Brain className="h-5 w-5 transition-transform group-hover:scale-110" />
                <span>Intent Authorization</span>
                <Badge variant="destructive" className="ml-auto text-xs">ADMIN</Badge>
              </Link>
            )}
          </div>
        </div>
      </nav>

      {/* Modern Conversations List */}
      <div className="flex-1 p-4 border-t border-white/10">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-foreground">Recent Conversations</h3>
            <Badge variant="secondary" className="text-xs glass-morphism border-white/20">
              {conversations.length}
            </Badge>
          </div>
          
          {conversations.length > 0 && (
            <Input
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="text-sm glass-morphism border-white/20"
            />
          )}
          
          <ScrollArea className="h-48">
            <div className="space-y-2">
              {filteredConversations.map((conversation) => (
                <div key={conversation.id} className="group">
                  <Link 
                    href={`/chat/${conversation.id}`}
                    className={`block p-3 rounded-xl transition-all duration-300 hover-lift ${
                      currentConversationId === conversation.id 
                        ? 'glass-morphism bg-gradient-to-r from-blue-50 to-purple-50 text-blue-700' 
                        : 'hover:glass-morphism hover:text-foreground text-muted-foreground'
                    }`}
                    onClick={onMobileClose}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {conversation.title}
                        </p>
                        <p className="text-xs opacity-70">
                          {new Date(conversation.updatedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => handleDeleteConversation(e, conversation.id)}
                        className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-red-100 hover:text-red-600"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>
      </div>

      {/* Modern Quick Actions */}
      <div className="p-4 border-t border-white/10">
        <div className="space-y-3">
          <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Quick Actions
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" className="h-auto p-3 flex-col glass-morphism border-white/20 hover-lift">
              <Calendar className="h-4 w-4 mb-1" />
              <span className="text-xs">Schedule Request</span>
            </Button>
            <Button variant="outline" size="sm" className="h-auto p-3 flex-col glass-morphism border-white/20 hover-lift">
              <Heart className="h-4 w-4 mb-1" />
              <span className="text-xs">Employee Support</span>
            </Button>
            <Button variant="outline" size="sm" className="h-auto p-3 flex-col glass-morphism border-white/20 hover-lift">
              <GraduationCap className="h-4 w-4 mb-1" />
              <span className="text-xs">Development</span>
            </Button>
            <Button variant="outline" size="sm" className="h-auto p-3 flex-col glass-morphism border-white/20 hover-lift">
              <Phone className="h-4 w-4 mb-1" />
              <span className="text-xs">Department Support</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
