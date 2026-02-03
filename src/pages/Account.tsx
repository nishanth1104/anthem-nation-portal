import { AppShell } from '@/components/minimal/AppShell';
import { Section } from '@/components/minimal/Section';
import { useAuth } from '@/contexts/AuthContext';

export default function Account() {
  const { user } = useAuth();

  return (
    <AppShell>
      <div className="mb-12">
        <h1 className="text-3xl font-medium tracking-tight">Account</h1>
        <p className="text-gray-400 mt-2">Personal Settings</p>
      </div>

      <Section title="Account Settings">
        <div className="space-y-8">
          <div>
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-1">
              Email Address
            </p>
            <p className="text-lg">{user?.email}</p>
          </div>

          <div>
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-1">
              User Identifier
            </p>
            <p className="text-sm font-mono text-gray-400">{user?.id}</p>
          </div>
        </div>
      </Section>
    </AppShell>
  );
}
