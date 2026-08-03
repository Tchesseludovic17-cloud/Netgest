import { Route, Switch, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { useSession } from "@/hooks/use-session";
import { SessionProvider } from "@/contexts/session-context";
import AppShell from "@/components/layout/AppShell";

import Entry from "@/pages/entry";
import Onboarding from "@/pages/onboarding";
import EmployeLogin from "@/pages/employe-login";
import Scan from "@/pages/scan";
import Ardoises from "@/pages/ardoises";
import Stock from "@/pages/stock";
import Dashboard from "@/pages/dashboard";
import ProduitDetail from "@/pages/produit-detail";
import Cloture from "@/pages/cloture";

const queryClient = new QueryClient();

function ProtectedRoutes() {
  const { maquisId, role } = useSession();

  if (!maquisId) {
    return <Redirect to="/" />;
  }

  return (
    <AppShell>
      <Switch>
        <Route path="/scan" component={Scan} />
        <Route path="/ardoises" component={Ardoises} />
        <Route path="/stock" component={Stock} />
        {role === "patron" && <Route path="/dashboard" component={Dashboard} />}
        {role === "patron" && <Route path="/cloture" component={Cloture} />}
        <Route path="/produit/:id" component={ProduitDetail} />
        <Route component={NotFound} />
      </Switch>
    </AppShell>
  );
}

function Router() {
  const { maquisId } = useSession();

  return (
    <Switch>
      <Route path="/">
        {maquisId ? <Redirect to="/scan" /> : <Entry />}
      </Route>
      <Route path="/onboarding" component={Onboarding} />
      <Route path="/employe-login" component={EmployeLogin} />
      <Route path="/:rest*">
        <ProtectedRoutes />
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        {/* WouterRouter must wrap SessionProvider so useLocation works inside it */}
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <SessionProvider>
            <Router />
          </SessionProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
