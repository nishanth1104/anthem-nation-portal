import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { WebhookConfig } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Zap, Trash2, Globe, CheckCircle2, ShieldAlert } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

export function WebhookConfigurator() {
    const [webhooks, setWebhooks] = useState<WebhookConfig[]>([]);
    const [loading, setLoading] = useState(true);
    const [adding, setAdding] = useState(false);
    const { toast } = useToast();

    const [newUrl, setNewUrl] = useState('');
    const [newEvent, setNewEvent] = useState('milestone.updated');

    const EVENT_TYPES = [
        { value: 'user.registered', label: 'User Registered' },
        { value: 'payment.success', label: 'Payment Received' },
        { value: 'milestone.updated', label: 'Milestone Update' },
        { value: 'deliverable.submitted', label: 'Deliverable Turn-in' },
        { value: 'project.editor_assigned', label: 'Editor Assigned' }
    ];

    useEffect(() => {
        loadWebhooks();
    }, []);

    const loadWebhooks = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('webhooks')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            if (data) {
                setWebhooks(data.map((w: any) => ({
                    id: w.id,
                    url: w.url,
                    eventType: w.event_type,
                    isActive: w.is_active,
                    createdAt: w.created_at
                })));
            }
        } catch (error: any) {
            toast({ title: 'Query Error', description: error.message, variant: 'destructive' });
        } finally {
            setLoading(false);
        }
    };

    const handleAdd = async () => {
        if (!newUrl) return;
        setAdding(true);
        try {
            const { error } = await (supabase
                .from('webhooks' as any) as any)
                .insert({
                    url: newUrl,
                    event_type: newEvent,
                    is_active: true
                });

            if (error) throw error;

            setNewUrl('');
            await loadWebhooks();
            toast({ title: 'Protocol Link Established', description: 'Relay automation is now synchronized.' });
        } catch (error: any) {
            toast({ title: 'Link Failure', description: error.message, variant: 'destructive' });
        } finally {
            setAdding(false);
        }
    };

    const handleDelete = async (id: string) => {
        try {
            const { error } = await supabase.from('webhooks').delete().eq('id', id);
            if (error) throw error;
            await loadWebhooks();
            toast({ title: 'Link Decommissioned' });
        } catch (error: any) {
            toast({ title: 'Protocol Failure', description: error.message, variant: 'destructive' });
        }
    };

    const handleToggle = async (id: string, current: boolean) => {
        try {
            const { error } = await (supabase.from('webhooks' as any) as any).update({ is_active: !current }).eq('id', id);
            if (error) throw error;
            await loadWebhooks();
        } catch (error: any) {
            toast({ title: 'Switch Failure', description: error.message, variant: 'destructive' });
        }
    };

    return (
        <div className="space-y-8 font-helvetica">
            {/* Configuration Form */}
            <Card className="border-[3px] border-black rounded-none shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] bg-white p-6">
                <div className="flex items-center gap-3 mb-6">
                    <Zap className="h-6 w-6 text-black" />
                    <h3 className="font-brand text-lg font-bold uppercase tracking-widest">Relay Automation Interface</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                    <div className="md:col-span-12">
                        <label className="block font-brand text-[10px] font-black uppercase tracking-[0.2em] mb-2 text-black/40">Execution Endpoint URL</label>
                        <Input
                            placeholder="https://relays.relay.app/..."
                            value={newUrl}
                            onChange={(e) => setNewUrl(e.target.value)}
                            className="border-[2px] border-black rounded-none h-12 font-bold focus:ring-0 focus:border-black placeholder:text-black/20"
                        />
                    </div>
                    <div className="md:col-span-8">
                        <label className="block font-brand text-[10px] font-black uppercase tracking-[0.2em] mb-2 text-black/40">Trigger Event Protocol</label>
                        <Select value={newEvent} onValueChange={setNewEvent}>
                            <SelectTrigger className="border-[2px] border-black rounded-none h-12 font-bold focus:ring-0">
                                <SelectValue placeholder="Select Event" />
                            </SelectTrigger>
                            <SelectContent className="rounded-none border-[2px] border-black bg-white">
                                {EVENT_TYPES.map(e => (
                                    <SelectItem key={e.value} value={e.value} className="font-bold hover:bg-black hover:text-white rounded-none cursor-pointer">
                                        {e.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="md:col-span-4 self-end">
                        <Button
                            onClick={handleAdd}
                            disabled={adding || !newUrl}
                            className="w-full bg-black text-white rounded-none h-12 font-brand font-bold uppercase tracking-widest hover:bg-[#f0f0f0] hover:text-black border-[2px] border-black transition-all"
                        >
                            {adding ? <Loader2 className="animate-spin h-4 w-4" /> : "Establish Connection"}
                        </Button>
                    </div>
                </div>
            </Card>

            {/* Connection List */}
            <div className="space-y-4">
                {loading ? (
                    <div className="flex justify-center p-12"><Loader2 className="animate-spin h-8 w-8 text-black" /></div>
                ) : webhooks.length === 0 ? (
                    <div className="text-center p-12 border-[2px] border-dashed border-black/20 bg-gray-50 font-brand font-bold uppercase tracking-[0.2em] text-black/30">
                        No active operational links found.
                    </div>
                ) : (
                    webhooks.map((w) => (
                        <div
                            key={w.id}
                            className={cn(
                                "flex items-center justify-between p-6 border-[3px] border-black transition-all",
                                w.isActive ? "bg-white shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]" : "bg-gray-100 opacity-60"
                            )}
                        >
                            <div className="flex items-center gap-6">
                                <div className={cn(
                                    "h-12 w-12 border-[2px] border-black flex items-center justify-center transition-colors",
                                    w.isActive ? "bg-black text-white" : "bg-gray-300 text-black/40"
                                )}>
                                    <Globe className="h-6 w-6" />
                                </div>
                                <div>
                                    <div className="flex items-center gap-3 mb-1">
                                        <Badge className="rounded-none bg-black text-white font-bold uppercase text-[9px] tracking-widest px-2">
                                            {w.eventType}
                                        </Badge>
                                        {w.isActive ? (
                                            <span className="flex items-center gap-1 text-[9px] font-black uppercase text-black">
                                                <CheckCircle2 className="h-3 w-3" /> Operational
                                            </span>
                                        ) : (
                                            <span className="flex items-center gap-1 text-[9px] font-black uppercase text-black/40 text-xs shadow-none">
                                                <ShieldAlert className="h-3 w-3" /> Offline
                                            </span>
                                        )}
                                    </div>
                                    <p className="font-mono text-[11px] text-black/60 truncate max-w-sm">{w.url}</p>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleToggle(w.id, w.isActive)}
                                    className="rounded-none border-[2px] border-black font-brand font-bold uppercase text-[9px] h-9 px-4 hover:bg-black hover:text-white transition-all shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
                                >
                                    {w.isActive ? "Kill Link" : "Activate"}
                                </Button>
                                <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => handleDelete(w.id)}
                                    className="bg-white text-black border-[2px] border-black hover:bg-black hover:text-white rounded-none h-9 w-9 p-0 flex items-center justify-center transition-all"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
