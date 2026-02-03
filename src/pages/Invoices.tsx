
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Invoice, InvoiceLineItem } from '@/lib/types';
import { useState, useMemo, useEffect } from 'react';
import {
    Download,
    ExternalLink,
    Info,
    TrendingUp,
    Clock,
    CheckCircle2,
    ArrowRight,
    HelpCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";

// Impact calculation rates
const IMPACT_RATES = {
    EDITOR: 75,
    PM: 85,
    ADMIN: 45
};

export default function Invoices() {
    const { profile } = useAuth();
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchInvoices() {
            if (!profile?.accountId) return;

            setLoading(true);
            try {
                // Fetch invoices with line items
                const { data: invoicesData, error } = await supabase
                    .from('invoices')
                    .select(`
                        *,
                        lineItems:invoice_line_items(*)
                    `)
                    .eq('account_id', profile.accountId)
                    .order('created_at', { ascending: false });

                if (error) throw error;

                const mappedInvoices = (invoicesData || []).map(inv => ({
                    id: inv.id,
                    accountId: inv.account_id,
                    invoiceNumber: inv.invoice_number,
                    periodStart: inv.period_start,
                    periodEnd: inv.period_end,
                    dueDate: inv.due_date,
                    status: inv.status,
                    subtotal: inv.subtotal,
                    taxes: inv.taxes,
                    total: inv.total,
                    paidAt: inv.paid_at,
                    paymentProvider: 'helcim',
                    helcimTransactionId: inv.helcim_transaction_id,
                    cardType: inv.card_type,
                    cardLast4: inv.card_last4,
                    paymentMethod: inv.payment_method || 'card',
                    createdAt: inv.created_at,
                    lineItems: (inv.lineItems || []).map((li: any) => ({
                        id: li.id,
                        invoiceId: li.invoice_id,
                        label: li.label,
                        qty: li.qty,
                        unitPrice: li.unit_price,
                        amount: li.amount,
                        notes: li.notes
                    }))
                })) as any[];

                setInvoices(mappedInvoices);
                if (mappedInvoices.length > 0) {
                    setSelectedInvoice(mappedInvoices[0]);
                }
            } catch (error) {
                console.error('Failed to fetch invoices:', error);
            } finally {
                setLoading(false);
            }
        }

        fetchInvoices();
    }, [profile?.accountId]);

    // Impact metrics: only when real data exists (e.g. from usage_ledger or impact table)
    const impact = useMemo(() => {
        if (!selectedInvoice) return null;
        return null;
    }, [selectedInvoice]);

    return (
        <DashboardLayout>
            <div className="space-y-12 pb-12 font-helvetica">
                <div className="border-b-4 border-black pb-8">
                    <h1 className="text-6xl font-black uppercase italic tracking-tighter leading-none">Invoices</h1>
                    <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-gray-400 mt-4">Billing History & Proof of Impact</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                    {/* Invoice List (Left) */}
                    <div className="lg:col-span-4 space-y-6">
                        <div className="flex items-center justify-between border-b border-black pb-2">
                            <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-black">Master List</h2>
                            <span className="text-[10px] font-bold text-gray-400">{invoices.length} RECORDS</span>
                        </div>
                        <ScrollArea className="h-[600px] pr-4">
                            <div className="space-y-4">
                                {invoices.map((inv) => (
                                    <div
                                        key={inv.id}
                                        onClick={() => setSelectedInvoice(inv)}
                                        className={cn(
                                            "p-6 border-2 border-black cursor-pointer transition-all select-none",
                                            selectedInvoice?.id === inv.id ? "bg-black text-white shadow-[8px_8px_0px_0px_rgba(0,0,0,0.1)]" : "bg-white hover:bg-gray-50"
                                        )}
                                    >
                                        <div className="flex justify-between items-start mb-4">
                                            <span className="text-[10px] font-black uppercase tracking-widest">{inv.invoiceNumber}</span>
                                            <Badge className={cn("rounded-none px-2 py-0 text-[8px] font-black uppercase", inv.status === 'paid' ? "bg-green-500 text-white" : "bg-black text-white")}>
                                                {inv.status}
                                            </Badge>
                                        </div>
                                        <div className="flex justify-between items-end">
                                            <div>
                                                <p className="text-2xl font-black italic tracking-tighter">${inv.total}</p>
                                                <p className="text-[9px] font-bold uppercase opacity-60 tracking-wider font-helvetica">{new Date(inv.periodStart).toLocaleDateString()} — {new Date(inv.periodEnd).toLocaleDateString()}</p>
                                            </div>
                                            <ArrowRight className={cn("h-4 w-4 transition-transform", selectedInvoice?.id === inv.id ? "translate-x-1" : "opacity-0")} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </ScrollArea>
                    </div>

                    {/* Invoice Detail (Center) */}
                    <div className="lg:col-span-5 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
                        {selectedInvoice ? (
                            <div className="space-y-8">
                                <div className="border-b-2 border-black pb-6 flex justify-between items-end">
                                    <div>
                                        <h3 className="text-4xl font-black uppercase italic tracking-tighter leading-none">{selectedInvoice.invoiceNumber}</h3>
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mt-2">Due Date: {new Date(selectedInvoice.dueDate).toLocaleDateString()}</p>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button variant="outline" size="sm" className="rounded-none border-2 border-black font-black uppercase text-[9px] tracking-widest h-10 px-4">
                                            <Download className="h-3 w-3 mr-2" /> PDF
                                        </Button>
                                        {selectedInvoice.status !== 'paid' && (
                                            <Button className="rounded-none bg-black text-white hover:bg-gray-800 font-black uppercase text-[9px] tracking-widest h-10 px-8 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.2)]">
                                                Pay Now
                                            </Button>
                                        )}
                                    </div>
                                </div>

                                {/* Payment Details */}
                                {(selectedInvoice.helcimTransactionId || selectedInvoice.status === 'paid') && (
                                    <div className="bg-gray-50 border border-black/10 p-4 font-helvetica space-y-3">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                {/* Card Icon */}
                                                <div className="w-10 h-7 bg-gradient-to-br from-gray-700 to-gray-900 rounded flex items-center justify-center">
                                                    <span className="text-white text-[8px] font-bold">
                                                        {(selectedInvoice as any).cardType?.toUpperCase()?.slice(0, 4) || 'CARD'}
                                                    </span>
                                                </div>
                                                <div>
                                                    <p className="text-[10px] font-black uppercase tracking-tighter">
                                                        {(selectedInvoice as any).cardType || 'Credit Card'} •••• {(selectedInvoice as any).cardLast4 || '****'}
                                                    </p>
                                                    <p className="text-[8px] text-gray-400 uppercase tracking-widest">
                                                        {(selectedInvoice as any).paidAt 
                                                            ? `Paid ${new Date((selectedInvoice as any).paidAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
                                                            : 'Payment Confirmed'
                                                        }
                                                    </p>
                                                </div>
                                            </div>
                                            <CheckCircle2 className="h-5 w-5 text-green-500" />
                                        </div>
                                        
                                        {/* Billing Period */}
                                        <div className="pt-3 border-t border-gray-200 grid grid-cols-2 gap-4">
                                            <div>
                                                <p className="text-[8px] font-bold uppercase tracking-widest text-gray-400">Period Start</p>
                                                <p className="text-[10px] font-bold">
                                                    {new Date(selectedInvoice.periodStart).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-[8px] font-bold uppercase tracking-widest text-gray-400">Period End</p>
                                                <p className="text-[10px] font-bold">
                                                    {new Date(selectedInvoice.periodEnd).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                                </p>
                                            </div>
                                        </div>
                                        
                                        {selectedInvoice.helcimTransactionId && (
                                            <div className="pt-2 border-t border-gray-200">
                                                <p className="text-[8px] text-gray-400 uppercase tracking-widest">
                                                    Transaction ID: {selectedInvoice.helcimTransactionId}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                )}

                                <div className="space-y-6">
                                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Line Items</h4>
                                    <div className="space-y-0 border-2 border-black">
                                        {/* Header */}
                                        <div className="grid grid-cols-12 gap-4 p-4 bg-black text-white text-[9px] font-black uppercase tracking-widest">
                                            <div className="col-span-6">Description</div>
                                            <div className="col-span-2 text-right">Qty</div>
                                            <div className="col-span-2 text-right">Rate</div>
                                            <div className="col-span-2 text-right">Amount</div>
                                        </div>
                                        {(selectedInvoice as any).lineItems?.length
                                            ? (selectedInvoice as any).lineItems.map((item: any) => (
                                                <div key={item.id} className="grid grid-cols-12 gap-4 p-4 border-b border-black/10 last:border-b-0 text-xs font-bold leading-tight uppercase font-helvetica italic">
                                                    <div className="col-span-6">
                                                        <p>{item.label}</p>
                                                        {item.notes && <p className="text-[9px] font-bold text-gray-400 mt-1 not-italic tracking-wider">{item.notes}</p>}
                                                    </div>
                                                    <div className="col-span-2 text-right">{item.qty}</div>
                                                    <div className="col-span-2 text-right">${item.unitPrice}</div>
                                                    <div className="col-span-2 text-right">${item.amount}</div>
                                                </div>
                                            ))
                                            : (
                                                <div className="p-8 text-center text-[10px] font-bold text-gray-400">NO LINE ITEMS.</div>
                                            )}
                                    </div>

                                    <div className="flex flex-col items-end gap-2 pt-4 border-t-4 border-black font-helvetica">
                                        <div className="flex justify-between w-48 text-[10px] font-bold uppercase tracking-widest text-gray-400">
                                            <span>Subtotal</span>
                                            <span>${selectedInvoice.subtotal}</span>
                                        </div>
                                        <div className="flex justify-between w-48 text-[10px] font-bold uppercase tracking-widest text-gray-400 pb-2 border-b border-black/10">
                                            <span>Tax</span>
                                            <span>${selectedInvoice.taxes}</span>
                                        </div>
                                        <div className="flex justify-between w-48 text-2xl font-black italic tracking-tighter leading-none pt-2">
                                            <span>Total</span>
                                            <span>${selectedInvoice.total}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="h-[400px] border-2 border-dashed border-black flex items-center justify-center text-[10px] font-black uppercase tracking-widest text-gray-300">
                                No Invoice Selected
                            </div>
                        )}
                    </div>

                    {/* Impact Value Box (Right Sidebar) */}
                    <div className="lg:col-span-3">
                        <div className="sticky top-8 space-y-6">
                            <div className="bg-black text-white p-8 space-y-8 shadow-[8px_8px_0px_0px_rgba(0,0,0,0.1)]">
                                <div className="flex justify-between items-center">
                                    <h3 className="text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-2 font-helvetica">
                                        <TrendingUp className="h-4 w-4" /> This Month's Impact
                                    </h3>
                                    <Popover>
                                        <PopoverTrigger>
                                            <HelpCircle className="h-3 w-3 text-gray-400 hover:text-white transition-colors cursor-pointer" />
                                        </PopoverTrigger>
                                        <PopoverContent className="rounded-none border-2 border-black bg-white p-4 font-helvetica shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                                            <div className="space-y-3">
                                                <h5 className="text-[10px] font-black uppercase border-b-2 border-black pb-1">ROI Assumptions</h5>
                                                <p className="text-[9px] font-bold text-gray-400 leading-tight uppercase tracking-wider">Estimated costs based on conservative market rates for NYC-level talent:</p>
                                                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[9px] font-black uppercase">
                                                    <span className="text-gray-400">Editor</span> <span>${IMPACT_RATES.EDITOR}/HR</span>
                                                    <span className="text-gray-400">Producer/PM</span> <span>${IMPACT_RATES.PM}/HR</span>
                                                    <span className="text-gray-400">Admin/Posting</span> <span>${IMPACT_RATES.ADMIN}/HR</span>
                                                </div>
                                            </div>
                                        </PopoverContent>
                                    </Popover>
                                </div>

                                {impact ? (
                                    <div className="space-y-10">
                                        <div className="space-y-1">
                                            <p className="text-[40px] font-black italic tracking-tighter leading-none">${impact.savings}</p>
                                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Estimated Savings</p>
                                        </div>

                                        <div className="grid grid-cols-2 gap-8 border-t border-white/10 pt-8">
                                            <div className="space-y-1">
                                                <p className="text-2xl font-black italic tracking-tighter">{impact.hoursSaved}H</p>
                                                <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400">Time Saved</p>
                                            </div>
                                            <div className="space-y-1">
                                                <p className="text-2xl font-black italic tracking-tighter">{(impact.hoursSaved / 8).toFixed(1)}</p>
                                                <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400">Workdays</p>
                                            </div>
                                            <div className="space-y-1">
                                                <p className="text-2xl font-black italic tracking-tighter">{Math.round(impact.postingConsistency * 100)}%</p>
                                                <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400">Posting</p>
                                            </div>
                                            <div className="space-y-1">
                                                <p className="text-2xl font-black italic tracking-tighter">{Math.round(impact.deliveryConsistency * 100)}%</p>
                                                <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400">Delivery</p>
                                            </div>
                                        </div>

                                        <div className="space-y-3 pt-4 border-t border-white/10">
                                            <Button variant="ghost" className="w-full justify-between rounded-none h-10 px-0 hover:bg-transparent hover:text-white border-b border-transparent hover:border-white transition-all group">
                                                <span className="text-[9px] font-black uppercase tracking-[0.2em]">View Posting Log</span>
                                                <ExternalLink className="h-3 w-3 opacity-40 group-hover:opacity-100" />
                                            </Button>
                                            <Button variant="ghost" className="w-full justify-between rounded-none h-10 px-0 hover:bg-transparent hover:text-white border-b border-transparent hover:border-white transition-all group">
                                                <span className="text-[9px] font-black uppercase tracking-[0.2em]">View Delivery Log</span>
                                                <ExternalLink className="h-3 w-3 opacity-40 group-hover:opacity-100" />
                                            </Button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="py-12 text-center text-[10px] font-black uppercase tracking-widest text-gray-600">
                                        No impact data
                                    </div>
                                )}
                            </div>

                            <div className="border-2 border-black p-6 bg-white flex items-center gap-4 group cursor-pointer hover:bg-black hover:text-white transition-colors">
                                <Info className="h-5 w-5" />
                                <p className="text-[10px] font-black uppercase tracking-widest leading-none">Export Annual Impact Report</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}

function StatusBadge({ status }: { status: string }) {
    const config: Record<string, string> = {
        paid: 'bg-green-500 text-white',
        due: 'bg-black text-white',
        overdue: 'bg-red-500 text-white',
    };
    return (
        <Badge className={cn("rounded-none px-3 py-1 text-[10px] font-black uppercase tracking-widest", config[status] || 'bg-black text-white')}>
            {status}
        </Badge>
    );
}
