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
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Chat} />
      <Route path="/chat/:id?" component={Chat} />
      <Route path="/policy-search" component={PolicySearch} />
      <Route path="/document-library" component={DocumentLibrary} />
      <Route path="/conversation-history" component={ConversationHistory} />
      <Route path="/faq" component={FAQ} />
      <Route path="/external-sources" component={ExternalSources} />
      <Route path="/database-sources" component={DatabaseSources} />
      <Route path="/admin-dashboard" component={AdminDashboard} />
      <Route path="/security-settings" component={SecuritySettings} />
      <Route path="/workflow-management" component={WorkflowManagement} />
      <Route path="/integration-management" component={IntegrationManagement} />
      <Route path="/reports-management" component={ReportsManagement} />
      <Route path="/data-integration-management" component={DataIntegrationManagement} />
      <Route path="/document-summarization" component={DocumentSummarization} />
      <Route path="/intent-authorization" component={IntentAuthorization} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
