import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { ProjectMilestone } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Plus, CheckCircle2, Circle, Clock, Trash2, Send } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface TimelineBuilderProps {
    projectId: string;
}

export function TimelineBuilder({ projectId }: TimelineBuilderProps) {
    const [milestones, setMilestones] = useState<ProjectMilestone[]>([]);
    const [loading, setLoading] = useState(true);
    const [adding, setAdding] = useState(false);
    const [dispatching, setDispatching] = useState<string | null>(null);
    const { toast } = useToast();
    const [projectAccountId, setProjectAccountId] = useState<string | null>(null);

    const [newTitle, setNewTitle] = useState('');
    const [newDesc, setNewDesc] = useState('');
    const [newDate, setNewDate] = useState('');

    useEffect(() => {
        loadMilestones();
        loadProjectContext();
    }, [projectId]);

    const loadProjectContext = async () => {
        try {
            const { data, error } = await supabase
                .from('projects')
                .select('account_id')
                .eq('id', projectId)
                .single();
            if (error) throw error;
            setProjectAccountId((data as any)?.account_id ?? null);
        } catch (error: any) {
            console.error("Failed to load project context", error);
            setProjectAccountId(null);
        }
    };

    const loadMilestones = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('project_milestones' as any)
                .select('*')
                .eq('project_id', projectId)
                .order('target_date', { ascending: true });

            if (error) throw error;

            if (data) {
                setMilestones(data.map((m: any) => ({
                    id: m.id,
                    projectId: m.project_id,
                    title: m.title,
                    description: m.description,
                    targetDate: m.target_date,
                    completedAt: m.completed_at,
                    status: m.status,
                    createdAt: m.created_at
                })));
            }
        } catch (error: any) {
            toast({ title: 'Error loading milestones', description: error.message, variant: 'destructive' });
        } finally {
            setLoading(false);
        }
    };

    const handleAdd = async () => {
        if (!newTitle) return;
        setAdding(true);
        try {
            const { error } = await supabase
                .from('project_milestones' as any)
                .insert({
                    project_id: projectId,
                    title: newTitle,
                    description: newDesc,
                    target_date: newDate || null,
                    status: 'pending'
                });

            if (error) throw error;

            setNewTitle('');
            setNewDesc('');
            setNewDate('');
            await loadMilestones();

            toast({ title: 'Milestone added', description: 'Production timeline updated.' });
        } catch (error: any) {
            toast({ title: 'Error', description: error.message, variant: 'destructive' });
        } finally {
            setAdding(false);
        }
    };

    const handleToggleStatus = async (id: string, currentStatus: string) => {
        const nextStatus = currentStatus === 'completed' ? 'pending' : 'completed';
        try {
            const { error } = await supabase
                .from('project_milestones' as any)
                .update({
                    status: nextStatus,
                    completed_at: nextStatus === 'completed' ? new Date().toISOString() : null
                })
                .eq('id', id);

            if (error) throw error;
            await loadMilestones();
        } catch (error: any) {
            toast({ title: 'Error', description: error.message, variant: 'destructive' });
        }
    };

    const handleDelete = async (id: string) => {
        try {
            const { error } = await supabase
                .from('project_milestones' as any)
                .delete()
                .eq('id', id);

            if (error) throw error;
            await loadMilestones();
            toast({ title: 'Milestone deleted' });
        } catch (error: any) {
            toast({ title: 'Error', description: error.message, variant: 'destructive' });
        }
    };

    const handleDispatch = async (milestone: ProjectMilestone) => {
        setDispatching(milestone.id);
        try {
            if (!projectAccountId) {
                throw new Error("Missing project account_id (refresh and try again)");
            }
            const { error } = await supabase.functions.invoke('notify', {
                body: {
                    account_id: projectAccountId,
                    event_type: 'milestone_updated',
                    title: 'Milestone updated',
                    body: `${milestone.title} is now ${milestone.status}.`,
                    data: {
                        projectId,
                        milestoneId: milestone.id,
                        status: milestone.status,
                        completedAt: milestone.completedAt
                    },
                    recipient_scope: 'clients',
                    channels: ['in_app', 'email'],
                }
            });

            if (error) throw error;

            toast({
                title: 'Automation Dispatched',
                description: `Relay notified of ${milestone.title} update.`,
            });
        } catch (error: any) {
            toast({
                title: 'Dispatch Failed',
                description: error.message || 'Check functions logs',
                variant: 'destructive',
            });
        } finally {
            setDispatching(null);
        }
    };

    return (
        <div className="space-y-8 font-helvetica">
            {/* Add Milestone Form */}
            <Card className="border-[3px] border-black rounded-none shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] bg-white p-6">
                <h3 className="font-brand text-lg font-bold uppercase tracking-widest mb-4">Add Production Milestone</h3>
                <div className="grid gap-4">
                    <Input
                        placeholder="Milestone Title (e.g., Raw Footage Ingested)"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        className="border-[2px] border-black rounded-none focus:ring-0 focus:border-black font-bold h-12"
                    />
                    <Textarea
                        placeholder="Description / Requirements"
                        value={newDesc}
                        onChange={(e) => setNewDesc(e.target.value)}
                        className="border-[2px] border-black rounded-none focus:ring-0 focus:border-black h-24"
                    />
                    <div className="flex gap-4">
                        <Input
                            type="date"
                            value={newDate}
                            onChange={(e) => setNewDate(e.target.value)}
                            className="border-[2px] border-black rounded-none focus:ring-0 focus:border-black font-bold h-12"
                        />
                        <Button
                            onClick={handleAdd}
                            disabled={adding || !newTitle}
                            className="bg-black text-white rounded-none h-12 px-8 font-brand font-bold uppercase tracking-widest hover:bg-[#f0f0f0] hover:text-black border-[2px] border-black transition-all"
                        >
                            {adding ? <Loader2 className="animate-spin" /> : <Plus className="mr-2 h-4 w-4" />} Add
                        </Button>
                    </div>
                </div>
            </Card>

            {/* Timeline List */}
            <div className="space-y-4">
                {loading ? (
                    <div className="flex justify-center p-12"><Loader2 className="animate-spin h-8 w-8 text-black" /></div>
                ) : milestones.length === 0 ? (
                    <div className="text-center text-black/40 font-bold uppercase tracking-widest bg-gray-50 border-[2px] border-dashed border-black/20 p-8">
                        No milestones set for this project.
                    </div>
                ) : (
                    milestones.map((m) => (
                        <div
                            key={m.id}
                            className={cn(
                                "group relative flex gap-6 p-6 border-[3px] border-black transition-all",
                                m.status === 'completed' ? "bg-gray-50 opacity-80" : "bg-white shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]"
                            )}
                        >
                            {/* Status Indicator */}
                            <button
                                className="cursor-pointer transition-transform hover:scale-110 active:scale-95"
                                onClick={() => handleToggleStatus(m.id, m.status)}
                            >
                                {m.status === 'completed' ? (
                                    <CheckCircle2 className="h-8 w-8 text-black" />
                                ) : (
                                    <Circle className="h-8 w-8 text-black/20 group-hover:text-black transition-colors" />
                                )}
                            </button>

                            {/* Content */}
                            <div className="flex-1">
                                <div className="flex justify-between items-start mb-2">
                                    <h4 className={cn(
                                        "font-brand text-xl font-bold uppercase tracking-tight",
                                        m.status === 'completed' && "line-through text-black/40"
                                    )}>
                                        {m.title}
                                    </h4>
                                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            onClick={() => handleDispatch(m)}
                                            disabled={dispatching === m.id}
                                            className="border-[2px] border-black rounded-none font-bold uppercase text-[9px] hover:bg-black hover:text-white"
                                        >
                                            {dispatching === m.id ? <Loader2 className="animate-spin h-3 w-3" /> : <Send className="h-3 w-3 mr-1" />} Relay
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="destructive"
                                            onClick={() => handleDelete(m.id)}
                                            className="bg-white border-[2px] border-black text-black hover:bg-black hover:text-white rounded-none text-[9px] font-bold uppercase p-2"
                                        >
                                            <Trash2 className="h-3 w-3" />
                                        </Button>
                                    </div>
                                </div>
                                {m.description && <p className="text-sm text-black/60 mb-4 max-w-2xl leading-relaxed">{m.description}</p>}

                                <div className="flex items-center gap-6">
                                    {m.targetDate && (
                                        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-black/40">
                                            <Clock className="h-3 w-3" />
                                            Target: {new Date(m.targetDate).toLocaleDateString()}
                                        </div>
                                    )}
                                    {m.completedAt && (
                                        <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-black">
                                            <CheckCircle2 className="h-3 w-3" />
                                            Operation Confirmed: {new Date(m.completedAt).toLocaleDateString()}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
