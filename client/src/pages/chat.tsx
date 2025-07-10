import { useState, useEffect } from "react";
import { useParams } from "wouter";
import Sidebar from "@/components/sidebar";
import ChatInterface from "@/components/chat-interface";
import PolicySidebar from "@/components/policy-sidebar";
import Footer from "@/components/footer";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";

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
    <div className="flex flex-col min-h-screen bg-background">
      <div className="flex flex-1 overflow-hidden">
        {/* Mobile Menu Button */}
        {isMobile && (
          <Button
            variant="ghost"
            size="icon"
            className="fixed top-4 left-4 z-50 lg:hidden"
            onClick={() => setShowSidebar(!showSidebar)}
          >
            {showSidebar ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        )}

        {/* Left Sidebar */}
        <div className={`
          ${isMobile ? 'fixed inset-y-0 left-0 z-40 transform transition-transform duration-300' : 'relative'}
          ${isMobile && !showSidebar ? '-translate-x-full' : 'translate-x-0'}
          ${isMobile ? 'w-80' : 'w-80'}
          bg-surface border-r border-gray-200
        `}>
          <Sidebar 
            currentConversationId={currentConversationId}
            onMobileClose={() => setShowSidebar(false)}
          />
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col min-w-0">
          <ChatInterface 
            conversationId={currentConversationId}
            onMobileTogglePolicy={() => setShowPolicySidebar(!showPolicySidebar)}
          />
        </div>

        {/* Right Sidebar */}
        <div className={`
          ${isMobile ? 'fixed inset-y-0 right-0 z-40 transform transition-transform duration-300' : 'relative'}
          ${isMobile && !showPolicySidebar ? 'translate-x-full' : 'translate-x-0'}
          ${isMobile ? 'w-80' : 'w-80'}
          bg-surface border-l border-gray-200
        `}>
          <PolicySidebar 
            onMobileClose={() => setShowPolicySidebar(false)}
          />
        </div>

        {/* Mobile Overlays */}
        {isMobile && (showSidebar || showPolicySidebar) && (
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 z-30"
            onClick={() => {
              setShowSidebar(false);
              setShowPolicySidebar(false);
            }}
          />
        )}
      </div>
      <Footer />
    </div>
  );
}
