import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Loader2, Info, Check, Zap, Clock, ArrowRight, Trash2, AlertTriangle, RefreshCw } from 'lucide-react';
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { PlanType, Subscription as SubType } from '@/lib/types';
import { PLAN_PRICING } from '@/lib/pricingUtils';
import { cn } from '@/lib/utils';
import { 
  simulatePayment, 
  simulateFailedPayment, 
  simulateSubscriptionExpiry, 
  clearTestData,
  getTestDataSummary,
  PLAN_AMOUNTS,
  PLAN_NAMES
} from '@/lib/mockPaymentFlow';

const PACKAGE_ORDER: PlanType[] = ['song', 'tune', 'anthem'];

// Helcim Hosted Payment Links
const HELCIM_PAYMENT_LINKS: Record<PlanType, string> = {
  song: 'https://anthem-nation.myhelcim.com/hosted/?token=f15045e0f02635d8d0797a&amount=496.00&amountHash=f659743b6f0ba0ab1bc15e7b549f822df66dbcf90fa9ea2c7d7c6871661d0ce0',
  tune: 'https://anthem-nation.myhelcim.com/hosted/?token=16a750fa6b620e9812e16d&amount=1299.00&amountHash=974e564e8b25a7e4915b3a9c536f1e05a4aec63f0449a86a00e2eb60070e8057',
  anthem: 'https://anthem-nation.myhelcim.com/hosted/?token=1a816e51a3ce0888ebf5ee&amount=2500.00&amountHash=d649b8ace8a36ee87666999f4ac85c6b95ed30a0bdacd6ad25a688e19e16a2ac',
};

