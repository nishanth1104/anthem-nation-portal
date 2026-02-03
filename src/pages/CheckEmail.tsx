import { Link, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

export default function CheckEmail() {
  const location = useLocation();
  const email = location.state?.email;
  const { user, loading } = useAuth();

  // Redirect if already logged in
  if (!loading && user) {
    return <Navigate to="/" replace />;
  }

  // Redirect if no email was passed
  if (!email) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      {/* Header */}
      <header className="border-b border-gray-100 h-16 flex items-center">
        <div className="max-w-4xl mx-auto px-4 w-full">
          <span className="text-lg font-medium font-brand">Anthem Agency</span>
        </div>
      </header>

      {/* Main content */}
      <main className="flex flex-1 items-center justify-center px-4">
        <div className="w-full max-w-sm text-center">
          <h1 className="text-3xl font-medium tracking-tight mb-8">Check your email</h1>

          <p className="text-sm text-gray-400 mb-2 uppercase tracking-tight">
            We sent a sign-in link to
          </p>

          <p className="text-lg font-medium mb-12">
            {email}
          </p>

          <div className="border-t border-gray-100 pt-8">
            <p className="text-sm text-gray-500 mb-8">
              Click the link in your email to sign in. If you don't see it, check your spam folder.
            </p>

            <Link
              to="/auth"
              className="text-sm underline underline-offset-4 hover:text-gray-500 transition-colors"
            >
              Use a different email
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
