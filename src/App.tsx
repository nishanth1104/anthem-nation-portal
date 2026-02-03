
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import Auth from "./pages/Auth";
import AuthCallback from "./pages/AuthCallback";
import CheckEmail from "./pages/CheckEmail";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Account from "./pages/Account";
import NotFound from "./pages/NotFound";

// New Pages
import Dashboard from "./pages/Dashboard";
import Projects from "./pages/Projects";
import ProjectDetails from "./pages/ProjectDetails";
import Media from "./pages/Media";
import Invoices from "./pages/Invoices";
import Subscription from "./pages/Subscription";
import Profile from "./pages/account/Profile";
import Settings from "./pages/Settings";
import AdminDashboard from "./pages/admin/AdminDashboard";
import ProjectEditor from "./pages/editor/ProjectEditor";
import { EditorDashboard } from "./pages/editor/EditorDashboard";
import { EditorTasks } from "./pages/editor/EditorTasks";
import { EditorProjects } from "./pages/editor/EditorProjects";
import { EditorInbox } from "./pages/editor/EditorInbox";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<ProtectedRoute><Projects /></ProtectedRoute>} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/auth/check-email" element={<CheckEmail />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />

            {/* Protected Client Routes */}
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />

            <Route path="/projects" element={
              <ProtectedRoute>
                <Projects />
              </ProtectedRoute>
            } />

            <Route path="/projects/:id" element={
              <ProtectedRoute>
                <ProjectDetails />
              </ProtectedRoute>
            } />

            <Route path="/media" element={
              <ProtectedRoute>
                <Media />
              </ProtectedRoute>
            } />

            <Route path="/settings" element={
              <ProtectedRoute>
                <Settings />
              </ProtectedRoute>
            } />

            <Route path="/billing/invoices" element={
              <ProtectedRoute>
                <Invoices />
              </ProtectedRoute>
            } />

            <Route path="/billing/subscription" element={
              <ProtectedRoute>
                <Subscription />
              </ProtectedRoute>
            } />

            <Route path="/account/profile" element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } />

            <Route path="/account/support" element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } />

            {/* Admin & Editor Routes */}
            <Route path="/admin" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            } />

            {/* Editor Portal Routes */}
            <Route path="/editor/dashboard" element={
              <ProtectedRoute allowedRoles={['admin', 'editor']}>
                <EditorDashboard />
              </ProtectedRoute>
            } />
            <Route path="/editor/tasks" element={
              <ProtectedRoute allowedRoles={['admin', 'editor']}>
                <EditorTasks />
              </ProtectedRoute>
            } />
            <Route path="/editor/projects" element={
              <ProtectedRoute allowedRoles={['admin', 'editor']}>
                <EditorProjects />
              </ProtectedRoute>
            } />
            <Route path="/editor/inbox" element={
              <ProtectedRoute allowedRoles={['admin', 'editor']}>
                <EditorInbox />
              </ProtectedRoute>
            } />

            <Route path="/editor/projects/:id" element={
              <ProtectedRoute allowedRoles={['admin', 'editor']}>
                <ProjectEditor />
              </ProtectedRoute>
            } />

            {/* Legacy/Other */}
            <Route
              path="/account"
              element={
                <ProtectedRoute>
                  <Account />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
