import { useState, useEffect } from "react";
import { useParams } from "wouter";
import Sidebar from "@/components/sidebar";
import ChatInterface from "@/components/chat-interface";
import PolicySidebar from "@/components/policy-sidebar";
import Footer from "@/components/footer";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Menu, X, FileText } from "lucide-react";

export default function Chat() {
  const { id } = useParams<{ id?: string }>();
  const isMobile = useIsMobile();
  const [showSidebar, setShowSidebar] = useState(false);
  const [showPolicySidebar, setShowPolicySidebar] = useState(false);
  const currentConversationId = id ? parseInt(id) : null;

  useEffect(() => {
    if (!isMobile) {
      setShowSidebar(false);
      setShowPolicySidebar(false);
    }
  }, [isMobile]);

  return (
    <div className="flex flex-col min-h-screen bg-gradient-main">
      {/* Modern Header Bar */}
      <div className="h-16 glass-morphism border-b border-white/20 flex items-center justify-between px-6 z-10">
        <div className="flex items-center gap-4">
          {isMobile && (
            <Button
              variant="ghost"
              size="icon"
              className="hover-lift glass-morphism border-0"
              onClick={() => setShowSidebar(!showSidebar)}
            >
              {showSidebar ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          )}
          <h1 className="text-xl font-semibold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            PenCom Enterprise Assistant
          </h1>
        </div>
        
        {isMobile && (
          <Button
            variant="ghost"
            size="icon"
            className="hover-lift glass-morphism border-0"
            onClick={() => setShowPolicySidebar(!showPolicySidebar)}
          >
            <FileText className="h-5 w-5" />
          </Button>
        )}
      </div>

      <div className="flex flex-1 overflow-hidden gap-4 p-4">
        {/* Left Sidebar */}
        <div className={`
          ${isMobile ? 'fixed inset-y-0 left-0 z-40 transform transition-all duration-500 ease-out' : 'relative'}
          ${isMobile && !showSidebar ? '-translate-x-full opacity-0' : 'translate-x-0 opacity-100'}
          ${isMobile ? 'w-80 mt-16' : 'w-80'}
          glass-morphism smooth-border hover-lift
        `}>
          <Sidebar 
            currentConversationId={currentConversationId}
            onMobileClose={() => setShowSidebar(false)}
          />
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="glass-morphism smooth-border h-full hover-lift">
            <ChatInterface 
              conversationId={currentConversationId}
              onMobileTogglePolicy={() => setShowPolicySidebar(!showPolicySidebar)}
            />
          </div>
        </div>

        {/* Right Sidebar */}
        <div className={`
          ${isMobile ? 'fixed inset-y-0 right-0 z-40 transform transition-all duration-500 ease-out' : 'relative'}
          ${isMobile && !showPolicySidebar ? 'translate-x-full opacity-0' : 'translate-x-0 opacity-100'}
          ${isMobile ? 'w-80 mt-16' : 'w-80'}
          glass-morphism smooth-border hover-lift
        `}>
          <PolicySidebar 
            onMobileClose={() => setShowPolicySidebar(false)}
          />
        </div>

        {/* Mobile Overlays */}
        {isMobile && (showSidebar || showPolicySidebar) && (
          <div 
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-30 transition-all duration-300"
            onClick={() => {
              setShowSidebar(false);
              setShowPolicySidebar(false);
            }}
          />
        )}
      </div>
      
      <div className="glass-morphism border-t border-white/20">
        <Footer />
      </div>
    </div>
  );
}
