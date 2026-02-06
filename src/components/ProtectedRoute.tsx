import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: string[];
}

// Check if demo mode is enabled (development only)
const isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true';

export default function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  // Skip authentication in demo mode
  if (isDemoMode) {
    console.log('Demo mode active - bypassing authentication');
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-white">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4 text-black" />
          <p className="font-brand font-bold uppercase tracking-widest text-xs">Accessing Hive Mind...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Enforce role-based access control
  if (allowedRoles && allowedRoles.length > 0) {
    const userRole = profile?.role || 'client';
    if (!allowedRoles.includes(userRole)) {
      // Redirect unauthorized users to appropriate portal
      if (userRole === 'admin' || userRole === 'editor') {
        return <Navigate to="/" replace />;
      }
      return <Navigate to="/projects" replace />;
    }
  }

  return <>{children}</>;
}
