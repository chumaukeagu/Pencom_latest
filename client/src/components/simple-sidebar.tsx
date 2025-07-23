import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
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
  BookOpen
} from "lucide-react";
import type { Conversation } from "@shared/schema";
import logoPath from "@assets/PenComlogo_1752146298998.png";
import UserMenu from "@/components/user-menu";
import { useRoleAccess } from "@/hooks/use-role-access";

interface SimpleSidebarProps {
  currentConversationId: number | null;
  onMobileClose?: () => void;
}

export default function SimpleSidebar({ currentConversationId, onMobileClose }: SimpleSidebarProps) {
  const [location] = useLocation();
  const permissions = useRoleAccess();

  const { data: conversations = [] } = useQuery<Conversation[]>({
    queryKey: ["/api/conversations"],
  });

  const navigation = [
    { name: 'Chat', href: '/', icon: MessageCircle },
    { name: 'AI Query', href: '/ai-query', icon: Brain },
    { name: 'Document Summarization', href: '/document-summarization', icon: BookOpen },
    { name: 'Search Policies', href: '/policy-search', icon: Search },
    { name: 'Document Library', href: '/document-library', icon: FileText },
    { name: 'History', href: '/conversation-history', icon: History },
    { name: 'FAQ', href: '/faq', icon: HelpCircle },
  ];

  // Show more admin features for admin users
  const adminNavigation = [
    ...(permissions.canAccessAdmin ? [
      { name: 'Admin Dashboard', href: '/admin-dashboard', icon: Settings },
      { name: 'Security Settings', href: '/security-settings', icon: Shield },
      { name: 'AI Redaction', href: '/redaction-management', icon: Shield },
      { name: 'Intent Authorization', href: '/intent-authorization', icon: Shield },
      { name: 'External Sources', href: '/external-sources', icon: Settings },
      { name: 'Database Sources', href: '/database-sources', icon: Settings },
      { name: 'Integration Management', href: '/integration-management', icon: Settings },
      { name: 'Data Integration', href: '/data-integration-management', icon: Settings },
      { name: 'Workflow Management', href: '/workflow-management', icon: Settings },
    ] : []),
    ...(permissions.canAccessReports ? [{ name: 'Reports', href: '/reports-management', icon: FileBarChart }] : []),
  ];

  const recentConversations = conversations.slice(0, 5);

  return (
    <div className="flex flex-col h-full bg-white border-r border-gray-200">
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center space-x-3 mb-4">
          <img 
            src={logoPath} 
            alt="PenCom" 
            className="h-8 w-8 object-contain"
          />
          <h1 className="text-lg font-medium text-gray-900">PenCom Assistant</h1>
        </div>
        <UserMenu />
        
        {/* Debug: Show current permissions */}
        {permissions.canAccessAdmin && (
          <div className="mt-3 text-xs text-green-600 bg-green-50 px-2 py-1 rounded">
            Admin Access Active
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-6 space-y-1">
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">
            Main
          </div>
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href;
            return (
              <Link key={item.name} href={item.href}>
                <Button
                  variant="ghost"
                  className={`w-full justify-start h-9 px-3 text-sm ${
                    isActive 
                      ? 'bg-gray-100 text-gray-900' 
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                  onClick={onMobileClose}
                >
                  <Icon className="h-4 w-4 mr-3" />
                  {item.name}
                </Button>
              </Link>
            );
          })}
        </div>

        {/* Admin Navigation */}
        {adminNavigation.length > 0 && (
          <div className="p-6 pt-0 space-y-1">
            <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">
              Admin
            </div>
            {adminNavigation.map((item) => {
              const Icon = item.icon;
              const isActive = location === item.href;
              return (
                <Link key={item.name} href={item.href}>
                  <Button
                    variant="ghost"
                    className={`w-full justify-start h-9 px-3 text-sm ${
                      isActive 
                        ? 'bg-gray-100 text-gray-900' 
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`}
                    onClick={onMobileClose}
                  >
                    <Icon className="h-4 w-4 mr-3" />
                    {item.name}
                  </Button>
                </Link>
              );
            })}
          </div>
        )}

        {/* Recent Conversations */}
        {recentConversations.length > 0 && (
          <div className="p-6 pt-0">
            <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">
              Recent Chats
            </div>
            <div className="space-y-1">
              {recentConversations.map((conversation) => {
                const isActive = currentConversationId === conversation.id;
                return (
                  <Link key={conversation.id} href={`/chat/${conversation.id}`}>
                    <Button
                      variant="ghost"
                      className={`w-full justify-start h-9 px-3 text-sm text-left ${
                        isActive 
                          ? 'bg-gray-100 text-gray-900' 
                          : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                      }`}
                      onClick={onMobileClose}
                    >
                      <MessageCircle className="h-3 w-3 mr-3 flex-shrink-0" />
                      <span className="truncate">
                        {conversation.title || `Conversation ${conversation.id}`}
                      </span>
                    </Button>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}