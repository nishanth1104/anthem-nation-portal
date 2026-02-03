import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { deleteProject, listProjects } from '@/lib/projectsStoreSupabase';
import { Project } from '@/lib/types';
import { FORMAT_LABELS } from '@/lib/pricingUtils';
import { useEffect, useState } from 'react';
import { Plus, Loader2, Zap, Trash2 } from 'lucide-react';
import { CreateProjectModal } from '@/components/dashboard/CreateProjectModal';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

type PlanType = 'song' | 'tune' | 'anthem';

export default function Projects() {
    const navigate = useNavigate();
    const { profile } = useAuth();
    const [projects, setProjects] = useState<Project[]>([]);
    const [createOpen, setCreateOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [currentPlan, setCurrentPlan] = useState<PlanType>('song');
    const { toast } = useToast();

    useEffect(() => {
        async function fetchProjects() {
            if (!profile?.accountId) {
                setLoading(false);
                return;
            }
            try {
                const [projectsData, subRes, accountRes] = await Promise.all([
                    listProjects(profile.accountId),
                    supabase.from('subscriptions').select('plan, status').eq('account_id', profile.accountId).order('created_at', { ascending: false }).limit(1).maybeSingle(),
                    supabase.from('accounts').select('plan').eq('id', profile.accountId).maybeSingle(),
                ]);
                setProjects(projectsData);
                const plan = (subRes.data?.plan ?? accountRes.data?.plan) as PlanType | undefined;
                if (plan && ['song', 'tune', 'anthem'].includes(plan)) setCurrentPlan(plan);
            } catch (error) {
                console.error("Failed to load projects", error);
            } finally {
                setLoading(false);
            }
        }

        fetchProjects();
    }, [profile?.accountId, createOpen]);

    const handleDelete = async (project: Project) => {
        if (deletingId) return;
        const confirmDelete = window.confirm(
            `Delete "${project.name}"?\n\nThis action cannot be undone.`
        );
        if (!confirmDelete) return;

        setDeletingId(project.id);
        try {
            const ok = await deleteProject(project.id);
            if (!ok) throw new Error("Delete failed");
            setProjects((prev) => prev.filter((p) => p.id !== project.id));
            toast({ title: "Project deleted", description: "Project removed from your portal." });
        } catch (error: any) {
            toast({
                title: "Delete failed",
                description: error?.message || "Unable to delete project.",
                variant: "destructive",
            });
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <DashboardLayout>
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-gray-900 border-b-4 border-black pb-2 inline-block">Projects</h1>
                    <p className="text-gray-500 mt-2 font-medium">Manage your active content orders</p>
                </div>
                <Button onClick={() => setCreateOpen(true)} className="bg-black text-white hover:bg-gray-800 rounded-none h-11 px-8 font-black uppercase text-xs tracking-widest">
                    <Plus className="w-4 h-4 mr-2" />
                    New Project
                </Button>
            </div>

            <div className="bg-white border-[2px] border-black overflow-hidden min-h-[400px]">
                {loading ? (
                    <div className="flex justify-center items-center h-64">
                        <Loader2 className="w-8 h-8 animate-spin text-gray-300" />
                    </div>
                ) : projects.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-64 text-center p-8">
                        <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                            <Plus className="w-6 h-6 text-gray-400" />
                        </div>
                        <h3 className="text-lg font-bold text-gray-900">No projects yet</h3>
                        <p className="text-sm text-gray-500 max-w-sm mt-1 mb-6">
                            Create your first project to start ingesting content and receiving clips.
                        </p>
                        <Button variant="outline" onClick={() => setCreateOpen(true)} className="rounded-none border-2 border-black font-black uppercase text-[10px]">Create Project</Button>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left border-collapse">
                            <thead>
                                <tr className="bg-black text-white border-b-2 border-black">
                                    <th className="px-6 py-4 font-black uppercase tracking-widest text-[10px]">Project Name</th>
                                    <th className="px-6 py-4 font-black uppercase tracking-widest text-[10px] w-20">Priority</th>
                                    <th className="px-6 py-4 font-black uppercase tracking-widest text-[10px]">Format</th>
                                    <th className="px-6 py-4 font-black uppercase tracking-widest text-[10px]">Topic</th>
                                    <th className="px-6 py-4 font-black uppercase tracking-widest text-[10px]">Status</th>
                                    <th className="px-6 py-4 font-black uppercase tracking-widest text-[10px]">Created</th>
                                    <th className="px-6 py-4 font-black uppercase tracking-widest text-[10px] text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y-2 divide-gray-100">
                                {projects.map((project) => (
                                    <tr
                                        key={project.id}
                                        className="cursor-pointer hover:bg-black hover:text-white transition-colors border-b border-black/10 last:border-0"
                                        onClick={() => navigate(`/projects/${project.id}`)}
                                    >
                                        <td className="px-6 py-5 font-bold text-gray-900">{project.name}</td>
                                        <td className="px-6 py-5">
                                            {project.priority === 'rush' ? (
                                                <span className="inline-flex items-center gap-1 px-2 py-1 bg-amber-100 border border-amber-500 text-amber-800 text-[10px] font-black uppercase tracking-widest">
                                                    <Zap className="h-3 w-3" /> Rush
                                                </span>
                                            ) : (
                                                <span className="text-[10px] font-medium text-gray-400 uppercase">Normal</span>
                                            )}
                                        </td>
                                        <td className="px-6 py-5 text-gray-500 font-medium">
                                            <span className="px-2 py-1 bg-black text-white text-[10px] font-black uppercase tracking-widest">
                                                {FORMAT_LABELS[project.primaryFormat]}
                                            </span>
                                        </td>
                                        <td className="px-6 py-5 text-gray-500 truncate max-w-[200px]">{project.topic}</td>
                                        <td className="px-6 py-5">
                                            <span className="inline-flex items-center px-3 py-1 bg-black text-white text-[10px] font-black uppercase tracking-widest">
                                                {project.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-5 text-gray-400 font-medium font-mono text-xs">
                                            {new Date(project.createdAt).toLocaleDateString()}
                                        </td>
                                        <td className="px-6 py-5 text-right">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="rounded-none border-2 border-red-500 text-red-600 hover:bg-red-50 font-black uppercase text-[9px]"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDelete(project);
                                                }}
                                                disabled={deletingId === project.id}
                                            >
                                                {deletingId === project.id ? (
                                                    <Loader2 className="w-3 h-3 animate-spin" />
                                                ) : (
                                                    <Trash2 className="w-3 h-3" />
                                                )}
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <CreateProjectModal open={createOpen} onOpenChange={setCreateOpen} currentPlan={currentPlan} />
        </DashboardLayout>
    );
}
