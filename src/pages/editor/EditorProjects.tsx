import { useState, useEffect } from 'react';
import { EditorPortalLayout } from "@/components/layout/EditorPortalLayout";
import { EditorProjectCard } from "@/components/editor/EditorProjectCard";
import { EditorProjectDetailPanel } from "@/components/editor/EditorProjectDetailPanel";
import { Search, Loader2, FolderOpen, RefreshCw, Download, Upload, Clock, Target, Palette } from 'lucide-react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import {
    listAllActiveProjects,
    listEditorProjects,
    getProjectWithDetails,
    markNoteAsRead,
    advanceProjectStep,
} from "@/lib/editorProjectsSupabase";
import {
    listProtocolDefinitions,
    upsertProtocolResponse,
} from "@/lib/protocolSupabase";
import { isInboundStep, isOutboundStep, getPipelineLabel, TOTAL_PIPELINE_STEPS } from "@/lib/pipelineConstants";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import type {
    Project,
    ProtocolDefinition,
    ProtocolRequirementResponse,
    LongFormVideo,
    ShortFormVideo,
    ClientNote,
    MediaDeliverable,
    TurnaroundSLA,
    PrimaryOutcome,
    CreativeControlLevel,
} from "@/lib/types";

type FilterStatus = 'all' | 'on_track' | 'at_risk' | 'blocked';
type FilterPriority = 'all' | 'normal' | 'rush';
type FilterSLA = 'all' | TurnaroundSLA;
type FilterOutcome = 'all' | PrimaryOutcome;
type FilterCreative = 'all' | CreativeControlLevel;
type SortBy = 'due_date' | 'created' | 'name';
type ContentMode = 'inbound' | 'outbound';

// Use shared constants for inbound/outbound classification
// Inbound: Steps 1-4 (Client Submission, Editor Ingestion, Editing, QC Submission)
// Outbound: Steps 5-7 (Quality Control, Delivery, Distribution)
const isInboundProject = (project: Project) => isInboundStep(project.pipelineStep ?? 1);
const isOutboundProject = (project: Project) => isOutboundStep(project.pipelineStep ?? 1);

