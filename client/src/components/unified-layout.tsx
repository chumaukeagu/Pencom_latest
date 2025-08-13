import { useState, useEffect, ReactNode } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";
import UnifiedSidebar from "@/components/unified-sidebar";
import Footer from "@/components/footer";
import LanguageSelector from "@/components/language-selector";
import { useI18n } from "@/lib/i18n";

interface UnifiedLayoutProps {
  children: ReactNode;
  currentConversationId?: number | null;
  title?: string;
  showLanguageSelector?: boolean;
}

export default function UnifiedLayout({ 
  children, 
  currentConversationId, 
  title,
  showLanguageSelector = true
}: UnifiedLayoutProps) {
  const isMobile = useIsMobile();
  const [showSidebar, setShowSidebar] = useState(false);
  const { t } = useI18n();

  useEffect(() => {
    if (!isMobile) {
      setShowSidebar(false);
    }
  }, [isMobile]);

  const pageTitle = title || t('app.title', 'PenCom Enterprise Assistant');

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      {/* Header Bar */}
      <div className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 z-10">
        <div className="flex items-center gap-4">
          {isMobile && (
            <Button
              variant="ghost"
              size="icon"
              className="hover:bg-gray-100"
              onClick={() => setShowSidebar(!showSidebar)}
            >
              {showSidebar ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          )}
          <h1 className="text-xl font-semibold text-gray-900">
            {pageTitle}
          </h1>
        </div>
        
        {showLanguageSelector && (
          <div className="flex items-center gap-2">
            <LanguageSelector variant="compact" />
          </div>
        )}
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar */}
        <div className={`
          ${isMobile ? 'fixed inset-y-0 left-0 z-40 transform transition-all duration-300 ease-out' : 'relative'}
          ${isMobile && !showSidebar ? '-translate-x-full opacity-0' : 'translate-x-0 opacity-100'}
          ${isMobile ? 'w-80 mt-16' : 'w-80'}
          bg-white border-r border-gray-200
        `}>
          <UnifiedSidebar 
            currentConversationId={currentConversationId}
            onMobileClose={() => setShowSidebar(false)}
          />
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-auto">
          <main className="min-h-full">
            {children}
          </main>
          <Footer />
        </div>
      </div>

      {/* Mobile Overlay */}
      {isMobile && showSidebar && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-30 mt-16"
          onClick={() => setShowSidebar(false)}
        />
      )}
    </div>
  );
}