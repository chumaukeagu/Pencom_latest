import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Chat from "@/pages/chat";
import AIQuery from "@/pages/ai-query";
import PolicySearch from "@/pages/policy-search";
import DocumentLibrary from "@/pages/document-library";
import ConversationHistory from "@/pages/conversation-history";
import FAQ from "@/pages/faq";
import ExternalSources from "@/pages/external-sources";
import DatabaseSources from "@/pages/database-sources";
import AdminDashboard from "@/pages/admin-dashboard";
import SecuritySettings from "@/pages/security-settings";
import WorkflowManagement from "@/pages/workflow-management";
import IntegrationManagement from "@/pages/integration-management";
import ReportsManagement from "@/pages/reports-management";
import DataIntegrationManagement from "@/pages/data-integration-management";
import DocumentSummarization from "@/pages/document-summarization";
import IntentAuthorization from "@/pages/intent-authorization";
import AdvancedUpload from "@/pages/advanced-upload";
import RedactionManagement from "@/pages/redaction-management";
import Onboarding from "@/pages/Onboarding";
import UserManagement from "@/pages/user-management";
import AuthPage from "@/pages/auth";
import Login from "@/pages/login";
import NotFound from "@/pages/not-found";
import { AuthProvider } from "@/hooks/use-auth";
import ProtectedRoute from "@/components/protected-route";
import RoleRestrictedRoute from "@/components/role-restricted-route";
import GlobalDragOverlay from "@/components/global-drag-overlay";
import DocumentUpload from "@/components/document-upload";
import OnboardingIndicator from "@/components/onboarding-indicator";
import { I18nProvider } from "@/components/i18n-provider";
import { useState } from "react";