export function EditorProjects() {
    const { profile } = useAuth();
    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
    const [priorityFilter, setPriorityFilter] = useState<FilterPriority>('all');
    const [slaFilter, setSlaFilter] = useState<FilterSLA>('all');
    const [outcomeFilter, setOutcomeFilter] = useState<FilterOutcome>('all');
    const [creativeFilter, setCreativeFilter] = useState<FilterCreative>('all');
    const [sortBy, setSortBy] = useState<SortBy>('due_date');
    const [contentMode, setContentMode] = useState<ContentMode>('inbound');
    const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

    // Selected project state
    const [selectedProject, setSelectedProject] = useState<Project | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [protocols, setProtocols] = useState<ProtocolDefinition[]>([]);
    const [protocolResponses, setProtocolResponses] = useState<Map<number, ProtocolRequirementResponse>>(new Map());
    const [longFormVideo, setLongFormVideo] = useState<LongFormVideo | null>(null);
    const [shortFormVideos, setShortFormVideos] = useState<ShortFormVideo[]>([]);
    const [clientNotes, setClientNotes] = useState<ClientNote[]>([]);
    const [deliverables, setDeliverables] = useState<MediaDeliverable[]>([]);

    // Load projects on mount
    useEffect(() => {
        loadProjects();
        loadProtocols();
    }, [profile]);

    const loadProjects = async () => {
        setLoading(true);
        try {
            // If editor, load their assigned projects; if admin, load all
            const isAdmin = profile?.role === 'admin';
            const data = isAdmin
                ? await listAllActiveProjects()
                : profile?.id
                    ? await listEditorProjects(profile.id)
                    : [];
            setProjects(data);
        } catch (error) {
            console.error('Error loading projects:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadProtocols = async () => {
        try {
            const data = await listProtocolDefinitions();
            setProtocols(data);
        } catch (error) {
            console.error('Error loading protocols:', error);
        }
    };

    const loadProjectDetails = async (project: Project) => {
        setSelectedProject(project);
        setDetailLoading(true);
        try {
            const details = await getProjectWithDetails(project.id);
            setLongFormVideo(details.longFormVideo);
            setShortFormVideos(details.shortFormVideos);
            setClientNotes(details.clientNotes);
            setDeliverables(details.deliverables);
            setProtocolResponses(details.protocolResponses);
            
            // Update the selected project with fresh data
            if (details.project) {
                setSelectedProject(details.project);
            }
        } catch (error) {
            console.error('Error loading project details:', error);
        } finally {
            setDetailLoading(false);
        }
    };

    const handleCloseDetail = () => {
        setSelectedProject(null);
        setLongFormVideo(null);
        setShortFormVideos([]);
        setClientNotes([]);
        setDeliverables([]);
        setProtocolResponses(new Map());
    };

    const handleSaveProtocolResponse = async (stepId: number, payload: Record<string, unknown>) => {
        if (!selectedProject) return;
        
        const response = await upsertProtocolResponse(selectedProject.id, stepId, payload);
        if (response) {
            setProtocolResponses(prev => {
                const newMap = new Map(prev);
                newMap.set(stepId, response);
                return newMap;
            });
        }
    };

    const handleAdvanceStep = async () => {
        if (!selectedProject) return;

        const currentStep = selectedProject.pipelineStep ?? 1;
        const newStep = currentStep + 1;

        const success = await advanceProjectStep(selectedProject.id);
        if (success) {
            // Notify clients: pipeline stage update (in_app + email)
            const stepLabel = getPipelineLabel(newStep);
            const nextStepLabel = newStep < TOTAL_PIPELINE_STEPS ? getPipelineLabel(newStep + 1) : null;
            try {
                await supabase.functions.invoke("notify", {
                    body: {
                        account_id: selectedProject.accountId,
                        event_type: "project_stage",
                        title: `Pipeline update: ${stepLabel}`,
                        body: `Project "${selectedProject.name}" is now at ${stepLabel}.${nextStepLabel ? ` Next: ${nextStepLabel}.` : ""} Updated at ${format(new Date(), "PPp")}.`,
                        data: {
                            projectId: selectedProject.id,
                            projectName: selectedProject.name,
                            pipelineStep: newStep,
                            stepLabel,
                            nextStepLabel: nextStepLabel ?? undefined,
                        },
                        recipient_scope: "clients",
                        channels: ["in_app", "email"],
                    },
                });
            } catch (notifyErr) {
                console.warn("Pipeline stage notify failed (non-blocking):", notifyErr);
            }

            // Reload project details to get updated step
            await loadProjectDetails(selectedProject);
            // Also refresh the projects list
            await loadProjects();
        }
    };

    const handleMarkNoteAsRead = async (noteId: string) => {
        const success = await markNoteAsRead(noteId);
        if (success) {
            setClientNotes(prev => 
                prev.map(note => 
                    note.id === noteId ? { ...note, isRead: true } : note
                )
            );
        }
    };

    // Count projects by content mode (before other filters)
    const inboundCount = projects.filter(isInboundProject).length;
    const outboundCount = projects.filter(isOutboundProject).length;

    // Filter and sort projects
    const filteredProjects = projects
        .filter(project => {
            // Content mode filter (Inbound vs Outbound)
            if (contentMode === 'inbound' && !isInboundProject(project)) {
                return false;
            }
            if (contentMode === 'outbound' && !isOutboundProject(project)) {
                return false;
            }

            // Search filter
            if (searchQuery) {
                const query = searchQuery.toLowerCase();
                const matchesName = project.name.toLowerCase().includes(query);
                const matchesClient = project.clientName?.toLowerCase().includes(query);
                if (!matchesName && !matchesClient) return false;
            }
            
            // Status filter
            if (statusFilter !== 'all' && project.healthStatus !== statusFilter) {
                return false;
            }
            
            // Priority filter
            if (priorityFilter !== 'all' && project.priority !== priorityFilter) {
                return false;
            }

            // SLA filter
            if (slaFilter !== 'all' && project.turnaroundSla !== slaFilter) {
                return false;
            }

            // Outcome filter
            if (outcomeFilter !== 'all' && project.primaryOutcome !== outcomeFilter) {
                return false;
            }

            // Creative filter
            if (creativeFilter !== 'all' && project.creativeControl !== creativeFilter) {
                return false;
            }
            
            return true;
        })
        .sort((a, b) => {
            switch (sortBy) {
                case 'due_date':
                    if (!a.slaDueDate && !b.slaDueDate) return 0;
                    if (!a.slaDueDate) return 1;
                    if (!b.slaDueDate) return -1;
                    return new Date(a.slaDueDate).getTime() - new Date(b.slaDueDate).getTime();
                case 'created':
                    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                case 'name':
                    return a.name.localeCompare(b.name);
                default:
                    return 0;
            }
        });

    return (
        <EditorPortalLayout>
            <div className="flex flex-col h-full">
                {/* Header */}
                <div className="flex items-start justify-between gap-4 mb-6">
                    <div>
                        <h1 className="text-3xl font-semibold text-zinc-900 tracking-tight">
                            Projects
                        </h1>
                        <p className="text-sm text-zinc-500 mt-1">
                            {filteredProjects.length} {contentMode} project{filteredProjects.length !== 1 ? 's' : ''}
                        </p>
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={loadProjects}
                        disabled={loading}
                        className="gap-2"
                    >
                        <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
                        Refresh
                    </Button>
                </div>

                {/* Inbound / Outbound Toggle */}
                <div className="flex items-center gap-2 mb-6">
                    <div className="flex items-center p-1 bg-zinc-100 rounded-xl">
                        <button
                            onClick={() => setContentMode('inbound')}
                            className={cn(
                                "flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all",
                                contentMode === 'inbound'
                                    ? "bg-white shadow-sm text-zinc-900"
                                    : "text-zinc-500 hover:text-zinc-700"
                            )}
                        >
                            <Download className="w-4 h-4" />
                            Inbound
                            <span className={cn(
                                "px-1.5 py-0.5 text-[10px] font-semibold rounded-full",
                                contentMode === 'inbound' 
                                    ? "bg-zinc-900 text-white" 
                                    : "bg-zinc-200 text-zinc-600"
                            )}>
                                {inboundCount}
                            </span>
                        </button>
                        <button
                            onClick={() => setContentMode('outbound')}
                            className={cn(
                                "flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all",
                                contentMode === 'outbound'
                                    ? "bg-white shadow-sm text-zinc-900"
                                    : "text-zinc-500 hover:text-zinc-700"
                            )}
                        >
                            <Upload className="w-4 h-4" />
                            Outbound
                            <span className={cn(
                                "px-1.5 py-0.5 text-[10px] font-semibold rounded-full",
                                contentMode === 'outbound' 
                                    ? "bg-zinc-900 text-white" 
                                    : "bg-zinc-200 text-zinc-600"
                            )}>
                                {outboundCount}
                            </span>
                        </button>
                    </div>
                    
                    <p className="text-xs text-zinc-400 ml-2">
                        {contentMode === 'inbound' 
                            ? 'Steps 1-4: Content being prepared' 
                            : 'Steps 5-7: Content in review & delivery'}
                    </p>
                </div>

                {/* Filters */}
                <div className="space-y-3 mb-6">
                    <div className="flex flex-wrap items-center gap-3">
                        {/* Search */}
                        <div className="relative flex-1 min-w-[200px] max-w-sm">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                            <Input
                                placeholder="Search projects..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-9 h-9"
                            />
                        </div>

                        {/* Status Filter */}
                        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as FilterStatus)}>
                            <SelectTrigger className="w-[140px] h-9">
                                <SelectValue placeholder="Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Status</SelectItem>
                                <SelectItem value="on_track">On Track</SelectItem>
                                <SelectItem value="at_risk">At Risk</SelectItem>
                                <SelectItem value="blocked">Blocked</SelectItem>
                            </SelectContent>
                        </Select>

                        {/* Priority Filter */}
                        <Select value={priorityFilter} onValueChange={(v) => setPriorityFilter(v as FilterPriority)}>
                            <SelectTrigger className="w-[140px] h-9">
                                <SelectValue placeholder="Priority" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Priority</SelectItem>
                                <SelectItem value="normal">Normal</SelectItem>
                                <SelectItem value="rush">Rush</SelectItem>
                            </SelectContent>
                        </Select>

                        {/* Sort */}
                        <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortBy)}>
                            <SelectTrigger className="w-[140px] h-9">
                                <SelectValue placeholder="Sort by" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="due_date">Due Date</SelectItem>
                                <SelectItem value="created">Newest</SelectItem>
                                <SelectItem value="name">Name</SelectItem>
                            </SelectContent>
                        </Select>

                        {/* Toggle Advanced Filters */}
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                            className={cn(
                                "gap-1 text-xs",
                                showAdvancedFilters && "bg-zinc-100"
                            )}
                        >
                            {showAdvancedFilters ? 'Hide' : 'More'} Filters
                            {(slaFilter !== 'all' || outcomeFilter !== 'all' || creativeFilter !== 'all') && (
                                <span className="w-2 h-2 rounded-full bg-blue-500" />
                            )}
                        </Button>
                    </div>

                    {/* Advanced Filters Row */}
                    {showAdvancedFilters && (
                        <div className="flex flex-wrap items-center gap-3 pl-0 pt-2 border-t border-zinc-100">
                            {/* SLA Filter */}
                            <Select value={slaFilter} onValueChange={(v) => setSlaFilter(v as FilterSLA)}>
                                <SelectTrigger className="w-[150px] h-9">
                                    <Clock className="w-3 h-3 mr-1 text-zinc-400" />
                                    <SelectValue placeholder="Turnaround" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Turnaround</SelectItem>
                                    <SelectItem value="same_day">Same-Day</SelectItem>
                                    <SelectItem value="24_48h">24-48 Hours</SelectItem>
                                    <SelectItem value="3_5_days">3-5 Days</SelectItem>
                                    <SelectItem value="custom">Custom</SelectItem>
                                </SelectContent>
                            </Select>

                            {/* Outcome Filter */}
                            <Select value={outcomeFilter} onValueChange={(v) => setOutcomeFilter(v as FilterOutcome)}>
                                <SelectTrigger className="w-[150px] h-9">
                                    <Target className="w-3 h-3 mr-1 text-zinc-400" />
                                    <SelectValue placeholder="Outcome" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Outcomes</SelectItem>
                                    <SelectItem value="growth">Growth</SelectItem>
                                    <SelectItem value="conversion">Conversion</SelectItem>
                                    <SelectItem value="retention">Retention</SelectItem>
                                    <SelectItem value="authority">Authority</SelectItem>
                                    <SelectItem value="announcement">Announcement</SelectItem>
                                    <SelectItem value="monetization">Monetization</SelectItem>
                                </SelectContent>
                            </Select>

                            {/* Creative Control Filter */}
                            <Select value={creativeFilter} onValueChange={(v) => setCreativeFilter(v as FilterCreative)}>
                                <SelectTrigger className="w-[160px] h-9">
                                    <Palette className="w-3 h-3 mr-1 text-zinc-400" />
                                    <SelectValue placeholder="Creative" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Creative</SelectItem>
                                    <SelectItem value="brand_strict">Brand Strict</SelectItem>
                                    <SelectItem value="balanced">Balanced</SelectItem>
                                    <SelectItem value="creative_freedom">Creative Freedom</SelectItem>
                                    <SelectItem value="experimental">Experimental</SelectItem>
                                </SelectContent>
                            </Select>

                            {/* Clear Advanced Filters */}
                            {(slaFilter !== 'all' || outcomeFilter !== 'all' || creativeFilter !== 'all') && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                        setSlaFilter('all');
                                        setOutcomeFilter('all');
                                        setCreativeFilter('all');
                                    }}
                                    className="text-xs text-zinc-500 hover:text-zinc-700"
                                >
                                    Clear filters
                                </Button>
                            )}
                        </div>
                    )}
                </div>

                {/* Content */}
                {loading ? (
                    <div className="flex-1 flex items-center justify-center">
                        <div className="text-center">
                            <Loader2 className="w-8 h-8 text-zinc-400 animate-spin mx-auto mb-3" />
                            <p className="text-sm text-zinc-500">Loading projects...</p>
                        </div>
                    </div>
                ) : filteredProjects.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center">
                        <div className="text-center">
                            <FolderOpen className="w-12 h-12 text-zinc-200 mx-auto mb-4" />
                            <h3 className="text-lg font-medium text-zinc-700 mb-1">
                                {searchQuery || statusFilter !== 'all' || priorityFilter !== 'all'
                                    ? 'No matching projects'
                                    : 'No projects assigned'
                                }
                            </h3>
                            <p className="text-sm text-zinc-500">
                                {searchQuery || statusFilter !== 'all' || priorityFilter !== 'all'
                                    ? 'Try adjusting your filters'
                                    : 'Projects will appear here when assigned to you'
                                }
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {filteredProjects.map((project) => (
                            <EditorProjectCard
                                key={project.id}
                                project={project}
                                onClick={loadProjectDetails}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* Detail Panel */}
            {selectedProject && (
                <EditorProjectDetailPanel
                    project={selectedProject}
                    onClose={handleCloseDetail}
                    protocols={protocols}
                    protocolResponses={protocolResponses}
                    deliverables={deliverables}
                    clientNotes={clientNotes}
                    longFormVideo={longFormVideo ?? undefined}
                    shortFormVideos={shortFormVideos}
                    onSaveProtocolResponse={handleSaveProtocolResponse}
                    onAdvanceStep={handleAdvanceStep}
                    onMarkNoteAsRead={handleMarkNoteAsRead}
                    loading={detailLoading}
                />
            )}
        </EditorPortalLayout>
    );
}
