

import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { VideoCard } from '@/components/dashboard/VideoCard';
import { VideoSettingsPanel } from '@/components/dashboard/VideoSettingsPanel';
import { PlanOverviewCard } from '@/components/dashboard/PlanOverviewCard';
import { CreateProjectModal } from '@/components/dashboard/CreateProjectModal';
import { useState, useEffect } from 'react';
import { useToast } from "@/hooks/use-toast";
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { listMediaDeliverables } from '@/lib/mediaStoreSupabase';
import { MediaDeliverable, Subscription } from '@/lib/types';
import { Plus, Loader2 } from 'lucide-react';

export default function Dashboard() {
  const { profile } = useAuth();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [createProjectOpen, setCreateProjectOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deliverables, setDeliverables] = useState<MediaDeliverable[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    async function fetchDashboardData() {
      if (!profile?.accountId) {
        setLoading(false);
        return;
      }

      try {
        const [deliverablesData, subRes, accountRes] = await Promise.all([
          listMediaDeliverables(profile.accountId),
          supabase.from('subscriptions').select('*').eq('account_id', profile.accountId).order('created_at', { ascending: false }).limit(1).maybeSingle(),
          supabase.from('accounts').select('plan').eq('id', profile.accountId).maybeSingle(),
        ]);

        if (subRes.error) console.error('Failed to fetch subscription:', subRes.error);

        setDeliverables(deliverablesData);
        if (subRes.data) {
          setSubscription(subRes.data as unknown as Subscription);
        } else if (accountRes.data?.plan) {
          // Fallback: mock payment may only update accounts.plan — show tier so platform reflects it
          setSubscription({
            id: '',
            accountId: profile.accountId,
            plan: accountRes.data.plan as 'song' | 'tune' | 'anthem',
            status: 'active',
            currentPeriodStart: new Date().toISOString(),
            currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
            priceMonthly: 0,
            provider: 'helcim',
            helcimSubscriptionId: null,
            paymentLinkUrl: null,
            createdAt: new Date().toISOString(),
          } as Subscription);
        } else {
          setSubscription(null);
        }
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
  }, [profile?.accountId]);

  const handleAction = (action: string) => {
    if (action === 'preview') {
      console.log('Open preview');
    } else {
      setSettingsOpen(true);
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-gray-500 mt-2 text-sm">Completed videos for this week</p>
        </div>
        <div className="flex items-center gap-4">
          <Button
            className="bg-black text-white hover:bg-gray-800 rounded-none h-12 px-8 font-black uppercase tracking-widest text-[10px]"
            onClick={() => setCreateProjectOpen(true)}
          >
            New Project
          </Button>
          <div className="md:w-64 hidden md:block">
            <PlanOverviewCard
              plan={subscription?.plan?.toUpperCase() || 'FREE'}
              limit={subscription?.plan === 'anthem' ? '20/WK' : (subscription?.plan === 'tune' ? '10/WK' : '7/WK')}
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-gray-300" />
        </div>
      ) : (
        /* Main Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {deliverables.length > 0 ? (
            deliverables.map((video) => (
              <VideoCard
                key={video.id}
                title={video.title}
                type={video.type}
                duration={`${Math.floor(video.durationSeconds / 60)}:${(video.durationSeconds % 60).toString().padStart(2, '0')}`}
                thumbnailUrl={video.thumbnailUrls?.[0] || ''}
                onAction={handleAction}
              />
            ))
          ) : (
            <div className="col-span-full border-2 border-dashed border-gray-200 p-12 text-center">
              <p className="text-gray-400 font-bold uppercase tracking-widest text-[10px]">No deliverables found for this week</p>
            </div>
          )}

          {/* Add / New Project Card */}
          <button
            onClick={() => setCreateProjectOpen(true)}
            className="bg-white border-2 border-black border-dashed rounded-none flex flex-col items-center justify-center p-6 hover:bg-gray-50 transition-colors h-full min-h-[200px] aspect-video group shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-x-1 hover:translate-y-1 hover:shadow-none"
          >
            <div className="w-12 h-12 bg-gray-100 flex items-center justify-center mb-3 group-hover:bg-gray-200 transition-colors border border-black">
              <Plus className="w-6 h-6 text-black" />
            </div>
            <span className="font-black text-[10px] uppercase tracking-widest text-black">New Project</span>
          </button>
        </div>
      )}

      <VideoSettingsPanel
        open={settingsOpen}
        onOpenChange={(open) => {
          setSettingsOpen(open);
          if (!open) {
            toast({
              title: "Settings Saved",
              description: "Your video configuration has been updated.",
            });
          }
        }}
      />

      <CreateProjectModal
        open={createProjectOpen}
        onOpenChange={setCreateProjectOpen}
        currentPlan={(subscription?.plan as any) || 'song'}
      />
    </DashboardLayout>
  );
}
