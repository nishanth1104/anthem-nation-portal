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
    <div className="flex min-h-screen flex-col">
      {/* Header */}
      <header className="border-b border-border">
        <div className="container flex h-16 items-center">
          <span className="text-lg font-medium tracking-tight">Anthem Nation</span>
        </div>
      </header>

      {/* Main content */}
      <main className="flex flex-1 items-center justify-center px-4">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-medium tracking-tight mb-4">Check your email</h1>
          
          <p className="text-sm text-muted-foreground mb-2">
            We sent a sign-in link to:
          </p>
          
          <p className="text-sm font-medium mb-8">
            {email}
          </p>

          <div className="border-t border-border pt-6">
            <p className="text-sm text-muted-foreground mb-4">
              Click the link in your email to sign in. If you don't see it, check your spam folder.
            </p>

            <Link 
              to="/auth" 
              className="text-sm text-foreground underline underline-offset-4 hover:text-muted-foreground transition-colors"
            >
              Use a different email
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
