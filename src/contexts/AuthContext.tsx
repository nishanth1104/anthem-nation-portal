import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';
import { Session, User } from '@supabase/supabase-js';
import { useNotifications, Notification } from '@/hooks/useNotifications';
import { mockProfile } from '@/lib/mockData';

interface Profile {
  id: string; // Internal profiles.id
  userId: string; // auth.users.id
  email: string | null;
  fullName: string | null;
  displayName: string | null;
  companyName: string | null;
  accountId: string | null;
  role: string;
  timezone: string;
  avatarUrl: string | null;
  emailNotifications: boolean;
  marketingEmails: boolean;
  weeklyDigest: boolean;
  clipsPerWeek: number | null;
  created_at: string;
  updated_at: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isAuthenticated: boolean;
  profile: Profile | null;
  loading: boolean;
  signInWithOtp: (email: string) => Promise<void>;
  signInWithPassword: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  // Notification support
  notifications: Notification[];
  unreadNotificationCount: number;
  markNotificationsAsRead: (ids?: string[]) => Promise<void>;
  refreshNotifications: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const IS_DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  // Use the notifications hook with the current user ID
  const {
    notifications,
    unreadCount,
    markAsRead,
    refresh: refreshNotifications,
  } = useNotifications({
    userId: user?.id,
    showToastOnNew: true
  });

  // In demo mode, set mock user immediately
  useEffect(() => {
    if (IS_DEMO_MODE) {
      console.log('Demo mode: Using mock profile');
      setUser({
        id: mockProfile.userId,
        email: mockProfile.email,
        app_metadata: {},
        user_metadata: {},
        aud: 'authenticated',
        created_at: mockProfile.created_at,
      } as User);
      setProfile(mockProfile as Profile);
      setLoading(false);
      return;
    }
  }, [IS_DEMO_MODE]);

  if (!IS_DEMO_MODE && (!isSupabaseConfigured || !supabase)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white p-8">
        <div className="max-w-lg w-full border-2 border-black p-8 bg-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
          <h1 className="text-2xl font-black uppercase tracking-tight mb-2">Configuration required</h1>
          <p className="text-sm text-gray-600 mb-4">
            Add <code className="bg-gray-100 px-1">VITE_SUPABASE_URL</code> and{' '}
            <code className="bg-gray-100 px-1">VITE_SUPABASE_ANON_KEY</code> to your <code className="bg-gray-100 px-1">.env</code> or <code className="bg-gray-100 px-1">.env.local</code>, then restart the dev server.
          </p>
          <p className="text-xs text-gray-500">Client portal cannot load without Supabase.</p>
        </div>
      </div>
    );
  }

  useEffect(() => {
    logger.log('AuthProvider: Initializing with session helpers...');

    // Get initial session
    supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      logger.log('AuthProvider: Initial session:', !!initialSession);
      setSession(initialSession);
      setUser(initialSession?.user ?? null);

      if (initialSession?.user) {
        loadProfile(initialSession.user.id).finally(() => {
          setLoading(false);
        });
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      logger.log('AuthProvider: Auth state changed:', _event, 'Has session:', !!newSession);
      setSession(newSession);
      setUser(newSession?.user ?? null);

      if (newSession?.user) {
        loadProfile(newSession.user.id);
      } else {
        setProfile(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const loadProfile = async (userId: string) => {
    try {
      logger.log('AuthProvider: Loading profile for:', userId);
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) {
        logger.warn('AuthProvider: Error fetching profile:', error);

        if (error.code === 'PGRST116') {
          const fallbackProfile: Profile = {
            id: userId,
            userId: userId,
            email: null,
            fullName: 'Guest',
            displayName: 'Guest',
            companyName: null,
            accountId: null,
            role: 'client',
            timezone: 'America/New_York',
            avatarUrl: null,
            emailNotifications: true,
            marketingEmails: false,
            weeklyDigest: true,
            clipsPerWeek: 0,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          };
          setProfile(fallbackProfile);
          return;
        }
        return;
      }

      if (data) {
        logger.log('AuthProvider: Profile loaded successfully.');
        if (!(data as any).account_id) {
          logger.warn('AuthProvider: Profile found but account_id is missing!');
        }

        const row = data as any;
        setProfile({
          id: row.id,
          userId: row.user_id,
          email: row.email,
          fullName: row.full_name,
          displayName: row.display_name,
          companyName: row.company_name,
          accountId: row.account_id,
          role: row.role || 'client',
          timezone: row.timezone || 'America/New_York',
          avatarUrl: row.avatar_url,
          emailNotifications: !!row.email_notifications,
          marketingEmails: !!row.marketing_emails,
          weeklyDigest: !!row.weekly_digest,
          clipsPerWeek: row.clips_per_week,
          created_at: row.created_at,
          updated_at: row.updated_at
        });
      }
    } catch (err) {
      logger.error('AuthProvider: Error loading profile:', err);
    }
  };

  const signInWithOtp = async (email: string) => {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) throw error;
  };

  const signInWithPassword = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
  };

  const refreshProfile = async () => {
    if (user) await loadProfile(user.id);
  };

  return (
    <AuthContext.Provider value={{
      user,
      session,
      isAuthenticated: !!session,
      profile,
      loading,
      signInWithOtp,
      signInWithPassword,
      signOut,
      refreshProfile,
      // Notification support
      notifications,
      unreadNotificationCount: unreadCount,
      markNotificationsAsRead: markAsRead,
      refreshNotifications,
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
