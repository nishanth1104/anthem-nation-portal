
import * as Sentry from "@sentry/react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";

const SentryRoutes = Sentry.withSentryReactRouterV6Routing(Routes);
import Auth from "./pages/Auth";
import AuthCallback from "./pages/AuthCallback";
import CheckEmail from "./pages/CheckEmail";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import NotFound from "./pages/NotFound";

// Admin & Editor Pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminProjects from "./pages/admin/AdminProjects";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminAlertsPage from "./pages/admin/AdminAlertsPage";
import AdminAnalytics from "./pages/admin/AdminAnalytics";
import Analytics from "./pages/admin/Analytics";
import ProjectEditor from "./pages/editor/ProjectEditor";
import { EditorProjects } from "./pages/editor/EditorProjects";
import { EditorInbox } from "./pages/editor/EditorInbox";
import Settings from "./pages/Settings";
import Automations from "./pages/Automations";

const queryClient = new QueryClient();

const AppEditor = () => (
    <QueryClientProvider client={queryClient}>
        <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
                <AuthProvider>
                    <SentryRoutes>
                        {/* Default to Admin Dashboard for this portal (Pulse view) */}
                        <Route path="/" element={<ProtectedRoute allowedRoles={['admin', 'editor']}><AdminDashboard /></ProtectedRoute>} />

                        <Route path="/auth" element={<Auth />} />
                        <Route path="/auth/callback" element={<AuthCallback />} />
                        <Route path="/auth/check-email" element={<CheckEmail />} />
                        <Route path="/login" element={<Login />} />
                        <Route path="/signup" element={<Signup />} />

                        {/* Admin & Editor Specific Routes */}
                        <Route path="/admin" element={
                            <ProtectedRoute allowedRoles={['admin']}>
                                <AdminUsers />
                            </ProtectedRoute>
                        } />

                        <Route path="/projects" element={
                            <ProtectedRoute allowedRoles={['admin', 'editor']}>
                                <AdminProjects />
                            </ProtectedRoute>
                        } />

                        <Route path="/alerts" element={
                            <ProtectedRoute allowedRoles={['admin', 'editor']}>
                                <AdminAlertsPage />
                            </ProtectedRoute>
                        } />

                        <Route path="/analytics" element={
                            <ProtectedRoute allowedRoles={['admin', 'editor']}>
                                <AdminAnalytics />
                            </ProtectedRoute>
                        } />

                        {/* New Admin Feature Routes */}
                        <Route path="/admin/analytics" element={
                            <ProtectedRoute allowedRoles={['admin']}>
                                <Analytics />
                            </ProtectedRoute>
                        } />

                        <Route path="/admin/automations" element={
                            <ProtectedRoute allowedRoles={['admin']}>
                                <Automations />
                            </ProtectedRoute>
                        } />

                        {/* Editor Portal Routes */}
                        <Route path="/editor" element={
                            <ProtectedRoute allowedRoles={['admin', 'editor']}>
                                <Navigate to="/editor/projects" replace />
                            </ProtectedRoute>
                        } />
                        <Route path="/editor/projects" element={
                            <ProtectedRoute allowedRoles={['admin', 'editor']}>
                                <EditorProjects />
                            </ProtectedRoute>
                        } />
                        <Route path="/editor/projects/:id" element={
                            <ProtectedRoute allowedRoles={['admin', 'editor']}>
                                <ProjectEditor />
                            </ProtectedRoute>
                        } />
                        <Route path="/editor/inbox" element={
                            <ProtectedRoute allowedRoles={['admin', 'editor']}>
                                <EditorInbox />
                            </ProtectedRoute>
                        } />
                        <Route path="/editor/settings" element={
                            <ProtectedRoute allowedRoles={['admin', 'editor']}>
                                <Settings />
                            </ProtectedRoute>
                        } />

                        {/* Common Settings */}
                        <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />

                        {/* Prevent access to client routes on this port but allow the ones we moved */}
                        <Route path="/dashboard" element={<NotFound />} />
                        <Route path="*" element={<NotFound />} />
                    </SentryRoutes>
                </AuthProvider>
            </BrowserRouter>
        </TooltipProvider>
    </QueryClientProvider>
);

export default AppEditor;
