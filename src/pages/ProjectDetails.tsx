
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { RequestBox } from '@/components/modules/RequestBox';
import { StatusTimeline } from '@/components/modules/StatusTimeline';
import { ArrowLeft, ExternalLink, ShieldCheck, Zap, Info, MoreVertical, Loader2, Trash2 } from 'lucide-react';
import { useParams, useNavigate } from 'react-router-dom';
import { deleteProject, getProject } from '@/lib/projectsStoreSupabase';
import { FORMAT_LABELS, PLATFORM_CONFIG } from '@/lib/pricingUtils';
import { useEffect, useState } from 'react';
import { Project } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

export default function ProjectDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [project, setProject] = useState<Project | undefined>();
    const [loading, setLoading] = useState(true);
    const [deleting, setDeleting] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        async function fetchProject() {
            if (!id) return;
            try {
                const p = await getProject(id);
                setProject(p);
            } catch (error) {
                console.error("Failed to load project", error);
            } finally {
                setLoading(false);
            }
        }

        fetchProject();
    }, [id]);

    const handleDelete = async () => {
        if (!project || deleting) return;
        const confirmDelete = window.confirm(
            `Delete "${project.name}"?\n\nThis action cannot be undone.`
        );
        if (!confirmDelete) return;

        setDeleting(true);
        try {
            const ok = await deleteProject(project.id);
            if (!ok) throw new Error("Delete failed");
            toast({ title: "Project deleted", description: "Project removed from your portal." });
            navigate('/projects');
        } catch (error: any) {
            toast({
                title: "Delete failed",
                description: error?.message || "Unable to delete project.",
                variant: "destructive",
            });
        } finally {
            setDeleting(false);
        }
    };

    if (loading) {
        return (
            <DashboardLayout>
                <div className="flex justify-center items-center min-h-[50vh]">
                    <Loader2 className="w-8 h-8 animate-spin text-gray-300" />
                </div>
            </DashboardLayout>
        );
    }

    if (!project) {
        return (
            <DashboardLayout>
                <div className="flex flex-col items-center justify-center min-h-[50vh] font-helvetica">
                    <h2 className="text-xl font-black uppercase italic tracking-tighter mb-4">Project Not Found</h2>
                    <Button variant="outline" className="rounded-none border-2 border-black font-black uppercase text-[10px]" onClick={() => navigate('/dashboard')}>Back to Dashboard</Button>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="space-y-12 pb-12 font-helvetica">
                {/* Rush priority notification */}
                {project.priority === 'rush' && (
                    <div
                        role="alert"
                        className="flex items-center gap-3 px-6 py-4 bg-amber-100 border-2 border-amber-500 text-amber-900"
                    >
                        <Zap className="h-5 w-5 shrink-0 text-amber-600" />
                        <div>
                            <p className="text-sm font-black uppercase tracking-wide">Rush priority is on</p>
                            <p className="text-xs font-medium text-amber-800 mt-0.5">
                                Your team has marked this project for priority delivery. We&apos;re prioritizing it in the queue.
                            </p>
                        </div>
                    </div>
                )}

                {/* Header */}
                <div className="border-b-4 border-black pb-8">
                    <div className="flex items-center gap-4 mb-6">
                        <Button variant="ghost" size="sm" className="rounded-none hover:bg-black hover:text-white font-black uppercase text-[10px] tracking-widest gap-2" onClick={() => navigate('/dashboard')}>
                            <ArrowLeft className="w-4 h-4" /> Dashboard
                        </Button>
                    </div>
                    <div className="flex justify-between items-end">
                        <div className="space-y-4">
                            <h1 className="text-6xl font-black uppercase italic tracking-tighter leading-none">
                                {project.name}
                            </h1>
                            <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 flex-wrap">
                                {project.priority === 'rush' && (
                                    <span className="inline-flex items-center gap-1 bg-amber-500 text-white px-2 py-0.5">
                                        <Zap className="h-3 w-3" /> Rush
                                    </span>
                                )}
                                <span className="bg-black text-white px-2 py-0.5">{FORMAT_LABELS[project.primaryFormat]}</span>
                                <span>/</span>
                                <span>{project.contentType}</span>
                                <span>/</span>
                                <span className={cn(project.status === 'active' ? "text-green-500" : "text-gray-500")}>{project.status}</span>
                            </div>
                        </div>
                        <div className="flex gap-4">
                            <Button className="rounded-none bg-black text-white font-black uppercase text-[10px] tracking-widest px-8 h-12 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.2)]">
                                Production Request
                            </Button>
                            <Button
                                variant="outline"
                                className="rounded-none border-2 border-red-500 text-red-600 font-black uppercase text-[10px] tracking-widest h-12 px-6 hover:bg-red-50"
                                onClick={handleDelete}
                                disabled={deleting}
                            >
                                {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                            </Button>
                            <Button variant="outline" className="rounded-none border-2 border-black font-black uppercase text-[10px] tracking-widest h-12 px-6">
                                <MoreVertical className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                    {/* Main Content */}
                    <div className="lg:col-span-8 space-y-12">
                        {/* Summary Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-2 border-black p-8 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] bg-white">
                            <div className="space-y-6">
                                <div className="space-y-1">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Creative Context</p>
                                    <h4 className="text-2xl font-black italic tracking-tighter">{project.topic}</h4>
                                    <p className="text-[10px] font-bold uppercase text-gray-400">Target Segment: {project.audience || 'General'}</p>
                                </div>
                                <div className="space-y-1 border-t border-black/10 pt-4">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Primary Objective</p>
                                    <p className="text-lg font-black uppercase">{project.primaryGoal.replace('_', ' ')}</p>
                                </div>
                            </div>
                            <div className="space-y-6 border-l border-black/10 pl-8">
                                <div className="space-y-1">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Volume Commitment</p>
                                    <p className="text-2xl font-black italic tracking-tighter">{project.estMinutesPerWeek} MIN / WK</p>
                                    <p className="text-[10px] font-bold uppercase text-gray-400">{project.frequency} Delivery</p>
                                </div>
                                <div className="space-y-1 border-t border-black/10 pt-4">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Ingestion Path</p>
                                    <div className="flex items-center gap-2">
                                        <p className="text-lg font-black uppercase">{project.ingestionMethod}</p>
                                        {project.driveLink && (
                                            <a href={project.driveLink} target="_blank" rel="noreferrer" className="text-gray-400 hover:text-black">
                                                <ExternalLink className="h-4 w-4" />
                                            </a>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-6">
                            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] border-b border-black pb-2">Recent Timeline</h3>
                            <StatusTimeline />
                        </div>

                        <div className="space-y-6">
                            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] border-b border-black pb-2">Past Deliveries</h3>
                            <div className="border-2 border-dashed border-black p-12 text-center">
                                <p className="text-[10px] font-black uppercase tracking-widest text-gray-300">No Historical Assets Found</p>
                            </div>
                        </div>
                    </div>

                    {/* Sidebar */}
                    <div className="lg:col-span-4 space-y-8">
                        <div className="bg-black text-white p-8 space-y-6">
                            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-2">
                                <ShieldCheck className="h-4 w-4" /> Managed Distribution
                            </h3>
                            <div className="space-y-4">
                                <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest">
                                    <span className="text-gray-400">Status</span>
                                    <span className={cn(project.distributionStatus === 'active' ? "text-green-500" : "text-amber-500")}>
                                        {project.distributionStatus.replace('_', ' ')}
                                    </span>
                                </div>
                                <div className="space-y-2 pt-4 border-t border-white/20">
                                    <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400">Target Channels</p>
                                    <div className="flex flex-wrap gap-2">
                                        {project.distPlatforms.map(p => (
                                            <span key={p} className="bg-white/10 px-2 py-1 text-[9px] font-black uppercase tracking-tighter">
                                                {p}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                                {project.distMode === 'managed' && !project.oauthConnected && (
                                    <Button className="w-full bg-white text-black hover:bg-gray-200 rounded-none font-black uppercase text-[9px] tracking-widest h-10 mt-4">
                                        Connect Socials
                                    </Button>
                                )}
                            </div>
                        </div>

                        <div className="border-2 border-black p-8 bg-white space-y-6">
                            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-2">
                                <Zap className="h-4 w-4" /> Production Add-ons
                            </h3>
                            <div className="space-y-3">
                                <div className="flex justify-between items-center bg-gray-50 p-3">
                                    <span className="text-[10px] font-black uppercase">24H Clip Rush</span>
                                    <span className={cn("text-[9px] font-black uppercase px-2 py-0.5", project.rushShortEnabled ? "bg-black text-white" : "bg-gray-200 text-gray-400")}>
                                        {project.rushShortEnabled ? 'ON' : 'OFF'}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center bg-gray-50 p-3">
                                    <span className="text-[10px] font-black uppercase">Long-form Rush</span>
                                    <span className={cn("text-[9px] font-black uppercase px-2 py-0.5", project.rushLongEnabled ? "bg-black text-white" : "bg-gray-200 text-gray-400")}>
                                        {project.rushLongEnabled ? 'ON' : 'OFF'}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center bg-gray-50 p-3">
                                    <span className="text-[10px] font-black uppercase">SEO Calendar</span>
                                    <span className={cn("text-[9px] font-black uppercase px-2 py-0.5", project.calendarEnabled ? "bg-black text-white" : "bg-gray-200 text-gray-400")}>
                                        {project.calendarEnabled ? 'ON' : 'OFF'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="p-4 flex items-center gap-3 text-gray-400 hover:text-black transition-colors cursor-pointer border-t border-black/5 pt-8">
                            <Info className="h-4 w-4" />
                            <span className="text-[9px] font-bold uppercase tracking-widest">Technical Project Spec</span>
                        </div>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
