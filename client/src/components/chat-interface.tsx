import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Send, 
  Paperclip, 
  Smile, 
  User, 
  Bot,
  ThumbsUp,
  ThumbsDown,
  Search,
  CheckCircle
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import MessageBubble from "./message-bubble";
import type { Message } from "@shared/schema";
import logoPath from "@assets/PenComlogo_1752146298998.png";

interface ChatInterfaceProps {
  conversationId: number | null;
  onMobileTogglePolicy?: () => void;
}

interface PolicyResponse {
  answer: string;
  relevantPolicies: string[];
  suggestedActions: string[];
  escalateToHR: boolean;
  confidence: number;
}

export default function ChatInterface({ conversationId, onMobileTogglePolicy }: ChatInterfaceProps) {
  const [message, setMessage] = useState("");
  const [, setLocation] = useLocation();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: messages = [], isLoading } = useQuery<Message[]>({
    queryKey: ["/api/conversations", conversationId, "messages"],
    enabled: !!conversationId,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      if (!conversationId) {
        // Create new conversation first
        const convResponse = await apiRequest("POST", "/api/conversations", {
          title: "New Conversation"
        });
        const newConversation = await convResponse.json();
        
        // Send message to new conversation
        const msgResponse = await apiRequest("POST", `/api/conversations/${newConversation.id}/messages`, {
          content
        });
        
        return { 
          ...await msgResponse.json(), 
          newConversationId: newConversation.id 
        };
      } else {
        const response = await apiRequest("POST", `/api/conversations/${conversationId}/messages`, {
          content
        });
        return response.json();
      }
    },
    onSuccess: (data) => {
      if (data.newConversationId) {
        setLocation(`/chat/${data.newConversationId}`);
      }
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      queryClient.invalidateQueries({ 
        queryKey: ["/api/conversations", conversationId || data.newConversationId, "messages"] 
      });
      setMessage("");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive"
      });
    }
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = () => {
    if (message.trim() && !sendMessageMutation.isPending) {
      sendMessageMutation.mutate(message.trim());
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const suggestedQuestions = [
    "What's the security policy for remote work arrangements?",
    "How do I request budget approval for departmental projects?",
    "What are the compliance requirements for pension fund administration?",
    "How to report a data breach or security incident?",
    "What's the process for employee onboarding across departments?",
    "How do I access department-specific reporting tools?",
    "What are the legal requirements for document retention?",
    "How to escalate operational issues to management?",
    "What's our organizational pension contribution policy?",
    "How does the performance evaluation process work?",
    "What professional development opportunities are available?",
    "How do I submit departmental expense claims?",
    "What are the advancement criteria across departments?",
    "How to request official documentation?",
    "What's the flexible work arrangement policy?",
    "What employee support benefits are available?"
  ];

  const handleSuggestedQuestion = (question: string) => {
    setMessage(question);
  };

  return (
    <div className="flex-1 flex flex-col h-full">
      {/* Header */}
      <header className="bg-background border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <img 
              src={logoPath} 
              alt="National Pension Commission" 
              className="w-30 h-30 object-contain"
            />
            <div>
              <h2 className="text-2xl font-semibold text-foreground">PenCom Enterprise Assistant</h2>
              <p className="text-sm text-muted-foreground">Multi-Department AI Support</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={onMobileTogglePolicy}
              className="lg:hidden"
            >
              <Search className="h-4 w-4 mr-2" />
              Policies
            </Button>
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span>Online</span>
            </div>
            <div className="flex items-center space-x-2 bg-muted px-3 py-2 rounded-lg">
              <User className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">User</span>
            </div>
          </div>
        </div>
      </header>

      {/* Messages Area */}
      <ScrollArea className="flex-1 p-6">
        <div className="space-y-4 max-w-4xl mx-auto">
          {/* Welcome Message */}
          {!conversationId && (
            <div className="flex items-start space-x-3">
              <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
                <Bot className="h-5 w-5 text-white" />
              </div>
              <div className="flex-1">
                <Card className="p-4 bg-blue-50 border-blue-200">
                  <p className="text-foreground mb-2">👋 Hello! I'm your PenCom Enterprise Assistant. I can help you with:</p>
                  <ul className="text-sm text-muted-foreground space-y-1 mb-3">
                    <li>• <strong>Human Resources:</strong> Employee support, development, and workplace policies</li>
                    <li>• <strong>Finance:</strong> Budget planning, financial procedures, and reporting</li>
                    <li>• <strong>Information Technology:</strong> System procedures, security policies, and technical support</li>
                    <li>• <strong>Operations:</strong> Process optimization and operational guidelines</li>
                    <li>• <strong>Legal & Compliance:</strong> Regulatory requirements and governance matters</li>
                    <li>• <strong>Enterprise-Wide:</strong> Pension administration and organizational policies</li>
                  </ul>
                  <p className="text-sm text-foreground font-medium">Which department can I assist you with today?</p>
                </Card>
                <div className="flex items-center space-x-2 mt-2">
                  <span className="text-xs text-muted-foreground">Enterprise Assistant</span>
                  <span className="text-xs text-muted-foreground">•</span>
                  <span className="text-xs text-muted-foreground">Now</span>
                </div>
              </div>
            </div>
          )}

          {/* Messages */}
          {isLoading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="flex items-start space-x-3">
                  <Skeleton className="w-10 h-10 rounded-full" />
                  <div className="flex-1">
                    <Skeleton className="h-20 w-full max-w-md" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            messages.map((msg) => (
              <MessageBubble 
                key={msg.id} 
                message={msg} 
                onFollowUpQuestion={(question) => setMessage(question)}
              />
            ))
          )}

          {/* Loading indicator */}
          {sendMessageMutation.isPending && (
            <div className="flex items-start space-x-3">
              <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
                <Bot className="h-5 w-5 text-white" />
              </div>
              <div className="flex-1">
                <Card className="p-4 bg-gray-50">
                  <div className="flex items-center space-x-2">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    </div>
                    <span className="text-sm text-muted-foreground">Thinking...</span>
                  </div>
                </Card>
              </div>
            </div>
          )}

          {/* Suggested Questions */}
          {!conversationId && (
            <Card className="p-4">
              <h3 className="text-sm font-medium text-foreground mb-3">💡 Suggested Questions</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {suggestedQuestions.map((question, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    className="h-auto p-3 text-left justify-start"
                    onClick={() => handleSuggestedQuestion(question)}
                  >
                    <span className="text-sm">{question}</span>
                  </Button>
                ))}
              </div>
            </Card>
          )}

          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Message Input */}
      <div className="border-t border-gray-200 p-4 bg-background">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-end space-x-3">
            <div className="flex-1 relative">
              <Textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask me about policies, benefits, procedures..."
                className="min-h-12 max-h-32 resize-none pr-20"
                rows={1}
              />
              <div className="absolute right-3 top-3 flex items-center space-x-2">
                <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                  <Paperclip className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                  <Smile className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <Button
              onClick={handleSendMessage}
              disabled={!message.trim() || sendMessageMutation.isPending}
              className="h-12 w-12 rounded-full p-0"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex items-center justify-between mt-3">
            <div className="text-xs text-muted-foreground">
              💡 Press Enter to send, Shift+Enter for new line
            </div>
            <div className="flex items-center space-x-2 text-xs text-muted-foreground">
              <span>Powered by AI</span>
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