export default function Subscription() {
  const { profile, user } = useAuth();
  const [sub, setSub] = useState<SubType | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchSubscription() {
      if (!profile?.accountId) return;
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('subscriptions')
          .select('*')
          .eq('account_id', profile.accountId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        if (error) throw error;
        setSub(data ? mapSubscription(data) : null);
      } catch (error) {
        console.error('Failed to fetch subscription:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchSubscription();
  }, [profile?.accountId]);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center min-h-[50vh]">
          <Loader2 className="w-8 h-8 animate-spin text-gray-300" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-10 pb-12 font-helvetica">
        {/* Hero Header */}
        <header className="space-y-4">
          <span className="meta-label text-xs font-bold uppercase tracking-[0.2em] text-gray-500 block">
            Production Packages
          </span>
          <h1 className="font-brand text-4xl md:text-5xl font-bold tracking-tight leading-[1.1] max-w-[800px]">
            Ship clips weekly.
            <br />
            <span className="text-gray-400">Not when you feel like it.</span>
          </h1>
          <p className="text-lg text-gray-600 max-w-[600px] leading-relaxed">
            MRR buys a weekly baseline. No per-video chaos. All plans include burned-in subtitles, 
            Google Drive ingestion, and weekly batch revisions.
          </p>
        </header>

        {/* Pricing Cards */}
        <main className="dashboard-grid grid grid-cols-1 lg:grid-cols-3 gap-6">
          {PACKAGE_ORDER.map((planId) => {
            const p = PLAN_PRICING[planId];
            const isActive = sub?.plan === planId;
            const isRecommended = planId === 'tune';
            
            return (
              <article
                key={planId}
                className={cn(
                  'package-card border-[3px] border-black p-6 flex flex-col h-full bg-white transition-all',
                  'hover:translate-x-[-4px] hover:translate-y-[-4px] hover:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]',
                  isActive && 'ring-2 ring-black ring-offset-2',
                  isRecommended && 'relative'
                )}
              >
                {/* Recommended Badge */}
                {isRecommended && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="bg-black text-white text-[10px] font-bold uppercase tracking-widest px-4 py-1.5 whitespace-nowrap">
                      Most Popular
                    </span>
                  </div>
                )}

                {/* Card Header */}
                <div className="card-header border-b-[3px] border-black pb-5 mb-6">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h2 className="text-2xl font-bold tracking-tight">{p.displayName}</h2>
                      <p className="text-sm text-gray-500 mt-1">{p.tagline}</p>
                    </div>
                    {isActive && (
                      <span className="text-[10px] font-bold uppercase tracking-widest bg-black text-white px-2 py-1">
                        Active
                      </span>
                    )}
                  </div>
                  
                  {/* Price */}
                  <div className="flex items-baseline gap-1 mt-4">
                    <span className="font-brand text-4xl font-bold">${p.priceMonthly.toLocaleString()}</span>
                    <span className="text-gray-500 text-sm">/month</span>
                  </div>
                  
                  {/* Setup Fee */}
                  <p className="text-xs text-gray-400 mt-1">
                    + ${p.setupFee} one-time setup
                  </p>

                  {/* Tags */}
                  <div className="tag-row flex flex-wrap gap-2 mt-4">
                    {p.tags.map((tag) => (
                      <span
                        key={tag}
                        className={cn(
                          'text-[10px] font-bold uppercase px-2 py-1 border border-black tracking-wider',
                          (tag === 'Best Value' || tag === 'Priority Lane') && 'bg-black text-white'
                        )}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Features List */}
                <ul className="feature-list flex flex-col gap-3 flex-grow">
                  {p.features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <Check className="w-4 h-4 mt-0.5 flex-shrink-0" strokeWidth={3} />
                      <span className="text-sm leading-snug">{feature}</span>
                    </li>
                  ))}
                </ul>

                {/* Overage Info */}
                <div className="mt-6 pt-4 border-t border-gray-200">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">Extra clips</span>
                    <span className="font-bold">${p.extraClipPrice}/clip</span>
                  </div>
                  {'extraLongformPrice' in p && (
                    <div className="flex items-center justify-between text-sm mt-2">
                      <span className="text-gray-500">Extra long-form</span>
                      <span className="font-bold">${(p as { extraLongformPrice: number }).extraLongformPrice}/edit</span>
                    </div>
                  )}
                </div>

                {/* CTA Button */}
                <div className="card-actions mt-6">
                  <Button
                    className={cn(
                      'w-full rounded-none h-12 font-bold flex justify-between items-center px-4 group',
                      isRecommended 
                        ? 'bg-black text-white hover:bg-gray-800' 
                        : 'bg-white text-black border-2 border-black hover:bg-black hover:text-white'
                    )}
                    onClick={() => {
                      window.open(HELCIM_PAYMENT_LINKS[planId], '_blank', 'noopener,noreferrer');
                    }}
                  >
                    <span>Get Started</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </div>
              </article>
            );
          })}
        </main>

        {/* Add-ons Callout */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
          <div className="border-2 border-black p-5 bg-white">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="w-4 h-4" />
              <h3 className="text-xs font-bold uppercase tracking-widest">Rush Delivery</h3>
            </div>
            <p className="text-sm text-gray-600">
              Need it fast? 24-hour delivery for <strong>$50/clip</strong> or 48-hour for <strong>$25/clip</strong>. Max 5 rush clips per week.
            </p>
          </div>
          <div className="border-2 border-black p-5 bg-white">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4" />
              <h3 className="text-xs font-bold uppercase tracking-widest">Distribution</h3>
            </div>
            <p className="text-sm text-gray-600">
              We post for you. <strong>$10/clip/platform</strong> — TikTok, IG, YouTube Shorts, X. Caption + hashtags included.
            </p>
          </div>
          <div className="border-2 border-black p-5 bg-white">
            <div className="flex items-center gap-2 mb-2">
              <Info className="w-4 h-4" />
              <h3 className="text-xs font-bold uppercase tracking-widest">Source Overage</h3>
            </div>
            <p className="text-sm text-gray-600">
              Need more footage processed? <strong>$2/min</strong> for 31–60 min, <strong>$1.50/min</strong> for 61–120 min, <strong>$1/min</strong> beyond.
            </p>
          </div>
        </div>

        {/* Current Plan Status (when subscribed) */}
        {sub && (
          <div className="border-[3px] border-black p-6 bg-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] max-w-2xl">
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-1">Your Active Plan</p>
            <p className="font-brand text-2xl font-bold uppercase">{PLAN_PRICING[sub.plan]?.displayName || sub.plan}</p>
            <p className="text-sm text-gray-600 mt-2">
              ${sub.priceMonthly.toLocaleString()}/mo · Renews {new Date(sub.currentPeriodEnd).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </p>
            <div className="flex flex-wrap gap-4 mt-5">
              <Button className="rounded-none bg-black text-white hover:bg-gray-800 font-bold uppercase text-[10px] tracking-widest px-6 h-10">
                Update Payment Method
              </Button>
              <Button variant="outline" className="rounded-none border-2 border-black font-bold uppercase text-[10px] tracking-widest px-6 h-10 hover:bg-black hover:text-white">
                Manage Billing
              </Button>
            </div>
          </div>
        )}

        {/* Footer Context */}
        <footer className="footer-context mt-12 max-w-[700px]">
          <div className="border-l-4 border-black pl-6 py-2">
            <strong className="block mb-2 text-xs uppercase tracking-widest text-gray-500">How It Works</strong>
            <p className="text-sm leading-relaxed text-gray-700">
              All packages are monthly retainers paid upfront. You submit source footage via Google Drive, 
              we deliver finished clips weekly. Export specifications included for all deliverables. 
              No hidden fees. No per-video surprises.
            </p>
          </div>
        </footer>

        {/* Security Notice */}
        <div className="border-2 border-black p-6 bg-white max-w-xl">
          <div className="flex items-center gap-2 mb-2">
            <Info className="h-4 w-4" />
            <h3 className="text-[10px] font-bold uppercase tracking-widest">Secure Payments via Helcim</h3>
          </div>
          <p className="text-xs text-gray-500 leading-relaxed">
            All payment data is stored securely on Helcim&apos;s Level 1 PCI-compliant servers. 
            Anthem Agency never stores your full credit card number.
          </p>
        </div>

        {/* Developer Sandbox Simulation Tool */}
        <DevToolsPanel 
          userEmail={profile?.email || user?.email || ''}
          accountId={profile?.accountId || ''}
          userId={user?.id || ''}
          loading={loading}
          setLoading={setLoading}
        />
      </div>
    </DashboardLayout>
  );
}

// Developer Tools Panel Component
function DevToolsPanel({ 
  userEmail, 
  accountId, 
  userId,
  loading, 
  setLoading 
}: { 
  userEmail: string;
  accountId: string;
  userId: string;
  loading: boolean;
  setLoading: (loading: boolean) => void;
}) {
  const [selectedPlan, setSelectedPlan] = useState<PlanType>('song');
  const [testSummary, setTestSummary] = useState<{ subscriptions: number; invoices: number; notifications: number } | null>(null);
  const [lastResult, setLastResult] = useState<{ success: boolean; message: string } | null>(null);

  // Fetch test data summary
  useEffect(() => {
    if (accountId && userId) {
      getTestDataSummary(accountId, userId).then(setTestSummary);
    }
  }, [accountId, userId]);

  const handleSimulatePayment = async () => {
    if (!userEmail) {
      setLastResult({ success: false, message: 'Missing user email' });
      return;
    }

    const confirmed = window.confirm(
      `Simulate ${PLAN_NAMES[selectedPlan]} payment ($${PLAN_AMOUNTS[selectedPlan]})?\n\nThis will:\n• Activate your subscription\n• Create an invoice\n• Send a notification`
    );
    if (!confirmed) return;

    setLoading(true);
    setLastResult(null);
    
    const result = await simulatePayment({
      plan: selectedPlan,
      email: userEmail,
      accountId,
      userId,
    });

    setLoading(false);
    
    if (result.success) {
      setLastResult({ success: true, message: `Payment simulated! Transaction: ${result.transactionId}` });
      // Refresh summary
      if (accountId && userId) {
        getTestDataSummary(accountId, userId).then(setTestSummary);
      }
      // Reload page after short delay
      setTimeout(() => window.location.reload(), 1500);
    } else {
      setLastResult({ success: false, message: result.error || 'Simulation failed' });
    }
  };

  const handleSimulateExpiry = async () => {
    if (!accountId) {
      setLastResult({ success: false, message: 'Missing account ID' });
      return;
    }

    const confirmed = window.confirm('Simulate subscription expiry? This will mark your subscription as past_due.');
    if (!confirmed) return;

    setLoading(true);
    const result = await simulateSubscriptionExpiry(accountId);
    setLoading(false);

    if (result.success) {
      setLastResult({ success: true, message: 'Subscription marked as expired' });
      setTimeout(() => window.location.reload(), 1000);
    } else {
      setLastResult({ success: false, message: result.error || 'Failed to expire subscription' });
    }
  };

  const handleClearTestData = async () => {
    if (!accountId || !userId) {
      setLastResult({ success: false, message: 'Missing account or user ID' });
      return;
    }

    const confirmed = window.confirm(
      'Clear ALL test data?\n\nThis will delete:\n• Subscriptions\n• Invoices\n• Notifications\n\nThis cannot be undone.'
    );
    if (!confirmed) return;

    setLoading(true);
    const result = await clearTestData(accountId, userId);
    setLoading(false);

    if (result.success) {
      setLastResult({ success: true, message: `Cleared: ${result.cleared.join(', ')}` });
      setTestSummary({ subscriptions: 0, invoices: 0, notifications: 0 });
      setTimeout(() => window.location.reload(), 1000);
    } else {
      setLastResult({ success: false, message: result.error || 'Failed to clear data' });
    }
  };

  return (
    <div className="border-2 border-dashed border-gray-300 p-8 max-w-2xl mt-12 bg-gray-50/50 space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Developer Simulation Tools</h3>
        {testSummary && (
          <div className="flex gap-4 text-[9px] font-bold text-gray-400">
            <span>{testSummary.subscriptions} subs</span>
            <span>{testSummary.invoices} invoices</span>
            <span>{testSummary.notifications} notifs</span>
          </div>
        )}
      </div>
      
      <p className="text-sm text-gray-600 leading-relaxed">
        Test the payment flow without real charges. These actions trigger real backend logic.
      </p>

      {/* Result Message */}
      {lastResult && (
        <div className={cn(
          "p-3 border-2 text-sm font-bold",
          lastResult.success 
            ? "border-green-500 bg-green-50 text-green-700"
            : "border-red-500 bg-red-50 text-red-700"
        )}>
          {lastResult.success ? '✓' : '✗'} {lastResult.message}
        </div>
      )}

      {/* Plan Selector */}
      <div className="space-y-2">
        <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Select Plan to Simulate</label>
        <div className="grid grid-cols-3 gap-2">
          {(['song', 'tune', 'anthem'] as PlanType[]).map((plan) => (
            <button
              key={plan}
              onClick={() => setSelectedPlan(plan)}
              className={cn(
                "p-3 border-2 text-left transition-all",
                selectedPlan === plan 
                  ? "border-black bg-black text-white"
                  : "border-gray-300 hover:border-black"
              )}
            >
              <span className="text-xs font-bold block">{PLAN_NAMES[plan]}</span>
              <span className="text-[10px] opacity-70">${PLAN_AMOUNTS[plan]}/mo</span>
            </button>
          ))}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="space-y-3">
        <Button
          className="w-full rounded-none bg-black text-white hover:bg-gray-800 font-bold uppercase text-[10px] tracking-widest h-12 disabled:opacity-50"
          disabled={loading || !userEmail}
          onClick={handleSimulatePayment}
        >
          {loading ? (
            <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing...</>
          ) : (
            <><Check className="w-4 h-4 mr-2" /> Simulate ${PLAN_AMOUNTS[selectedPlan]} Payment</>
          )}
        </Button>

        <div className="grid grid-cols-2 gap-3">
          <Button
            variant="outline"
            className="rounded-none border-2 border-amber-500 text-amber-700 hover:bg-amber-50 font-bold uppercase text-[9px] tracking-widest h-10 disabled:opacity-50"
            disabled={loading}
            onClick={handleSimulateExpiry}
          >
            <AlertTriangle className="w-3 h-3 mr-2" /> Simulate Expiry
          </Button>
          
          <Button
            variant="outline"
            className="rounded-none border-2 border-red-500 text-red-700 hover:bg-red-50 font-bold uppercase text-[9px] tracking-widest h-10 disabled:opacity-50"
            disabled={loading}
            onClick={handleClearTestData}
          >
            <Trash2 className="w-3 h-3 mr-2" /> Clear Test Data
          </Button>
        </div>
      </div>

      {/* Info */}
      <div className="text-[9px] text-gray-400 space-y-1 pt-4 border-t border-gray-200">
        <p><strong>Email:</strong> {userEmail || 'Not available'}</p>
        <p><strong>Account:</strong> {accountId?.slice(0, 8) || 'Not available'}...</p>
      </div>
    </div>
  );
}

function mapSubscription(row: Record<string, unknown>): SubType {
  return {
    id: row.id as string,
    accountId: row.account_id as string,
    plan: row.plan as PlanType,
    status: row.status as 'active' | 'past_due' | 'canceled',
    currentPeriodStart: row.current_period_start as string,
    currentPeriodEnd: row.current_period_end as string,
    priceMonthly: Number(row.price_monthly),
    provider: 'helcim',
    helcimSubscriptionId: (row.helcim_subscription_id as string) || null,
    paymentLinkUrl: (row.payment_link_url as string) || null,
    createdAt: row.created_at as string,
  };
}