function Router() {
  return (
    <Switch>
      {/* Public routes */}
      <Route path="/auth" component={AuthPage} />
      <Route path="/login" component={Login} />
      
      {/* Protected routes */}
      <Route path="/" component={() => <ProtectedRoute><Chat /></ProtectedRoute>} />
      <Route path="/onboarding" component={() => <ProtectedRoute><Onboarding /></ProtectedRoute>} />
      <Route path="/chat/:id?" component={() => <ProtectedRoute><Chat /></ProtectedRoute>} />
      <Route path="/ai-query" component={() => <ProtectedRoute><AIQuery /></ProtectedRoute>} />
      <Route path="/policy-search" component={() => <ProtectedRoute><PolicySearch /></ProtectedRoute>} />
      <Route path="/document-library" component={() => <ProtectedRoute><DocumentLibrary /></ProtectedRoute>} />
      <Route path="/conversation-history" component={() => <ProtectedRoute><ConversationHistory /></ProtectedRoute>} />
      <Route path="/faq" component={() => <ProtectedRoute><FAQ /></ProtectedRoute>} />
      <Route path="/external-sources" component={() => 
        <ProtectedRoute>
          <RoleRestrictedRoute 
            requiredPermission="canAccessExternalSources"
            fallbackTitle="Administrator Access Required"
            fallbackDescription="External data sources management is restricted to system administrators only due to security implications."
          >
            <ExternalSources />
          </RoleRestrictedRoute>
        </ProtectedRoute>
      } />
      <Route path="/database-sources" component={() => 
        <ProtectedRoute>
          <RoleRestrictedRoute 
            requiredPermission="canAccessDataIntegration"
            fallbackTitle="Administrator Access Required"
            fallbackDescription="Database sources and configuration is restricted to system administrators only."
          >
            <DatabaseSources />
          </RoleRestrictedRoute>
        </ProtectedRoute>
      } />
      <Route path="/admin-dashboard" component={() => 
        <ProtectedRoute>
          <RoleRestrictedRoute 
            requiredPermission="canAccessAdmin"
            fallbackTitle="Administrator Access Required"
            fallbackDescription="This dashboard is only accessible to system administrators."
          >
            <AdminDashboard />
          </RoleRestrictedRoute>
        </ProtectedRoute>
      } />
      <Route path="/security-settings" component={() => 
        <ProtectedRoute>
          <RoleRestrictedRoute 
            requiredPermission="canAccessSecurity"
            fallbackTitle="Administrator Access Required"
            fallbackDescription="Security settings are restricted to system administrators only due to critical system security implications."
          >
            <SecuritySettings />
          </RoleRestrictedRoute>
        </ProtectedRoute>
      } />
      <Route path="/workflow-management" component={() => 
        <ProtectedRoute>
          <RoleRestrictedRoute 
            requiredPermission="canAccessWorkflows"
            fallbackTitle="Management Access Required"
            fallbackDescription="Workflow management requires administrator or manager-level access."
          >
            <WorkflowManagement />
          </RoleRestrictedRoute>
        </ProtectedRoute>
      } />
      <Route path="/integration-management" component={() => 
        <ProtectedRoute>
          <RoleRestrictedRoute 
            requiredPermission="canAccessIntegration"
            fallbackTitle="Administrator Access Required"
            fallbackDescription="System integration management is restricted to administrators only due to critical system dependencies."
          >
            <IntegrationManagement />
          </RoleRestrictedRoute>
        </ProtectedRoute>
      } />
      <Route path="/reports-management" component={() => 
        <ProtectedRoute>
          <RoleRestrictedRoute 
            requiredPermission="canAccessReports"
            fallbackTitle="Management Access Required"
            fallbackDescription="Reports management requires administrator or manager-level access to sensitive organizational data."
          >
            <ReportsManagement />
          </RoleRestrictedRoute>
        </ProtectedRoute>
      } />
      <Route path="/data-integration-management" component={() => 
        <ProtectedRoute>
          <RoleRestrictedRoute 
            requiredPermission="canAccessDataIntegration"
            fallbackTitle="Administrator Access Required"
            fallbackDescription="Database and data integration management is restricted to administrators only due to sensitive data access."
          >
            <DataIntegrationManagement />
          </RoleRestrictedRoute>
        </ProtectedRoute>
      } />
      <Route path="/document-summarization" component={() => <ProtectedRoute><DocumentSummarization /></ProtectedRoute>} />
      <Route path="/advanced-upload" component={() => 
        <ProtectedRoute>
          <RoleRestrictedRoute 
            requiredPermission="canUploadDocuments"
            fallbackTitle="Manager Access Required"
            fallbackDescription="Advanced file processing and upload capabilities require manager or administrator-level access."
          >
            <AdvancedUpload />
          </RoleRestrictedRoute>
        </ProtectedRoute>
      } />
      <Route path="/redaction-management" component={() => 
        <ProtectedRoute>
          <RoleRestrictedRoute 
            requiredPermission="canAccessSecurity"
            fallbackTitle="Administrator Access Required"
            fallbackDescription="AI Redaction Management requires administrator access due to sensitive data handling and security implications."
          >
            <RedactionManagement />
          </RoleRestrictedRoute>
        </ProtectedRoute>
      } />
      <Route path="/intent-authorization" component={() => 
        <ProtectedRoute>
          <RoleRestrictedRoute 
            requiredPermission="canAccessIntentAuthorization"
            fallbackTitle="Administrator Access Required"
            fallbackDescription="Intent-level authorization management is restricted to administrators only as it controls core security permissions."
          >
            <IntentAuthorization />
          </RoleRestrictedRoute>
        </ProtectedRoute>
      } />
      <Route path="/user-management" component={() => 
        <ProtectedRoute>
          <RoleRestrictedRoute 
            requiredPermission="canManageUsers"
            fallbackTitle="Administrator Access Required"
            fallbackDescription="User management is restricted to administrators only as it controls user accounts and permissions."
          >
            <UserManagement />
          </RoleRestrictedRoute>
        </ProtectedRoute>
      } />
      
      {/* 404 fallback */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const [showGlobalUpload, setShowGlobalUpload] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleGlobalFileSelect = (file: File) => {
    setSelectedFile(file);
    setShowGlobalUpload(true);
  };

  const handleGlobalUploadComplete = () => {
    setShowGlobalUpload(false);
    setSelectedFile(null);
    // Optionally refresh data or show success message
  };

  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <AuthProvider>
          <TooltipProvider>
            <Toaster />
            <Router />
            <OnboardingIndicator />
            <GlobalDragOverlay onFileSelect={handleGlobalFileSelect} />
          
          {/* Global Upload Modal */}
          {showGlobalUpload && selectedFile && (
            <DocumentUpload
              onClose={() => {
                setShowGlobalUpload(false);
                setSelectedFile(null);
              }}
              onUpload={handleGlobalUploadComplete}
              initialFile={selectedFile}
            />
          )}
          </TooltipProvider>
        </AuthProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}

export default App;
