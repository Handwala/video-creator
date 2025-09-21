import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ChatProvider } from "@/contexts/ChatContext";
import LandingPage from "./components/LandingPage";
import Dashboard from "./components/Dashboard";
import ProjectsList from "./components/ProjectsList";
import NewProjectForm from "./components/NewProjectForm";
import LoginPage from "./components/LoginPage";
import RegisterPage from "./components/RegisterPage";
import NotFound from "./pages/NotFound";
import AdminDashboard from "./pages/AdminDashboard";
import ChatPage from "./pages/ChatPage";
import ProfilePage from "./pages/ProfilePage";
import SettingsPage from "./pages/SettingsPage";
import ProjectDetailPage from "./pages/ProjectDetailPage";
import DeliveredProjects from "./components/DeliveredProjects";

const queryClient = new QueryClient();

// Protected route component
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, isLoading } = useAuth();
  
  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  return <>{children}</>;
};

const AppRoutes = () => {
  const { isAuthenticated } = useAuth();

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        
        {/* Auth routes */}
        <Route 
          path="/login" 
          element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <LoginPage />} 
        />
        <Route 
          path="/register" 
          element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <RegisterPage />} 
        />
        
        {/* Protected dashboard routes */}
        <Route 
          path="/dashboard" 
          element={
            <ProtectedRoute>
              <Dashboard>
                <ProjectsList />
              </Dashboard>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/dashboard/projects" 
          element={
            <ProtectedRoute>
              <Dashboard><ProjectsList /></Dashboard>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/dashboard/new-project" 
          element={
            <ProtectedRoute>
              <Dashboard>
                <NewProjectForm />
              </Dashboard>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/dashboard/delivered" 
          element={
            <ProtectedRoute>
              <Dashboard>
                <DeliveredProjects />
              </Dashboard>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/dashboard/support" 
          element={
            <ProtectedRoute>
              <Dashboard><div className="p-8 text-center text-muted-foreground">Support center coming soon...</div></Dashboard>
            </ProtectedRoute>
          } 
        />
        
        {/* Chat routes */}
        <Route 
          path="/chat" 
          element={
            <ProtectedRoute>
              <ChatPage />
            </ProtectedRoute>
          } 
        />
        
        {/* Admin routes */}
        <Route 
          path="/admin" 
          element={
            <ProtectedRoute>
              <AdminDashboard />
            </ProtectedRoute>
          } 
        />
        
        <Route 
          path="/dashboard/profile" 
          element={
            <ProtectedRoute>
              <Dashboard>
                <ProfilePage />
              </Dashboard>
            </ProtectedRoute>
          } 
        />
        
        <Route 
          path="/dashboard/settings" 
          element={
            <ProtectedRoute>
              <Dashboard>
                <SettingsPage />
              </Dashboard>
            </ProtectedRoute>
          } 
        />
        
        {/* Project Detail Route */}
        <Route 
          path="/projects/:id" 
          element={
            <ProtectedRoute>
              <ProjectDetailPage />
            </ProtectedRoute>
          } 
        />
        
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <ChatProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <AppRoutes />
        </TooltipProvider>
      </ChatProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
