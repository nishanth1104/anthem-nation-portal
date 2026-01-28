import { Header } from '@/components/Header';
import { useAuth } from '@/contexts/AuthContext';

export default function Account() {
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      
      <main className="flex-1">
        <div className="container py-12">
          <h1 className="text-2xl font-medium tracking-tight mb-8">Account</h1>

          <div className="border-t border-border pt-8 space-y-6">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
                Email
              </p>
              <p className="text-sm">
                {user?.email}
              </p>
            </div>

            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
                User ID
              </p>
              <p className="text-sm font-mono">
                {user?.id}
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
