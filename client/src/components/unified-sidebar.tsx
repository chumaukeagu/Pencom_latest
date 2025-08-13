import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { 
  MessageCircle, 
  Search, 
  FileText, 
  History, 
  HelpCircle,
  Settings,
  Shield,
  FileBarChart,
  Brain,
  BookOpen,
  Database,
  Workflow,
  GitMerge,
  BarChart3,
  Lock,
  Globe,
  Building,
  Users,
  Plus,
  ChevronRight,
  UserCheck,
  Server
} from "lucide-react";
import type { Conversation } from "@shared/schema";
import logoPath from "@assets/PenComlogo_1752146298998.png";
import UserMenu from "@/components/user-menu";
import { useRoleAccess } from "@/hooks/use-role-access";
import { useI18n } from "@/lib/i18n";

interface UnifiedSidebarProps {
  currentConversationId?: number | null;
  onMobileClose?: () => void;
}

export default function UnifiedSidebar({ currentConversationId, onMobileClose }: UnifiedSidebarProps) {
  const [location] = useLocation();
  const permissions = useRoleAccess();
  const { t } = useI18n();
  const [expandedSections, setExpandedSections] = useState<string[]>(['main', 'admin']);
  const [expandedSubSections, setExpandedSubSections] = useState<string[]>(['data_management']);

  const { data: conversations = [] } = useQuery<Conversation[]>({
    queryKey: ["/api/conversations"],
  });

  const toggleSection = (section: string) => {
    setExpandedSections(prev => 
      prev.includes(section) 
        ? prev.filter(s => s !== section)
        : [...prev, section]
    );
  };

  const toggleSubSection = (subSection: string) => {
    setExpandedSubSections(prev => 
      prev.includes(subSection) 
        ? prev.filter(s => s !== subSection)
        : [...prev, subSection]
    );
  };

  // Main navigation items available to all users
  const mainNavigation = [
    { name: t('nav.chat', 'Chat'), href: '/', icon: MessageCircle },
    { name: t('nav.aiQuery', 'AI Query'), href: '/ai-query', icon: Brain },
    { name: t('nav.documentSummarization', 'Document Analysis'), href: '/document-summarization', icon: BookOpen },
    { name: t('nav.searchPolicies', 'Search Policies'), href: '/policy-search', icon: Search },
    { name: t('nav.documentLibrary', 'Document Library'), href: '/document-library', icon: FileText },
    { name: t('nav.history', 'History'), href: '/conversation-history', icon: History },
    { name: t('nav.faq', 'FAQ'), href: '/faq', icon: HelpCircle },
  ];

  // Admin navigation organized into professional groups
  const adminGroups = [
    {
      id: 'overview',
      name: t('nav.group.overview', 'Overview & Analytics'),
      items: [
        ...(permissions.canAccessAdmin ? [
          { name: t('nav.dashboard', 'Dashboard'), href: '/admin-dashboard', icon: BarChart3 },
        ] : []),
        ...(permissions.canAccessReports ? [
          { name: t('nav.reports', 'Reports'), href: '/reports-management', icon: FileBarChart }
        ] : []),
      ]
    },
    {
      id: 'user_management',
      name: t('nav.group.userManagement', 'User Management'),
      items: [
        ...(permissions.canManageUsers ? [
          { name: t('nav.userManagement', 'User Management'), href: '/user-management', icon: Users },
        ] : []),
        ...(permissions.canAccessAdmin ? [
          { name: t('nav.intentAuth', 'Intent Authorization'), href: '/intent-authorization', icon: UserCheck },
        ] : []),
      ]
    },
    {
      id: 'security',
      name: t('nav.group.security', 'Security & Privacy'),
      items: [
        ...(permissions.canAccessAdmin ? [
          { name: t('nav.security', 'Security Settings'), href: '/security-settings', icon: Shield },
          { name: t('nav.redaction', 'AI Redaction'), href: '/redaction-management', icon: Lock },
        ] : []),
      ]
    },
    {
      id: 'data_management',
      name: t('nav.group.dataManagement', 'Data Management'),
      isCollapsible: true,
      items: [
        ...(permissions.canAccessAdmin ? [
          { name: t('nav.externalSources', 'External Sources'), href: '/external-sources', icon: Globe },
          { name: t('nav.databaseSources', 'Database Sources'), href: '/database-sources', icon: Database },
          { name: t('nav.dataIntegration', 'Data Integration'), href: '/data-integration-management', icon: Server },
        ] : []),
      ]
    },
    {
      id: 'automation',
      name: t('nav.group.automation', 'Automation & Workflows'),
      items: [
        ...(permissions.canAccessAdmin ? [
          { name: t('nav.integrations', 'Integration Management'), href: '/integration-management', icon: GitMerge },
          { name: t('nav.workflows', 'Workflow Management'), href: '/workflow-management', icon: Workflow },
        ] : []),
      ]
    }
  ];

  const recentConversations = conversations.slice(0, 5);

  const isActive = (href: string) => {
    if (href === '/') {
      return location === '/' || location.startsWith('/chat');
    }
    return location === href;
  };

  return (
    <div className="flex flex-col h-full bg-white border-r border-gray-200">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center space-x-3 mb-4">
          <img 
            src={logoPath} 
            alt="PenCom" 
            className="h-8 w-8 object-contain"
          />
          <div className="flex-1">
            <h1 className="text-lg font-semibold text-gray-900">
              {t('app.title', 'PenCom Assistant')}
            </h1>
            <p className="text-xs text-gray-500">
              {t('app.subtitle', 'Enterprise AI Platform')}
            </p>
          </div>
        </div>
        <UserMenu />
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-6">
          {/* Main Navigation */}
          <div>
            <div 
              className="flex items-center justify-between mb-3 cursor-pointer"
              onClick={() => toggleSection('main')}
            >
              <h2 className="text-sm font-medium text-gray-900 uppercase tracking-wide">
                {t('nav.mainFeatures', 'Main Features')}
              </h2>
              <ChevronRight 
                className={`h-4 w-4 text-gray-500 transition-transform ${
                  expandedSections.includes('main') ? 'rotate-90' : ''
                }`} 
              />
            </div>
            {expandedSections.includes('main') && (
              <nav className="space-y-1">
                {mainNavigation.map((item) => (
                  <Link key={item.href} href={item.href}>
                    <Button
                      variant={isActive(item.href) ? "default" : "ghost"}
                      className={`w-full justify-start ${
                        isActive(item.href) 
                          ? 'bg-blue-50 text-blue-700 border-blue-200' 
                          : 'text-gray-700 hover:bg-gray-50'
                      }`}
                      onClick={() => onMobileClose?.()}
                    >
                      <item.icon className="mr-2 h-4 w-4" />
                      {item.name}
                    </Button>
                  </Link>
                ))}
              </nav>
            )}
          </div>

          {/* Admin Navigation */}
          {adminGroups.some(group => group.items.length > 0) && (
            <div>
              <Separator className="mb-4" />
              <div 
                className="flex items-center justify-between mb-3 cursor-pointer"
                onClick={() => toggleSection('admin')}
              >
                <h2 className="text-sm font-medium text-gray-900 uppercase tracking-wide">
                  {t('nav.administration', 'Administration')}
                </h2>
                <ChevronRight 
                  className={`h-4 w-4 text-gray-500 transition-transform ${
                    expandedSections.includes('admin') ? 'rotate-90' : ''
                  }`} 
                />
              </div>
              {expandedSections.includes('admin') && (
                <nav className="space-y-4">
                  {adminGroups.map((group) => {
                    if (group.items.length === 0) return null;
                    
                    return (
                      <div key={group.id} className="space-y-1">
                        {group.isCollapsible ? (
                          <>
                            <div 
                              className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider cursor-pointer flex items-center justify-between hover:text-gray-700"
                              onClick={() => toggleSubSection(group.id)}
                            >
                              <span>{group.name}</span>
                              <ChevronRight 
                                className={`h-3 w-3 transition-transform ${
                                  expandedSubSections.includes(group.id) ? 'rotate-90' : ''
                                }`} 
                              />
                            </div>
                            {expandedSubSections.includes(group.id) && (
                              <div className="pl-2 space-y-1">
                                {group.items.map((item) => (
                                  <Link key={item.href} href={item.href}>
                                    <Button
                                      variant={isActive(item.href) ? "default" : "ghost"}
                                      className={`w-full justify-start ${
                                        isActive(item.href) 
                                          ? 'bg-blue-50 text-blue-700 border-blue-200' 
                                          : 'text-gray-700 hover:bg-gray-50'
                                      }`}
                                      onClick={() => onMobileClose?.()}
                                    >
                                      <item.icon className="mr-2 h-4 w-4" />
                                      {item.name}
                                    </Button>
                                  </Link>
                                ))}
                              </div>
                            )}
                          </>
                        ) : (
                          <>
                            <div className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              {group.name}
                            </div>
                            {group.items.map((item) => (
                              <Link key={item.href} href={item.href}>
                                <Button
                                  variant={isActive(item.href) ? "default" : "ghost"}
                                  className={`w-full justify-start ${
                                    isActive(item.href) 
                                      ? 'bg-blue-50 text-blue-700 border-blue-200' 
                                      : 'text-gray-700 hover:bg-gray-50'
                                  }`}
                                  onClick={() => onMobileClose?.()}
                                >
                                  <item.icon className="mr-2 h-4 w-4" />
                                  {item.name}
                                </Button>
                              </Link>
                            ))}
                          </>
                        )}
                      </div>
                    );
                  })}
                </nav>
              )}
            </div>
          )}

          {/* Recent Conversations */}
          {recentConversations.length > 0 && (
            <div>
              <Separator className="mb-4" />
              <div 
                className="flex items-center justify-between mb-3 cursor-pointer"
                onClick={() => toggleSection('recent')}
              >
                <h2 className="text-sm font-medium text-gray-900 uppercase tracking-wide">
                  {t('nav.recentChats', 'Recent Chats')}
                </h2>
                <ChevronRight 
                  className={`h-4 w-4 text-gray-500 transition-transform ${
                    expandedSections.includes('recent') ? 'rotate-90' : ''
                  }`} 
                />
              </div>
              {expandedSections.includes('recent') && (
                <div className="space-y-1">
                  {recentConversations.map((conv) => (
                    <Link key={conv.id} href={`/chat/${conv.id}`}>
                      <Button
                        variant={currentConversationId === conv.id ? "default" : "ghost"}
                        className={`w-full justify-start text-left ${
                          currentConversationId === conv.id 
                            ? 'bg-blue-50 text-blue-700 border-blue-200' 
                            : 'text-gray-700 hover:bg-gray-50'
                        }`}
                        onClick={() => onMobileClose?.()}
                      >
                        <MessageCircle className="mr-2 h-4 w-4 flex-shrink-0" />
                        <span className="truncate text-sm">{conv.title}</span>
                      </Button>
                    </Link>
                  ))}
                  <Link href="/conversation-history">
                    <Button 
                      variant="ghost" 
                      className="w-full justify-start text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                      onClick={() => onMobileClose?.()}
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      {t('nav.viewAll', 'View All')}
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}