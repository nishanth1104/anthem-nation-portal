import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useLogto, UserInfoResponse } from '@logto/react';
import { supabase } from '@/lib/supabaseClient';
import { logger } from '@/lib/logger';
import { toast } from '@/hooks/use-toast';

interface Profile {
  id: string;
  user_id: string;
  account_id: string;
  created_at: string;
  updated_at: string;
}

interface AuthContextType {
  user: UserInfoResponse | null;
  isAuthenticated: boolean;
  profile: Profile | null;
  loading: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, fetchUserInfo, signIn, signOut: logtoSignOut, isLoading: isLogtoLoading } = useLogto();
  const [user, setUser] = useState<UserInfoResponse | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      // If Logto is still loading SDK state, wait.
      if (isLogtoLoading) {
        logger.log('AuthProvider: Logto SDK is loading...');
        return;
      }

      logger.log('AuthProvider: Logto loading finished. isAuthenticated:', isAuthenticated);

      if (isAuthenticated) {
        try {
          logger.log('AuthProvider: Fetching user info...');
          // Reduced timeout to 8s for better UX
          const userInfo = await Promise.race([
            fetchUserInfo(),
            new Promise<null>((_, reject) => setTimeout(() => reject(new Error('Auth Timeout')), 8000))
          ]);

          if (userInfo && userInfo.email) {
            logger.log('AuthProvider: User info received:', userInfo.email);
            setUser(userInfo);
            await loadProfileByEmail(userInfo.email);
          } else {
            throw new Error('No user email found in authentication response');
          }
        } catch (error) {
          logger.error('AuthProvider: initAuth error:', error);
          // Fail closed - show error to user
          toast({
            title: "Authentication Error",
            description: "Failed to authenticate. Please try logging in again.",
            variant: "destructive"
          });
          setUser(null);
          setProfile(null);
          setLoading(false);
        }
      } else {
        logger.log('AuthProvider: Not authenticated.');
        setUser(null);
        setProfile(null);
        setLoading(false);
      }
    };

    initAuth();
  }, [isAuthenticated, isLogtoLoading, fetchUserInfo]);

  const loadProfileByEmail = async (email: string) => {
    try {
      logger.log('AuthProvider: loadProfile for:', email);

      // Find user-specific account
      const { data: accountData, error: accountError } = await supabase
        .from('accounts')
        .select('id')
        .eq('email', email)
        .single();

      if (accountError || !accountData) {
        throw new Error(`No account found for ${email}. Please contact support.`);
      }

      const accountId = accountData.id;
      logger.log('AuthProvider: Found account_id:', accountId);

      // Find profile
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('account_id', accountId)
        .limit(1)
        .single();

      if (profileError || !profileData) {
        throw new Error('Profile not found. Please contact support.');
      }

      logger.log('AuthProvider: Profile loaded successfully.');
      setProfile(profileData);
    } catch (error) {
      logger.error('AuthProvider: loadProfile error:', error);
      // Fail closed - don't create virtual profiles
      toast({
        title: "Profile Error",
        description: error instanceof Error ? error.message : "Failed to load profile",
        variant: "destructive"
      });
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async () => {
    logger.log('AuthProvider: Starting signIn flow...');
    await signIn(`${window.location.origin}/callback`);
  };

  const handleSignOut = async () => {
    await logtoSignOut(window.location.origin);
    setUser(null);
    setProfile(null);
    setLoading(true); // Reset for next session
  };

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated,
      profile,
      loading: loading,
      signIn: handleSignIn,
      signOut: handleSignOut
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
