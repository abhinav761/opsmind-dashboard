import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { WorkspaceProvider } from "@/contexts/WorkspaceContext";
import IncidentBrief from "./pages/incidents/IncidentBrief.tsx";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Index from "./pages/public/Index.tsx";
import Dashboard from "./pages/monitoring/Dashboard.tsx";
import Projects from "./pages/projects/Projects.tsx";
import ProjectDetails from "./pages/projects/ProjectDetails.tsx";
import Architecture from "./pages/monitoring/Architecture.tsx";
import ActivityPage from "./pages/monitoring/Activity.tsx";
import Analytics from "./pages/monitoring/Analytics.tsx";
import Settings from "./pages/account/Settings.tsx";
import LeaderConsole from "./pages/monitoring/LeaderConsole.tsx";
import Profile from "./pages/account/Profile.tsx";
import NotFound from "./pages/public/NotFound.tsx";
import Login from "./pages/account/Login.tsx";
import OAuthConsent from "./pages/account/OAuthConsent.tsx";
import ObservabilityGuide from "./pages/public/ObservabilityGuide.tsx";
import { RouteSeo } from "@/components/app/RouteSeo";
import RootCause from "./pages/incidents/RootCause.tsx";
import Alerts from "./pages/incidents/Alerts.tsx";
import ServiceDetail from "./pages/monitoring/ServiceDetail.tsx";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <WorkspaceProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <RouteSeo />
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Index />} />
              <Route path="/login" element={<Login />} />
              <Route
                path="/guides/observability-best-practices"
                element={<ObservabilityGuide />}
              />
              <Route
                path="/.lovable/oauth/consent"
                element={<OAuthConsent />}
              />

              {/* Protected Routes */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/projects"
                element={
                  <ProtectedRoute>
                    <Projects />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/projects/:slug"
                element={
                  <ProtectedRoute>
                    <ProjectDetails />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/architecture"
                element={
                  <ProtectedRoute>
                    <Architecture />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/activity"
                element={
                  <ProtectedRoute>
                    <ActivityPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/analytics"
                element={
                  <ProtectedRoute>
                    <Analytics />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute>
                    <Settings />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/rca"
                element={
                  <ProtectedRoute>
                    <RootCause />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/brief"
                element={
                  <ProtectedRoute>
                    <IncidentBrief />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/alerts"
                element={
                  <ProtectedRoute>
                    <Alerts />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/services/:name"
                element={
                  <ProtectedRoute>
                    <ServiceDetail />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/leader-console"
                element={
                  <ProtectedRoute>
                    <LeaderConsole />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                }
              />

              {/* Catch-all Route */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </WorkspaceProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
