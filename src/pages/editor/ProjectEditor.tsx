import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Project, MediaSource } from '@/lib/types';
import { EditorPortalLayout } from '@/components/layout/EditorPortalLayout';
import { TimelineBuilder } from '@/components/editor/TimelineBuilder';
import { Button } from '@/components/ui/button';
import { Loader2, ArrowLeft, Video, Plus, Clock, ExternalLink } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { ProjectMetadataSidebar } from '@/components/editor/ProjectMetadataSidebar';
import { mapProjectRow, mapMediaSourceRow } from '@/integrations/supabase/mappers';

export default function ProjectEditor() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [project, setProject] = useState<Project | null>(null);
    const [loading, setLoading] = useState(true);
    const [sources, setSources] = useState<MediaSource[]>([]);
    const [deliverableDuration, setDeliverableDuration] = useState<number>(1);
    const { toast } = useToast();

    useEffect(() => {
        if (id) loadProject(id);
    }, [id]);

    const loadProject = async (projectId: string) => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('projects')
                .select('*')
                .eq('id', projectId)
                .single();

            if (error) throw error;

            if (data) {
                const mappedProject = mapProjectRow(data);
                setProject(mappedProject);

                // Fetch sources for this project
                const { data: sourceData } = await supabase
                    .from('media_sources')
                    .select('*')
                    .eq('project_id', projectId);

                if (sourceData) {
                    setSources(sourceData.map(mapMediaSourceRow));
                }
            }
        } catch (error: any) {
            toast({ title: 'Error', description: 'Failed to load project details.', variant: 'destructive' });
            navigate('/projects');
        } finally {
            setLoading(false);
        }
    };

    const handleTurnIn = async () => {
        if (!project) return;

        try {
            // 1. Create the Deliverable record
            const deliverableId = crypto.randomUUID();
            const { error: delivError } = await supabase
                .from('media_deliverables' as any)
                .insert({
                    id: deliverableId,
                    account_id: project.accountId,
                    project_id: project.id,
                    title: `${project.name} Final Deliverable`,
                    type: 'clip',
                    storage_path: 'deliverables/placeholder.mp4',
                    status: 'published',
                    published_at: new Date().toISOString()
                } as any);

            if (delivError) throw delivError;

            // 2. Record in Usage Ledger (Data Transformation)
            const isRush = project.rushShortEnabled || project.rushLongEnabled;
            const unitPrice = isRush ? 50 : 0;
            const total = deliverableDuration * unitPrice;

            const { error: ledgerError } = await (supabase
                .from('usage_ledger') as any)
                .insert({
                    account_id: project.accountId,
                    project_id: project.id,
                    event_type: 'clip_delivery',
                    qty: deliverableDuration,
                    unit_price: unitPrice,
                    total: total,
                    meta: {
                        deliverable_id: deliverableId,
                        rush: isRush,
                        unit_name: project.name,
                        duration_minutes: deliverableDuration
                    },
                    period_key: new Date().toISOString().substring(0, 7) // YYYY-MM
                });

            if (ledgerError) console.error("Ledgering failed (Non-critical):", ledgerError);

            // 3. Notify client(s) that a deliverable was submitted
            await supabase.functions.invoke('notify', {
                body: {
                    account_id: project.accountId,
                    event_type: 'deliverable_submitted',
                    title: 'Deliverable submitted',
                    body: `A deliverable was submitted for "${project.name}".`,
                    data: {
                        projectId: project.id,
                        projectName: project.name,
                        deliverableType: 'video',
                        duration: deliverableDuration,
                        ledgerRecorded: !ledgerError
                    },
                    recipient_scope: 'clients',
                    channels: ['in_app', 'email'],
                }
            });

            toast({
                title: 'Unit Dispatch Successful',
                description: 'Deliverable archived and notification hub signaled.',
            });
        } catch (error: any) {
            toast({ title: 'Submission Failed', description: error.message, variant: 'destructive' });
        }
    };

    if (loading) return (
        <EditorPortalLayout>
            <div className="flex h-96 items-center justify-center">
                <div className="flex flex-col items-center gap-6">
                    <Loader2 className="h-16 w-16 animate-spin text-black" />
                    <span className="font-brand font-black uppercase tracking-[0.3em] text-sm">Synchronizing Data...</span>
                </div>
            </div>
        </EditorPortalLayout>
    );

    if (!project) return null;

    return (
        <EditorPortalLayout>
            <div className="max-w-6xl space-y-12 pb-24 font-helvetica text-black">
                <header className="mb-12">
                    <Button
                        variant="ghost"
                        onClick={() => navigate(-1)}
                        className="mb-8 font-bold uppercase tracking-widest text-[10px] flex items-center gap-2 hover:bg-black hover:text-white rounded-none p-2 h-auto transition-colors"
                    >
                        <ArrowLeft className="h-4 w-4" /> Back to Projects
                    </Button>

                    <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-8 pt-4 border-t border-black/10">
                        <div>
                            <h1 className="text-5xl md:text-6xl font-black uppercase tracking-tight leading-[0.9] max-w-3xl">
                                {project.name}
                            </h1>
                            <p className="text-[10px] font-black uppercase tracking-widest text-black/40 mt-3">Status: {project.status}</p>
                        </div>
                        <div className="flex gap-4 shrink-0">
                            <div className="border-[2px] border-black p-4 bg-white flex flex-col items-center justify-center min-w-[120px]">
                                <span className="text-[9px] font-black uppercase text-black/30 tracking-widest mb-1">Format</span>
                                <span className="text-lg font-black uppercase">{project.primaryFormat}</span>
                            </div>
                        </div>
                    </div>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-16">
                    {/* Main Production Timeline */}
                    <div className="lg:col-span-2 space-y-8 order-2 lg:order-1">
                        <div className="flex items-center gap-4">
                            <div className="h-10 w-10 bg-black flex items-center justify-center border-[2px] border-black text-white">
                                <Clock className="h-5 w-5" />
                            </div>
                            <div>
                                <h2 className="text-2xl font-black uppercase tracking-tight text-black leading-none">Status Ledger</h2>
                                <p className="text-[10px] font-bold uppercase tracking-widest text-black/40 mt-1">Real-time production synchronization</p>
                            </div>
                        </div>
                        <TimelineBuilder projectId={project.id} />
                    </div>

                    {/* Project Metadata & Actions */}
                    <div className="space-y-10 order-1 lg:order-2">
                        <section className="space-y-6">
                            <div className="flex items-center gap-4 border-b border-black pb-2">
                                <Video className="h-5 w-5 text-black" />
                                <h3 className="text-xl font-black uppercase tracking-tight">Final Dispatch</h3>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-widest text-black/40 pl-1">Duration (Minutes)</label>
                                <div className="flex items-center gap-3">
                                    <div className="flex-1 h-12 border-[2px] border-black flex items-center px-4 font-bold bg-white">
                                        <Clock className="h-4 w-4 mr-3 text-black/20" />
                                        <input
                                            type="number"
                                            value={deliverableDuration}
                                            onChange={(e) => setDeliverableDuration(Number(e.target.value))}
                                            className="bg-transparent border-none focus:ring-0 w-full text-base font-black"
                                            min="1"
                                        />
                                    </div>
                                    <span className="text-[10px] font-black uppercase">MIN</span>
                                </div>
                            </div>

                            <Button
                                onClick={handleTurnIn}
                                className="w-full h-24 border-[2px] border-black bg-black text-white rounded-none hover:bg-gray-800 transition-all flex flex-col items-center justify-center gap-1 uppercase tracking-widest font-black"
                            >
                                <Plus className="h-6 w-6" />
                                <span className="text-xs">Turn in Deliverable</span>
                            </Button>
                        </section>

                        <ProjectMetadataSidebar project={project} sources={sources} />
                    </div>
                </div>
            </div>
        </EditorPortalLayout>
    );
}
