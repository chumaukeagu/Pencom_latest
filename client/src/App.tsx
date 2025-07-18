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
