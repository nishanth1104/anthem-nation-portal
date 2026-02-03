import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

/**
 * Supabase magic link lands here. detectSessionInUrl runs on load;
 * we wait for auth to settle then redirect to app or login.
 */
export default function AuthCallback() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;

    if (user) {
      navigate('/', { replace: true });
      return;
    }

    // No user after loading: link may be expired, wrong device, or invalid.
    // PKCE requires opening the link in the same browser where you requested it.
    const hasAuthParams = searchParams.has('code') || searchParams.has('access_token') || searchParams.has('refresh_token');
    if (hasAuthParams) {
      // Params present but no session – give Supabase a moment, then redirect to login
      const t = setTimeout(() => navigate('/login', { replace: true }), 2000);
      return () => clearTimeout(t);
    }

    navigate('/login', { replace: true });
  }, [user, loading, navigate, searchParams]);

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-8">
      <div className="text-center">
        <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-black" />
        <h1 className="text-2xl font-black uppercase tracking-tight">Signing you in</h1>
        <p className="text-sm text-gray-500 mt-2">Completing sign in…</p>
        <p className="text-xs text-gray-400 mt-4 max-w-xs mx-auto">
          Open the magic link in the same browser where you requested it.
        </p>
      </div>
    </div>
  );
}
