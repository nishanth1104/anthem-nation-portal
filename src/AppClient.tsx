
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

// Client Pages
import Dashboard from "./pages/Dashboard";
import Projects from "./pages/Projects";
import ProjectDetails from "./pages/ProjectDetails";
import Media from "./pages/Media";
import Invoices from "./pages/Invoices";
import Subscription from "./pages/Subscription";
import Profile from "./pages/account/Profile";
import Settings from "./pages/Settings";
import Account from "./pages/Account";
import Calendar from "./pages/Calendar";
import BrandKit from "./pages/BrandKit";
import Performance from "./pages/Performance";
import Templates from "./pages/Templates";
import SocialPosts from "./pages/SocialPosts";

const queryClient = new QueryClient();

const AppClient = () => (
    <QueryClientProvider client={queryClient}>
        <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
                <AuthProvider>
                    <SentryRoutes>
                        <Route path="/" element={<ProtectedRoute><Projects /></ProtectedRoute>} />
                        <Route path="/auth" element={<Auth />} />
                        <Route path="/auth/callback" element={<AuthCallback />} />
                        <Route path="/auth/check-email" element={<CheckEmail />} />
                        <Route path="/login" element={<Login />} />
                        <Route path="/signup" element={<Signup />} />

                        {/* Protected Client Routes */}
                        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                        <Route path="/projects" element={<ProtectedRoute><Projects /></ProtectedRoute>} />
                        <Route path="/projects/:id" element={<ProtectedRoute><ProjectDetails /></ProtectedRoute>} />
                        <Route path="/media" element={<ProtectedRoute><Media /></ProtectedRoute>} />
                        <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
                        <Route path="/billing/invoices" element={<ProtectedRoute><Invoices /></ProtectedRoute>} />
                        <Route path="/billing/subscription" element={<ProtectedRoute><Subscription /></ProtectedRoute>} />
                        <Route path="/account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
                        <Route path="/account/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />

                        {/* New Feature Routes */}
                        <Route path="/calendar" element={<ProtectedRoute><Calendar /></ProtectedRoute>} />
                        <Route path="/brand-kit" element={<ProtectedRoute><BrandKit /></ProtectedRoute>} />
                        <Route path="/performance" element={<ProtectedRoute><Performance /></ProtectedRoute>} />
                        <Route path="/templates" element={<ProtectedRoute><Templates /></ProtectedRoute>} />
                        <Route path="/social-posts" element={<ProtectedRoute><SocialPosts /></ProtectedRoute>} />

                        {/* Catch all to handle legacy or admin routes by redirecting or showing 404 */}
                        <Route path="/admin" element={<NotFound />} />
                        <Route path="/editor/*" element={<NotFound />} />
                        <Route path="*" element={<NotFound />} />
                    </SentryRoutes>
                </AuthProvider>
            </BrowserRouter>
        </TooltipProvider>
    </QueryClientProvider>
);

export default AppClient;
