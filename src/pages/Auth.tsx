import { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { z } from 'zod';
import { TextInput } from '@/components/minimal/TextInput';
import { PrimaryButton } from '@/components/minimal/PrimaryButton';

const emailSchema = z.string().trim().email({ message: "Please enter a valid email address" });

export default function Auth() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  // Redirect if already logged in
  if (!authLoading && user) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validate email
    const result = emailSchema.safeParse(email);
    if (!result.success) {
      setError(result.error.errors[0].message);
      return;
    }

    setLoading(true);

    const redirectUrl = `${window.location.origin}/`;

    const { error: signInError } = await supabase.auth.signInWithOtp({
      email: result.data,
      options: {
        emailRedirectTo: redirectUrl,
      },
    });

    setLoading(false);

    if (signInError) {
      setError(signInError.message);
      return;
    }

    // Navigate to check email screen
    navigate('/auth/check-email', { state: { email: result.data } });
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <p className="text-sm">Loading...</p>
      </div>
    );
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
        <div className="w-full max-w-sm border border-gray-100 p-8 sm:p-12">
          <h1 className="text-4xl font-medium tracking-tighter mb-16 text-center italic">Sign in</h1>

          <form onSubmit={handleSubmit} className="space-y-10">
            <TextInput
              label="Email address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              required
              autoComplete="email"
              disabled={loading}
            />

            {error && (
              <p className="text-sm text-black border-l-2 border-black pl-3 py-1">{error}</p>
            )}

            <PrimaryButton
              type="submit"
              disabled={loading}
              className="w-full py-4 text-base"
            >
              {loading ? 'Sending...' : 'Continue'}
            </PrimaryButton>
          </form>

          <p className="mt-12 text-[10px] text-gray-400 text-center uppercase tracking-widest leading-relaxed">
            We'll send you a magic link<br />to sign in securely.
          </p>
        </div>
      </main>
    </div>
  );
}
