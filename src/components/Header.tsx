import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

export function Header() {
  const { signOut } = useAuth();

  return (
    <header className="border-b border-border">
      <div className="container flex h-16 items-center justify-between">
        <Link to="/" className="text-lg font-medium tracking-tight">
          <span className="font-brand">Anthem Agency</span>
        </Link>
        
        <nav className="flex items-center gap-8">
          <Link 
            to="/account" 
            className="text-sm text-foreground hover:text-muted-foreground transition-colors"
          >
            Account
          </Link>
          <button 
            onClick={signOut}
            className="text-sm text-foreground hover:text-muted-foreground transition-colors"
          >
            Log out
          </button>
        </nav>
      </div>
    </header>
  );
}
