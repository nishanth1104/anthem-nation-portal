import { useState, useEffect, useMemo } from 'react';
import { X, Video, Clock, LayoutGrid, Loader2, AlertCircle, ExternalLink, FileText, Palette, RefreshCw, MessageCircle, Phone, TrendingUp, Target, Users, Megaphone, Zap, DollarSign, Monitor, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { VideoSection } from './VideoSection';
import { TimelineProtocolSection } from './TimelineProtocolSection';
import { ClientNotesPanel } from './ClientNotesPanel';
import { TOTAL_PIPELINE_STEPS, getPipelineLabel } from '@/lib/pipelineConstants';
import type {
    Project,
    ProtocolDefinition,
    ProtocolRequirementResponse,
    ProjectMilestone,
    MediaDeliverable,
    ClientNote,
    LongFormVideo,
    ShortFormVideo,
    ClientSubmissionPayload,
    IngestionPortalPayload,
    TurnaroundSLA,
    PrimaryOutcome,
    CreativeControlLevel,
    CommunicationPreference,
    DeliveryFormat,
} from '@/lib/types';

type ViewMode = 'split' | 'video' | 'timeline' | 'brief';

// Config maps for display
const SLA_DISPLAY: Record<TurnaroundSLA, string> = {
    same_day: 'Same-Day',
    '24_48h': '24-48 Hours',
    '3_5_days': '3-5 Business Days',
    custom: 'Custom Date'
};

const OUTCOME_CONFIG: Record<PrimaryOutcome, { label: string; icon: typeof TrendingUp; color: string }> = {
    growth: { label: 'Growth', icon: TrendingUp, color: 'text-green-600 bg-green-50' },
    conversion: { label: 'Conversion', icon: Target, color: 'text-blue-600 bg-blue-50' },
    retention: { label: 'Retention', icon: Users, color: 'text-purple-600 bg-purple-50' },
    authority: { label: 'Authority', icon: Megaphone, color: 'text-orange-600 bg-orange-50' },
    announcement: { label: 'Announcement', icon: Zap, color: 'text-yellow-600 bg-yellow-50' },
    monetization: { label: 'Monetization', icon: DollarSign, color: 'text-emerald-600 bg-emerald-50' }
};

const CREATIVE_DISPLAY: Record<CreativeControlLevel, { label: string; description: string }> = {
    brand_strict: { label: 'Brand Strict', description: 'Follow brand guidelines exactly' },
    balanced: { label: 'Balanced', description: 'Brand-aligned with creative input' },
    creative_freedom: { label: 'Creative Freedom', description: 'Trust editor instincts' },
    experimental: { label: 'Experimental', description: 'Push boundaries, viral-first' }
};

const COMM_DISPLAY: Record<CommunicationPreference, string> = {
    no_comm_unless_blocked: 'Only if blocked',
    platform_comments: 'Platform comments',
    slack_discord: 'Slack/Discord',
    email_summary: 'Email summary'
};

const FORMAT_DISPLAY: Record<DeliveryFormat, string> = {
    vertical_9_16: 'Vertical (9:16)',
    square_1_1: 'Square (1:1)',
    landscape_16_9: 'Landscape (16:9)',
    multi_format: 'Multi-Format Pack',
    platform_native: 'Platform-Native'
};

interface EditorProjectDetailPanelProps {
    project: Project;
    onClose: () => void;
    // Data props
    protocols?: ProtocolDefinition[];
    protocolResponses?: Map<number, ProtocolRequirementResponse>;
    milestones?: ProjectMilestone[];
    deliverables?: MediaDeliverable[];
    clientNotes?: ClientNote[];
    longFormVideo?: LongFormVideo;
    shortFormVideos?: ShortFormVideo[];
    // Action handlers
    onSaveProtocolResponse?: (stepId: number, payload: Record<string, unknown>) => Promise<void>;
    onAdvanceStep?: () => Promise<void>;
    onMarkNoteAsRead?: (noteId: string) => void;
    onAddVideo?: () => void;
    // Loading states
    loading?: boolean;
}

export function EditorProjectDetailPanel({
    project,
    onClose,
    protocols = [],
    protocolResponses = new Map(),
    milestones = [],
    deliverables = [],
    clientNotes = [],
    longFormVideo,
    shortFormVideos = [],
    onSaveProtocolResponse,
    onAdvanceStep,
    onMarkNoteAsRead,
    onAddVideo,
    loading = false,
}: EditorProjectDetailPanelProps) {
    const [viewMode, setViewMode] = useState<ViewMode>('split');
    const [notesCollapsed, setNotesCollapsed] = useState(false);

    const unreadNotesCount = clientNotes.filter(n => !n.isRead).length;

    const formatDate = (dateString?: string) => {
        if (!dateString) return 'No due date';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        });
    };

    const getDaysUntilDue = (dueDate?: string) => {
        if (!dueDate) return null;
        const due = new Date(dueDate);
        const now = new Date();
        const diffTime = due.getTime() - now.getTime();
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    };

    const daysUntilDue = getDaysUntilDue(project.slaDueDate);

    const getHealthColor = (status: string) => {
        switch (status) {
            case 'on_track': return 'text-emerald-600 bg-emerald-50';
            case 'at_risk': return 'text-amber-600 bg-amber-50';
            case 'blocked': return 'text-red-600 bg-red-50';
            default: return 'text-zinc-600 bg-zinc-50';
        }
    };

    // Extract client submission and ingestion payloads from protocol responses
    const clientSubmission = useMemo(() => {
        const response = protocolResponses.get(1);
        return response?.payload as ClientSubmissionPayload | undefined;
    }, [protocolResponses]);

    const editorIngestion = useMemo(() => {
        const response = protocolResponses.get(2);
        return response?.payload as IngestionPortalPayload | undefined;
    }, [protocolResponses]);

    return (
        <div className="fixed inset-0 z-50 bg-black/20 backdrop-blur-sm">
            <div className="absolute inset-y-0 right-0 w-full max-w-4xl bg-zinc-50 shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
                {/* Header */}
                <div className="flex-shrink-0 bg-white border-b border-zinc-200">
                    <div className="px-6 py-4">
                        <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-3 mb-1">
                                    <h2 className="text-xl font-semibold text-zinc-900 truncate">
                                        {project.name}
                                    </h2>
                                    {project.priority === 'rush' && (
                                        <span className="flex items-center gap-1 px-2 py-0.5 bg-red-50 text-red-600 text-[10px] font-semibold uppercase rounded">
                                            <AlertCircle className="w-3 h-3" />
                                            Rush
                                        </span>
                                    )}
                                </div>
                                <p className="text-sm text-zinc-500">
                                    {project.clientName || 'No client assigned'}
                                </p>
                            </div>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={onClose}
                                className="flex-shrink-0"
                            >
                                <X className="w-5 h-5" />
                            </Button>
                        </div>

                        {/* Status Bar */}
                        <div className="flex items-center gap-4 mt-4 pt-4 border-t border-zinc-100">
                            {/* Pipeline Step */}
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-zinc-400">Step</span>
                                <span className="px-2 py-0.5 bg-zinc-100 text-zinc-700 text-xs font-medium rounded">
                                    {project.pipelineStep || 1}/{TOTAL_PIPELINE_STEPS} • {getPipelineLabel(project.pipelineStep || 1)}
                                </span>
                            </div>

                            {/* Health Status */}
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-zinc-400">Status</span>
                                <span className={cn(
                                    "px-2 py-0.5 text-xs font-medium rounded capitalize",
                                    getHealthColor(project.healthStatus)
                                )}>
                                    {project.healthStatus.replace('_', ' ')}
                                </span>
                            </div>

                            {/* Due Date */}
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-zinc-400">Due</span>
                                <span className={cn(
                                    "text-xs font-medium",
                                    daysUntilDue !== null && daysUntilDue <= 0 && "text-red-600",
                                    daysUntilDue !== null && daysUntilDue > 0 && daysUntilDue <= 3 && "text-amber-600",
                                    (daysUntilDue === null || daysUntilDue > 3) && "text-zinc-600"
                                )}>
                                    {formatDate(project.slaDueDate)}
                                    {daysUntilDue !== null && daysUntilDue <= 3 && (
                                        <span className="ml-1">
                                            ({daysUntilDue <= 0 ? 'Overdue' : `${daysUntilDue}d left`})
                                        </span>
                                    )}
                                </span>
                            </div>

                            {/* Drive Link */}
                            {project.driveLink && (
                                <a
                                    href={project.driveLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-1 text-xs text-blue-600 hover:underline ml-auto"
                                >
                                    <ExternalLink className="w-3 h-3" />
                                    Open Drive
                                </a>
                            )}
                        </div>

                        {/* View Mode Toggle */}
                        <div className="flex items-center gap-2 mt-4">
                            <span className="text-xs text-zinc-400 mr-2">View:</span>
                            <div className="flex items-center bg-zinc-100 rounded-lg p-0.5">
                                <button
                                    onClick={() => setViewMode('brief')}
                                    className={cn(
                                        "flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
                                        viewMode === 'brief' ? "bg-white shadow-sm text-zinc-900" : "text-zinc-500 hover:text-zinc-700"
                                    )}
                                >
                                    <FileText className="w-3.5 h-3.5" />
                                    Brief
                                </button>
                                <button
                                    onClick={() => setViewMode('split')}
                                    className={cn(
                                        "flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
                                        viewMode === 'split' ? "bg-white shadow-sm text-zinc-900" : "text-zinc-500 hover:text-zinc-700"
                                    )}
                                >
                                    <LayoutGrid className="w-3.5 h-3.5" />
                                    Split
                                </button>
                                <button
                                    onClick={() => setViewMode('video')}
                                    className={cn(
                                        "flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
                                        viewMode === 'video' ? "bg-white shadow-sm text-zinc-900" : "text-zinc-500 hover:text-zinc-700"
                                    )}
                                >
                                    <Video className="w-3.5 h-3.5" />
                                    Videos
                                </button>
                                <button
                                    onClick={() => setViewMode('timeline')}
                                    className={cn(
                                        "flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
                                        viewMode === 'timeline' ? "bg-white shadow-sm text-zinc-900" : "text-zinc-500 hover:text-zinc-700"
                                    )}
                                >
                                    <Clock className="w-3.5 h-3.5" />
                                    Timeline
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto">
                    {loading ? (
                        <div className="flex items-center justify-center h-64">
                            <Loader2 className="w-8 h-8 text-zinc-400 animate-spin" />
                        </div>
                    ) : (
                        <div className="p-6 space-y-6">
                            {/* Client Notes - Always visible if there are unread notes */}
                            {clientNotes.length > 0 && (
                                <ClientNotesPanel
                                    notes={clientNotes}
                                    onMarkAsRead={onMarkNoteAsRead}
                                    collapsed={notesCollapsed}
                                    onToggleCollapse={() => setNotesCollapsed(!notesCollapsed)}
                                />
                            )}

                            {/* Brief View - Project Brief Summary */}
                            {viewMode === 'brief' && (
                                <div className="space-y-6">
                                    {/* Project Brief Card */}
                                    <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
                                        <div className="bg-zinc-900 text-white px-6 py-4">
                                            <h3 className="font-semibold flex items-center gap-2">
                                                <FileText className="w-4 h-4" />
                                                Project Brief
                                            </h3>
                                            <p className="text-xs text-zinc-400 mt-1">Client-defined specifications and creative direction</p>
                                        </div>
                                        
                                        <div className="p-6 space-y-6">
                                            {/* Quick Stats Row */}
                                            <div className="grid grid-cols-4 gap-4">
                                                <div className="text-center p-4 bg-zinc-50 rounded-lg">
                                                    <p className="text-2xl font-bold text-zinc-900">{project.estMinutesPerWeek || 0}</p>
                                                    <p className="text-[10px] uppercase tracking-wider text-zinc-500">Min/Week</p>
                                                </div>
                                                <div className="text-center p-4 bg-zinc-50 rounded-lg">
                                                    <p className="text-2xl font-bold text-zinc-900">{project.includedRevisions ?? 1}</p>
                                                    <p className="text-[10px] uppercase tracking-wider text-zinc-500">Revisions</p>
                                                </div>
                                                <div className="text-center p-4 bg-zinc-50 rounded-lg">
                                                    <p className="text-lg font-bold text-zinc-900">
                                                        {project.turnaroundSla ? SLA_DISPLAY[project.turnaroundSla] : '3-5 Days'}
                                                    </p>
                                                    <p className="text-[10px] uppercase tracking-wider text-zinc-500">Turnaround</p>
                                                </div>
                                                <div className="text-center p-4 bg-zinc-50 rounded-lg">
                                                    <p className="text-lg font-bold text-zinc-900">
                                                        {project.autoAdaptFormats ? 'Auto' : (project.deliveryFormat ? FORMAT_DISPLAY[project.deliveryFormat].split(' ')[0] : 'TBD')}
                                                    </p>
                                                    <p className="text-[10px] uppercase tracking-wider text-zinc-500">Format</p>
                                                </div>
                                            </div>

                                            {/* Primary Outcome */}
                                            {project.primaryOutcome && (
                                                <div className="border border-zinc-200 rounded-lg p-4">
                                                    <div className="flex items-center justify-between mb-3">
                                                        <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Primary Outcome</h4>
                                                        {(() => {
                                                            const config = OUTCOME_CONFIG[project.primaryOutcome];
                                                            const Icon = config.icon;
                                                            return (
                                                                <span className={cn("flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold", config.color)}>
                                                                    <Icon className="w-3.5 h-3.5" />
                                                                    {config.label}
                                                                </span>
                                                            );
                                                        })()}
                                                    </div>
                                                    <p className="text-sm text-zinc-600">
                                                        Content optimized for <strong>{OUTCOME_CONFIG[project.primaryOutcome].label.toLowerCase()}</strong> with auto-tuned hooks, CTAs, and pacing.
                                                    </p>
                                                </div>
                                            )}

                                            {/* Creative Control */}
                                            <div className="border border-zinc-200 rounded-lg p-4">
                                                <div className="flex items-center justify-between mb-3">
                                                    <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Creative Direction</h4>
                                                    <span className={cn(
                                                        "px-3 py-1 rounded-full text-xs font-semibold",
                                                        project.creativeControl === 'brand_strict' && "bg-zinc-100 text-zinc-700",
                                                        project.creativeControl === 'balanced' && "bg-blue-50 text-blue-700",
                                                        project.creativeControl === 'creative_freedom' && "bg-green-50 text-green-700",
                                                        project.creativeControl === 'experimental' && "bg-purple-50 text-purple-700",
                                                        !project.creativeControl && "bg-blue-50 text-blue-700"
                                                    )}>
                                                        <Palette className="w-3 h-3 inline mr-1" />
                                                        {project.creativeControl ? CREATIVE_DISPLAY[project.creativeControl].label : 'Balanced'}
                                                    </span>
                                                </div>
                                                <p className="text-sm text-zinc-600">
                                                    {project.creativeControl ? CREATIVE_DISPLAY[project.creativeControl].description : 'Brand-aligned with creative input'}
                                                </p>
                                            </div>

                                            {/* Delivery Format */}
                                            <div className="border border-zinc-200 rounded-lg p-4">
                                                <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">Delivery Format</h4>
                                                <div className="flex items-center gap-2">
                                                    <Monitor className="w-4 h-4 text-zinc-400" />
                                                    <span className="text-sm font-medium text-zinc-900">
                                                        {project.autoAdaptFormats 
                                                            ? 'Auto-adapt all formats (9:16, 1:1, 16:9)' 
                                                            : (project.deliveryFormat ? FORMAT_DISPLAY[project.deliveryFormat] : 'To be determined')}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Communication Preference */}
                                            <div className="border border-zinc-200 rounded-lg p-4">
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1">Communication</h4>
                                                        <p className="text-sm font-medium text-zinc-900 flex items-center gap-2">
                                                            <MessageCircle className="w-4 h-4 text-zinc-400" />
                                                            {project.communicationPreference ? COMM_DISPLAY[project.communicationPreference] : 'Only if blocked'}
                                                        </p>
                                                    </div>
                                                    {project.requestKickoffCall && (
                                                        <span className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-700 rounded-full text-xs font-semibold">
                                                            <Phone className="w-3 h-3" />
                                                            Kickoff Requested
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {/* References */}
                                            {project.references && project.references.length > 0 && (
                                                <div className="border border-zinc-200 rounded-lg p-4">
                                                    <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">References</h4>
                                                    <div className="space-y-3">
                                                        {project.references.map((ref, idx) => (
                                                            <div key={idx} className="flex items-start justify-between p-3 bg-zinc-50 rounded-lg">
                                                                <div className="flex-1">
                                                                    <span className={cn(
                                                                        "text-xs font-semibold uppercase",
                                                                        ref.type === 'do_not_do' ? "text-red-600" : "text-zinc-600"
                                                                    )}>
                                                                        {ref.type.replace('_', ' ')}
                                                                    </span>
                                                                    {ref.notes && (
                                                                        <p className="text-xs text-zinc-500 mt-1 italic">{ref.notes}</p>
                                                                    )}
                                                                </div>
                                                                {ref.url && (
                                                                    <a
                                                                        href={ref.url}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="flex items-center gap-1 text-xs text-blue-600 hover:underline ml-4"
                                                                    >
                                                                        <ExternalLink className="w-3 h-3" />
                                                                        View
                                                                    </a>
                                                                )}
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {/* Revision Economics */}
                                            <div className="border border-zinc-200 rounded-lg p-4 bg-zinc-50">
                                                <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">Revision Policy</h4>
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-4">
                                                        <div className="flex items-center gap-2">
                                                            <RefreshCw className="w-4 h-4 text-zinc-400" />
                                                            <span className="text-sm font-medium text-zinc-900">
                                                                {project.includedRevisions ?? 1} revision{(project.includedRevisions ?? 1) !== 1 ? 's' : ''} included
                                                            </span>
                                                        </div>
                                                        {project.extraRevisionCost && (
                                                            <span className="text-xs text-zinc-500">
                                                                ${project.extraRevisionCost} per additional
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                                <p className="text-[10px] text-zinc-400 mt-2 italic">
                                                    Revision = changes to approved cuts. New asset requests = new project.
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Basic Project Details */}
                                    <div className="bg-white rounded-xl border border-zinc-200 p-6">
                                        <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-4">Project Details</h4>
                                        <div className="grid grid-cols-2 gap-4 text-sm">
                                            <div>
                                                <span className="text-zinc-400">Content Type</span>
                                                <p className="font-medium text-zinc-900 capitalize">{project.contentType}</p>
                                            </div>
                                            <div>
                                                <span className="text-zinc-400">Frequency</span>
                                                <p className="font-medium text-zinc-900 capitalize">{project.frequency}</p>
                                            </div>
                                            <div>
                                                <span className="text-zinc-400">Primary Goal</span>
                                                <p className="font-medium text-zinc-900 capitalize">{project.primaryGoal?.replace('_', ' ') || 'Not set'}</p>
                                            </div>
                                            <div>
                                                <span className="text-zinc-400">Ingestion</span>
                                                <p className="font-medium text-zinc-900 capitalize">{project.ingestionMethod || 'Manual'}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Split View */}
                            {viewMode === 'split' && (
                                <>
                                    <VideoSection
                                        longFormVideo={longFormVideo}
                                        shortFormVideos={shortFormVideos}
                                        onAddVideo={onAddVideo}
                                        clientSubmission={clientSubmission}
                                        editorIngestion={editorIngestion}
                                    />
                                    <TimelineProtocolSection
                                        project={project}
                                        protocols={protocols}
                                        protocolResponses={protocolResponses}
                                        milestones={milestones}
                                        deliverables={deliverables}
                                        onSaveProtocolResponse={onSaveProtocolResponse}
                                        onAdvanceStep={onAdvanceStep}
                                    />
                                </>
                            )}

                            {/* Video View */}
                            {viewMode === 'video' && (
                                <>
                                    <VideoSection
                                        longFormVideo={longFormVideo}
                                        shortFormVideos={shortFormVideos}
                                        onAddVideo={onAddVideo}
                                        clientSubmission={clientSubmission}
                                        editorIngestion={editorIngestion}
                                    />
                                    <TimelineProtocolSection
                                        project={project}
                                        protocols={protocols}
                                        protocolResponses={protocolResponses}
                                        minimized
                                    />
                                </>
                            )}

                            {/* Timeline View */}
                            {viewMode === 'timeline' && (
                                <>
                                    <VideoSection
                                        longFormVideo={longFormVideo}
                                        shortFormVideos={shortFormVideos}
                                        minimized
                                        clientSubmission={clientSubmission}
                                        editorIngestion={editorIngestion}
                                    />
                                    <TimelineProtocolSection
                                        project={project}
                                        protocols={protocols}
                                        protocolResponses={protocolResponses}
                                        milestones={milestones}
                                        deliverables={deliverables}
                                        onSaveProtocolResponse={onSaveProtocolResponse}
                                        onAdvanceStep={onAdvanceStep}
                                    />
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
