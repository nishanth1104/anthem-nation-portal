
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { listProjects } from '@/lib/projectsStoreSupabase';
import { Project } from '@/lib/types';
import { useEffect, useState } from 'react';
import { Plus, Loader2, Filter } from 'lucide-react';
import { ProjectCard } from '@/components/projects/ProjectCard';
import { ProjectProgressModal } from '@/components/projects/ProjectProgressModal';
import { useAuth } from '@/contexts/AuthContext';

export default function AdminProjects() {
    const { profile } = useAuth();
    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedProject, setSelectedProject] = useState<Project | null>(null);
    const [progressModalOpen, setProgressModalOpen] = useState(false);

    const fetchProjects = async () => {
        setLoading(true);
        try {
            // As admin/editor, we fetch ALL projects
            const data = await listProjects();
            setProjects(data);
        } catch (error) {
            console.error("Failed to load projects", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProjects();
    }, []);

    const handleProjectClick = (project: Project) => {
        setSelectedProject(project);
        setProgressModalOpen(true);
    };

    return (
        <DashboardLayout>
            <div className="space-y-8 font-helvetica">
                {/* Header */}
                <div className="flex items-center justify-between border-b-[3px] border-black pb-6">
                    <div>
                        <h1 className="text-4xl font-brand font-black uppercase tracking-tighter text-black italic">
                            Production <span className="text-gray-400 not-italic ml-2 text-2xl font-normal">/ PIPELINE</span>
                        </h1>
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mt-2">
                            Active Operational Cycles // Integrity: Nominal
                        </p>
                    </div>
                    <div className="flex gap-4">
                        <Button variant="outline" className="border-2 border-black rounded-none uppercase font-black text-[10px] tracking-widest h-12 px-6">
                            <Filter className="w-4 h-4 mr-2" />
                            Filter
                        </Button>
                        <Button className="bg-black text-white hover:bg-black/90 rounded-none h-12 px-8 font-black uppercase text-[10px] tracking-widest shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                            <Plus className="w-4 h-4 mr-2" />
                            New Project
                        </Button>
                    </div>
                </div>

                <div className="bg-white border-[3px] border-black shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] min-h-[500px]">
                    <div className="px-8 py-4 bg-black text-white border-b-[3px] border-black flex items-center justify-between">
                        <h2 className="text-[10px] font-black uppercase tracking-[0.2em]">Active Operational Log</h2>
                        <span className="text-[10px] font-black uppercase tracking-widest bg-emerald-500 text-white px-2 py-0.5 animate-pulse">Live</span>
                    </div>

                    {loading ? (
                        <div className="flex justify-center items-center h-96">
                            <Loader2 className="w-10 h-10 animate-spin text-black" />
                        </div>
                    ) : projects.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-96 text-center p-8">
                            <h3 className="text-xl font-black text-black uppercase italic">No active cycles detected</h3>
                            <p className="text-xs text-gray-400 max-w-sm mt-2 mb-6 uppercase font-bold tracking-tight">
                                System awaiting ingestion input. Initialize project to start production.
                            </p>
                            <Button className="rounded-none border-2 border-black bg-white text-black hover:bg-black hover:text-white font-black uppercase text-[10px] px-8 h-12 transition-colors shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">Initialize</Button>
                        </div>
                    ) : (
                        <div className="divide-y-[2px] divide-gray-100">
                            {projects.map((project) => (
                                <ProjectCard
                                    key={project.id}
                                    project={project}
                                    onClick={() => handleProjectClick(project)}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <ProjectProgressModal
                project={selectedProject}
                open={progressModalOpen}
                onOpenChange={setProgressModalOpen}
                onRefresh={fetchProjects}
            />
        </DashboardLayout>
    );
}
