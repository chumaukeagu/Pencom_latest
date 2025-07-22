import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Chat from "@/pages/chat";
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
import AuthPage from "@/pages/auth";
import NotFound from "@/pages/not-found";
import { AuthProvider } from "@/hooks/use-auth";
import ProtectedRoute from "@/components/protected-route";

function Router() {
  return (
    <Switch>
      {/* Public routes */}
      <Route path="/auth" component={AuthPage} />
      
      {/* Protected routes */}
      <Route path="/" component={() => <ProtectedRoute><Chat /></ProtectedRoute>} />
      <Route path="/chat/:id?" component={() => <ProtectedRoute><Chat /></ProtectedRoute>} />
      <Route path="/policy-search" component={() => <ProtectedRoute><PolicySearch /></ProtectedRoute>} />
      <Route path="/document-library" component={() => <ProtectedRoute><DocumentLibrary /></ProtectedRoute>} />
      <Route path="/conversation-history" component={() => <ProtectedRoute><ConversationHistory /></ProtectedRoute>} />
      <Route path="/faq" component={() => <ProtectedRoute><FAQ /></ProtectedRoute>} />
      <Route path="/external-sources" component={() => <ProtectedRoute><ExternalSources /></ProtectedRoute>} />
      <Route path="/database-sources" component={() => <ProtectedRoute><DatabaseSources /></ProtectedRoute>} />
      <Route path="/admin-dashboard" component={() => <ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
      <Route path="/security-settings" component={() => <ProtectedRoute><SecuritySettings /></ProtectedRoute>} />
      <Route path="/workflow-management" component={() => <ProtectedRoute><WorkflowManagement /></ProtectedRoute>} />
      <Route path="/integration-management" component={() => <ProtectedRoute><IntegrationManagement /></ProtectedRoute>} />
      <Route path="/reports-management" component={() => <ProtectedRoute><ReportsManagement /></ProtectedRoute>} />
      <Route path="/data-integration-management" component={() => <ProtectedRoute><DataIntegrationManagement /></ProtectedRoute>} />
      <Route path="/document-summarization" component={() => <ProtectedRoute><DocumentSummarization /></ProtectedRoute>} />
      <Route path="/intent-authorization" component={() => <ProtectedRoute><IntentAuthorization /></ProtectedRoute>} />
      
      {/* 404 fallback */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
