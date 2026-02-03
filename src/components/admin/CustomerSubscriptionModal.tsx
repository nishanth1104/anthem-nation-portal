
import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, Calendar, CreditCard, RefreshCw, AlertCircle, CheckCircle2, Mail, Zap, Power, Key } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { differenceInDays, format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface CustomerSubscriptionModalProps {
    customer: any;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function CustomerSubscriptionModal({ customer, open, onOpenChange }: CustomerSubscriptionModalProps) {
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState<string | null>(null);
    const [subData, setSubData] = useState<any>(null);
    const [historyCount, setHistoryCount] = useState(0);
    const { toast } = useToast();

    useEffect(() => {
        if (open && customer?.account_id) {
            fetchSubscriptionDetails();
        }
    }, [open, customer]);

    const fetchSubscriptionDetails = async () => {
        setLoading(true);
        try {
            // Fetch latest subscription
            const { data: sub, error: subError } = await supabase
                .from('subscriptions')
                .select('*')
                .eq('account_id', customer.account_id)
                .order('created_at', { ascending: false })
                .limit(1)
                .maybeSingle();

            if (subError) throw subError;
            setSubData(sub);

            // Fetch successful invoice count
            const { count, error: countError } = await supabase
                .from('invoices')
                .select('*', { count: 'exact', head: true })
                .eq('account_id', customer.account_id)
                .eq('status', 'paid');

            if (countError) throw countError;
            setHistoryCount(count || 0);

        } catch (error) {
            console.error('Error fetching subscription details:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleManualPlanUpdate = async (plan: 'song' | 'tune' | 'anthem') => {
        setActionLoading(plan);
        try {
            const prices = { song: 500, tune: 1300, anthem: 2500 };

            const { error } = await (supabase
                .from('subscriptions' as any) as any)
                .upsert({
                    account_id: customer.account_id,
                    plan,
                    status: 'active',
                    current_period_start: new Date().toISOString(),
                    current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
                    price_monthly: prices[plan],
                    provider: 'helcim'
                }, { onConflict: 'account_id' });

            if (error) throw error;

            // Also update account table
            await (supabase.from('accounts' as any) as any).update({ plan }).eq('id', customer.account_id);

            toast({ title: "Plan Override Successful", description: `Updated to ${plan.toUpperCase()}` });
            fetchSubscriptionDetails();
        } catch (error: any) {
            toast({ title: "Update Failed", description: error.message, variant: "destructive" });
        } finally {
            setActionLoading(null);
        }
    };

    const toggleStatus = async () => {
        if (!subData) return;
        const newStatus = subData.status === 'active' ? 'canceled' : 'active';
        setActionLoading('toggle');
        try {
            const { error } = await (supabase
                .from('subscriptions' as any) as any)
                .update({ status: newStatus })
                .eq('account_id', customer.account_id);

            if (error) throw error;
            toast({ title: "Status Synchronized", description: `Account is now ${newStatus.toUpperCase()}` });
            fetchSubscriptionDetails();
        } catch (error: any) {
            toast({ title: "Toggle Failed", description: error.message, variant: "destructive" });
        } finally {
            setActionLoading(null);
        }
    };

    const sendEmail = async (type: 'reminder' | 'early_payment' | 'magic_link') => {
        setActionLoading(type);
        try {
            if (type === 'magic_link') {
                const { error } = await supabase.auth.signInWithOtp({
                    email: customer.email,
                    options: {
                        emailRedirectTo: `${window.location.origin}/auth/callback`,
                    },
                });
                if (error) throw error;
                toast({
                    title: "Magic Link Dispatched",
                    description: `Authentication key sent to ${customer.email}`,
                });
            } else {
                toast({
                    title: "Email sequences require backend",
                    description: "Payment reminder and early renewal emails are not yet configured. Contact support.",
                    variant: "default",
                });
            }
        } catch (error: any) {
            toast({ title: "Dispatch Failed", description: error.message, variant: "destructive" });
        } finally {
            setActionLoading(null);
        }
    };

    const handlePaymentConfirmed = async () => {
        if (!subData) return;
        setActionLoading('confirm_payment');
        try {
            const nextPeriodStart = new Date().toISOString();
            const nextPeriodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

            // 1. Update Subscription
            const { error: subError } = await (supabase
                .from('subscriptions' as any) as any)
                .update({
                    status: 'active',
                    current_period_start: nextPeriodStart,
                    current_period_end: nextPeriodEnd,
                    updated_at: new Date().toISOString()
                })
                .eq('account_id', customer.account_id);

            if (subError) throw subError;

            // 2. Insert Paid Invoice
            const { error: invoiceError } = await (supabase
                .from('invoices' as any) as any)
                .insert({
                    account_id: customer.account_id,
                    invoice_number: `MAN-${Date.now().toString().slice(-6)}`,
                    period_start: nextPeriodStart,
                    period_end: nextPeriodEnd,
                    due_date: nextPeriodStart,
                    subtotal: subData.price_monthly,
                    total: subData.price_monthly,
                    status: 'paid',
                    paid_at: nextPeriodStart
                });

            if (invoiceError) throw invoiceError;

            toast({ title: "Payment Confirmed", description: "Subscription renewed and invoice recorded." });
            fetchSubscriptionDetails();
        } catch (error: any) {
            toast({ title: "Confirmation Failed", description: error.message, variant: "destructive" });
        } finally {
            setActionLoading(null);
        }
    };

    const calculateDaysLeft = () => {
        if (!subData?.current_period_end) return 0;
        const end = parseISO(subData.current_period_end);
        const days = differenceInDays(end, new Date());
        return Math.max(0, days);
    };

    const calculateDaysActive = () => {
        if (!subData?.created_at) return 0;
        const start = parseISO(subData.created_at);
        return differenceInDays(new Date(), start);
    };

    const daysLeft = calculateDaysLeft();
    const daysActive = calculateDaysActive();
    const isActive = subData?.status === 'active' && daysLeft > 0;
    const isPastDue = subData?.status === 'past_due' || (subData && daysLeft === 0 && subData.status !== 'canceled');

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-xl bg-white border-[3px] border-black rounded-none shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] p-0 overflow-hidden font-helvetica">
                <DialogHeader className="p-6 bg-black text-white border-b-[3px] border-black">
                    <div className="flex justify-between items-center">
                        <div className="space-y-1">
                            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Subscription Protocol</span>
                            <DialogTitle className="text-3xl font-brand font-black uppercase italic tracking-tighter">
                                {customer?.company_name || customer?.display_name || 'Customer'}
                            </DialogTitle>
                        </div>
                        <Badge className={cn(
                            "rounded-none border-[2px] font-black uppercase text-[10px] px-3 py-1 tracking-widest",
                            subData?.plan === 'anthem' ? "bg-emerald-500 border-emerald-600 text-white" :
                                subData?.plan === 'tune' ? "bg-white text-black border-black" :
                                    subData?.plan === 'song' ? "bg-gray-800 border-white text-white" : "bg-gray-200 text-black border-gray-400"
                        )}>
                            {subData?.plan?.toUpperCase() || 'NO PLAN'}
                        </Badge>
                    </div>
                </DialogHeader>

                <div className="p-8 grid md:grid-cols-2 gap-8 max-h-[80vh] overflow-y-auto">
                    {loading ? (
                        <div className="col-span-2 flex flex-col items-center justify-center py-24 gap-4">
                            <Loader2 className="animate-spin h-8 w-8 text-black" />
                            <span className="text-[10px] font-black uppercase tracking-widest">Accessing Sub-Layer...</span>
                        </div>
                    ) : (
                        <>
                            {/* Left Side: Stats & Status */}
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 gap-4">
                                    <div className="border-[2px] border-black p-4 bg-gray-50 flex flex-col justify-between min-h-[100px]">
                                        <span className="text-[9px] font-black uppercase tracking-widest text-gray-400">System Visibility</span>
                                        <div className="flex items-center justify-between mt-2">
                                            <div className="flex items-center gap-2">
                                                {isActive ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <AlertCircle className="h-4 w-4 text-red-500" />}
                                                <span className="text-xl font-brand font-black uppercase italic">
                                                    {isActive ? 'Active' : isPastDue ? 'Past Due' : 'Inactive'}
                                                </span>
                                            </div>
                                            <Switch
                                                checked={subData?.status === 'active'}
                                                onCheckedChange={toggleStatus}
                                                disabled={!!actionLoading}
                                            />
                                        </div>
                                    </div>
                                    <div className="border-[2px] border-black p-4 bg-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex flex-col justify-between min-h-[100px]">
                                        <span className="text-[9px] font-black uppercase tracking-widest text-gray-400">Operational Remainder</span>
                                        <div className="flex items-baseline gap-1 mt-2">
                                            <span className="text-4xl font-brand font-black italic">{daysLeft}</span>
                                            <span className="text-[10px] font-bold uppercase text-gray-400">Cycles Left</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-4 pt-4">
                                    <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                                        <div className="flex items-center gap-2">
                                            <Calendar className="h-3 w-3 text-gray-400" />
                                            <span className="text-[10px] font-bold uppercase text-gray-500">Days Active</span>
                                        </div>
                                        <span className="text-xs font-black">{daysActive} Days</span>
                                    </div>
                                    <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                                        <div className="flex items-center gap-2">
                                            <RefreshCw className="h-3 w-3 text-gray-400" />
                                            <span className="text-[10px] font-bold uppercase text-gray-500">Cycle History</span>
                                        </div>
                                        <span className="text-xs font-black">{historyCount} Months</span>
                                    </div>
                                    <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                                        <div className="flex items-center gap-2">
                                            <CreditCard className="h-3 w-3 text-gray-400" />
                                            <span className="text-[10px] font-bold uppercase text-gray-500">Renewal</span>
                                        </div>
                                        <span className="text-xs font-black">
                                            {subData?.current_period_end ? format(parseISO(subData.current_period_end), 'MMM dd, yyyy') : 'N/A'}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Right Side: Admin Actions */}
                            <div className="space-y-6">
                                <div>
                                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-4 border-b border-gray-100 pb-1">Manual Plan Override</h4>
                                    <div className="grid grid-cols-1 gap-2">
                                        <Button
                                            variant="outline"
                                            className="rounded-none border-[2px] border-black hover:bg-black hover:text-white font-black text-[9px] uppercase tracking-widest h-10 transition-all"
                                            onClick={() => handleManualPlanUpdate('song')}
                                            disabled={!!actionLoading}
                                        >
                                            {actionLoading === 'song' ? <Loader2 className="animate-spin h-3 w-3" /> : 'Force Song Plan'}
                                        </Button>
                                        <Button
                                            variant="outline"
                                            className="rounded-none border-[2px] border-black hover:bg-black hover:text-white font-black text-[9px] uppercase tracking-widest h-10 transition-all"
                                            onClick={() => handleManualPlanUpdate('tune')}
                                            disabled={!!actionLoading}
                                        >
                                            {actionLoading === 'tune' ? <Loader2 className="animate-spin h-3 w-3" /> : 'Force Tune Plan'}
                                        </Button>
                                        <Button
                                            variant="outline"
                                            className="rounded-none border-[2px] border-black hover:bg-black hover:text-white font-black text-[9px] uppercase tracking-widest h-10 transition-all"
                                            onClick={() => handleManualPlanUpdate('anthem')}
                                            disabled={!!actionLoading}
                                        >
                                            {actionLoading === 'anthem' ? <Loader2 className="animate-spin h-3 w-3" /> : 'Force Anthem Plan'}
                                        </Button>
                                    </div>
                                </div>


                                {/* New Section: Customer Data */}
                                <div>
                                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-4 border-b border-gray-100 pb-1">Comms Data</h4>
                                    <div className="space-y-3">
                                        <div>
                                            <Label className="text-[9px] font-black uppercase tracking-widest text-gray-400">Email Address</Label>
                                            <div className="text-sm font-bold truncate">{customer?.email || 'N/A'}</div>
                                        </div>
                                        <div>
                                            <Label className="text-[9px] font-black uppercase tracking-widest text-gray-400">Phone Number</Label>
                                            <div className="text-sm font-bold truncate">{(customer as any)?.phone || 'N/A'}</div>
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-4 border-b border-gray-100 pb-1">Comms Protocol</h4>
                                    <div className="grid grid-cols-1 gap-2">
                                        <Button
                                            variant="outline"
                                            className="rounded-none border-[2px] border-black hover:bg-black hover:text-white font-black text-[9px] uppercase tracking-widest h-10 transition-all"
                                            disabled={!!actionLoading}
                                            onClick={() => sendEmail('magic_link')}
                                        >
                                            <Key className="h-3 w-3 mr-2" />
                                            {actionLoading === 'magic_link' ? 'Dispatching...' : 'Send Magic Link'}
                                        </Button>
                                        <Button
                                            variant="outline"
                                            className="rounded-none border-[2px] border-[#6366f1] text-[#6366f1] hover:bg-[#6366f1] hover:text-white font-black text-[9px] uppercase tracking-widest h-10"
                                            disabled={!!actionLoading}
                                            onClick={() => sendEmail('reminder')}
                                        >
                                            <Mail className="h-3 w-3 mr-2" />
                                            {actionLoading === 'reminder' ? 'Sending...' : 'Dispatch Reminder'}
                                        </Button>
                                        <Button
                                            variant="outline"
                                            className="rounded-none border-[2px] border-emerald-500 text-emerald-500 hover:bg-emerald-500 hover:text-white font-black text-[9px] uppercase tracking-widest h-10"
                                            disabled={!!actionLoading}
                                            onClick={() => sendEmail('early_payment')}
                                        >
                                            <Zap className="h-3 w-3 mr-2" />
                                            {actionLoading === 'early_payment' ? 'Sending...' : 'Request Early Renewal'}
                                        </Button>
                                    </div>
                                </div>

                                <div>
                                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-4 border-b border-gray-100 pb-1">Finance Protocol</h4>
                                    <Button
                                        variant="outline"
                                        className="w-full rounded-none border-[2px] border-emerald-600 text-emerald-600 hover:bg-emerald-600 hover:text-white font-black text-[9px] uppercase tracking-widest h-10 shadow-[4px_4px_0px_0px_rgba(16,185,129,0.2)]"
                                        disabled={!!actionLoading}
                                        onClick={handlePaymentConfirmed}
                                    >
                                        <CheckCircle2 className="h-3 w-3 mr-2" />
                                        {actionLoading === 'confirm_payment' ? 'Processing...' : 'Payment Confirmed // Manual'}
                                    </Button>
                                </div>
                            </div>

                            {/* Alert Footer */}
                            <div className="col-span-2 pt-4 border-t-[2px] border-black flex items-center justify-between">
                                <p className="text-[10px] font-bold text-gray-400 uppercase italic">
                                    Manual Control Overrides Local Webhook Logic
                                </p>
                                <Button
                                    className="rounded-none bg-black text-white hover:bg-gray-800 font-black uppercase text-[10px] tracking-widest h-10 px-8"
                                    onClick={() => onOpenChange(false)}
                                >
                                    Close Module
                                </Button>
                            </div>
                        </>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
