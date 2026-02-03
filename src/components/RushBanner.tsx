import { useEffect, useState } from 'react';
import { Zap, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { listProjects } from '@/lib/projectsStoreSupabase';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';

/**
 * Shows a prominent rush notification when the account has any project with priority === 'rush'
 * (set by admin in the project modal). Only visible on the client portal.
 */
export function RushBanner() {
  const { profile } = useAuth();
  const [rushProjectIds, setRushProjectIds] = useState<string[]>([]);
  const [dismissed, setDismissed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile?.accountId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    listProjects(profile.accountId).then((projects) => {
      if (cancelled) return;
      const rush = projects.filter((p) => p.priority === 'rush').map((p) => p.id);
      setRushProjectIds(rush);
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [profile?.accountId]);

  if (loading || rushProjectIds.length === 0 || dismissed) return null;

  const isStaffPortal = window.location.port === '8081';
  if (isStaffPortal) return null;

  return (
    <div
      role="alert"
      className="flex items-center justify-between gap-4 px-4 py-3 bg-amber-100 border-b-2 border-amber-500 text-amber-900"
    >
      <div className="flex items-center gap-3 min-w-0">
        <Zap className="h-5 w-5 shrink-0 text-amber-600" />
        <p className="text-sm font-bold uppercase tracking-wide">
          Rush priority is on for {rushProjectIds.length} project{rushProjectIds.length !== 1 ? 's' : ''}. We&apos;re prioritizing delivery.
        </p>
        <Link
          to="/projects"
          className="shrink-0 text-sm font-black uppercase underline underline-offset-2 hover:no-underline"
        >
          View projects
        </Link>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0 h-8 w-8 text-amber-800 hover:bg-amber-200"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss rush notification"
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}
