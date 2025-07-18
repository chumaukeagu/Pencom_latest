import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Bot, 
  User, 
  ThumbsUp, 
  ThumbsDown, 
  Info,
  AlertTriangle,
  CheckCircle,
  ExternalLink
} from "lucide-react";
import type { Message } from "@shared/schema";

interface MessageBubbleProps {
  message: Message;
  onFollowUpQuestion?: (question: string) => void;
}

interface PolicyResponse {
  answer: string;
  relevantPolicies: string[];
  suggestedActions: string[];
  escalateToHR: boolean;
  confidence: number;
  externalSources?: Array<{
    name: string;
    url: string;
    relevantInfo: string;
  }>;
  followUpQuestions?: string[];
}

export default function MessageBubble({ message, onFollowUpQuestion }: MessageBubbleProps) {
  const isUser = message.isUser;
  
  let parsedContent: PolicyResponse | null = null;
  if (!isUser) {
    try {
      parsedContent = JSON.parse(message.content);
    } catch {
      // If it's not JSON, treat as plain text
      parsedContent = null;
    }
  }

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  if (isUser) {
    return (
      <div className="flex items-start space-x-3 justify-end">
        <div className="flex-1 flex justify-end">
          <Card className="p-4 bg-primary text-primary-foreground max-w-2xl">
            <p className="whitespace-pre-wrap">{message.content}</p>
          </Card>
        </div>
        <div className="w-10 h-10 bg-muted rounded-full flex items-center justify-center">
          <User className="h-5 w-5 text-muted-foreground" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start space-x-3">
      <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
        <Bot className="h-5 w-5 text-white" />
      </div>
      <div className="flex-1">
        <Card className="p-4 bg-muted max-w-2xl">
          {parsedContent ? (
            <div className="space-y-4">
              {/* Main Answer */}
              <div>
                <p className="text-foreground leading-relaxed">
                  {parsedContent.answer}
                </p>
              </div>

              {/* Relevant Policies */}
              {Array.isArray(parsedContent.relevantPolicies) && parsedContent.relevantPolicies.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-foreground flex items-center">
                    <Info className="h-4 w-4 mr-2" />
                    Referenced Policies
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {parsedContent.relevantPolicies.map((policy, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {policy}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Suggested Actions */}
              {Array.isArray(parsedContent.suggestedActions) && parsedContent.suggestedActions.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-foreground flex items-center">
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Next Steps
                  </h4>
                  <ul className="space-y-1">
                    {parsedContent.suggestedActions.map((action, index) => (
                      <li key={index} className="text-sm text-muted-foreground flex items-start">
                        <span className="w-2 h-2 bg-primary rounded-full mt-2 mr-2 flex-shrink-0"></span>
                        {typeof action === 'string' ? action : action.description || action.toString()}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* HR Escalation Notice */}
              {parsedContent.escalateToHR && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                  <div className="flex items-start space-x-2">
                    <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-amber-800">
                        Recommend HR Contact
                      </p>
                      <p className="text-sm text-amber-700 mt-1">
                        This matter may require direct consultation with our HR team for proper guidance.
                      </p>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="mt-2 bg-amber-100 border-amber-300 text-amber-800 hover:bg-amber-200"
                      >
                        <ExternalLink className="h-3 w-3 mr-2" />
                        Contact HR
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* External Sources */}
              {parsedContent.externalSources && parsedContent.externalSources.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-foreground flex items-center">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    External References
                  </h4>
                  <div className="space-y-2">
                    {parsedContent.externalSources.map((source, index) => (
                      <div key={index} className="border-l-2 border-blue-300 pl-3 bg-blue-50/50 py-2 rounded-r">
                        <a 
                          href={source.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="font-medium text-blue-600 hover:text-blue-800 text-sm flex items-center"
                        >
                          {source.name}
                          <ExternalLink className="h-3 w-3 ml-1" />
                        </a>
                        <p className="text-xs text-muted-foreground mt-1">{source.relevantInfo}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Follow-up Questions */}
              {parsedContent.followUpQuestions && parsedContent.followUpQuestions.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-foreground">
                    💬 Follow-up Questions
                  </h4>
                  <div className="grid gap-2">
                    {parsedContent.followUpQuestions.map((question, index) => (
                      <Button 
                        key={index}
                        variant="outline" 
                        size="sm" 
                        className="text-left justify-start bg-blue-50 border-blue-200 text-blue-800 hover:bg-blue-100 text-sm h-auto p-3"
                        onClick={() => {
                          onFollowUpQuestion?.(question);
                        }}
                      >
                        {question}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {/* Confidence Indicator */}
              <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                <div className="flex items-center space-x-1">
                  <div className={`w-2 h-2 rounded-full ${
                    parsedContent.confidence > 0.8 ? 'bg-green-500' :
                    parsedContent.confidence > 0.6 ? 'bg-yellow-500' : 'bg-red-500'
                  }`}></div>
                  <span>
                    {parsedContent.confidence > 0.8 ? 'High' :
                     parsedContent.confidence > 0.6 ? 'Medium' : 'Low'} confidence
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-foreground">{message.content}</p>
          )}
        </Card>
        
        <div className="flex items-center space-x-2 mt-2">
          <span className="text-xs text-muted-foreground">HR Assistant</span>
          <span className="text-xs text-muted-foreground">•</span>
          <span className="text-xs text-muted-foreground">
            {formatTime(message.createdAt)}
          </span>
          <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
            <ThumbsUp className="h-3 w-3" />
          </Button>
          <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
            <ThumbsDown className="h-3 w-3" />
          </Button>
        </div>
      </div>
    </div>
  );
}
