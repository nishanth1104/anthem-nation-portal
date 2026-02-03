import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

export function TopNav() {
  const { signOut } = useAuth();

  return (
    <header className="border-b border-border bg-white h-16 fixed top-0 w-full z-10">
      <div className="max-w-4xl mx-auto px-4 h-full flex items-center justify-between">
        <Link to="/" className="text-lg font-medium">
          <span className="font-brand">Anthem Agency</span>
        </Link>
        <div className="flex items-center gap-6">
          <Link to="/account" className="text-sm hover:text-gray-500 transition-colors">
            Account
          </Link>
          <button 
            onClick={() => signOut()}
            className="text-sm hover:text-gray-500 transition-colors"
          >
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
