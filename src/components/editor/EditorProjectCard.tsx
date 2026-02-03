import { Project, TurnaroundSLA, PrimaryOutcome, CreativeControlLevel, DeliveryFormat } from '@/lib/types';
import { Play, Calendar, AlertCircle, Clock, MessageSquare, ChevronRight, Download, Upload, Zap, TrendingUp, Target, Users, Megaphone, DollarSign, Palette, Phone, Monitor } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getPipelineLabel, isOutboundStep } from '@/lib/pipelineConstants';

interface EditorProjectCardProps {
    project: Project;
    onClick: (project: Project) => void;
}

// SLA Badge styling
const SLA_STYLES: Record<TurnaroundSLA, { label: string; className: string }> = {
    same_day: { label: 'SAME-DAY', className: 'bg-red-500 text-white' },
    '24_48h': { label: '24-48H', className: 'bg-amber-500 text-black' },
    '3_5_days': { label: '3-5D', className: 'bg-zinc-200 text-zinc-600' },
    custom: { label: 'CUSTOM', className: 'bg-purple-500 text-white' }
};

// Outcome icons
const OUTCOME_ICONS: Record<PrimaryOutcome, typeof TrendingUp> = {
    growth: TrendingUp,
    conversion: Target,
    retention: Users,
    authority: Megaphone,
    announcement: Zap,
    monetization: DollarSign
};

// Creative control indicators
const CREATIVE_INDICATORS: Record<CreativeControlLevel, { label: string; className: string }> = {
    brand_strict: { label: 'STRICT', className: 'bg-zinc-100 text-zinc-600' },
    balanced: { label: '', className: '' },
    creative_freedom: { label: 'CREATIVE', className: 'bg-green-100 text-green-700' },
    experimental: { label: 'VIRAL', className: 'bg-purple-100 text-purple-700' }
};

// Delivery format icons
const FORMAT_ICONS: Record<DeliveryFormat, string> = {
    vertical_9_16: '📱',
    square_1_1: '⬜',
    landscape_16_9: '🖥️',
    multi_format: '📦',
    platform_native: '✨'
};

export function EditorProjectCard({ project, onClick }: EditorProjectCardProps) {
    const getDaysUntilDue = (dueDate?: string) => {
        if (!dueDate) return null;
        const due = new Date(dueDate);
        const now = new Date();
        const diffTime = due.getTime() - now.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays;
    };

    const daysUntilDue = getDaysUntilDue(project.slaDueDate);

    // Determine if project is inbound (steps 1-4) or outbound (steps 5-7)
    // Outbound starts at Quality Control (step 5) after editor submits content
    const isOutbound = isOutboundStep(project.pipelineStep ?? 1);

    // Thumbnail logic: Inbound shows client source, Outbound shows team output
    const getThumbnailUrl = () => {
        if (isOutbound) {
            // Outbound: Prefer short form output, fallback to long form
            return project.shortFormVideos?.[0]?.thumbnailUrl || project.longFormVideo?.thumbnailUrl;
        } else {
            // Inbound: Show client's source content
            return project.longFormVideo?.thumbnailUrl;
        }
    };

    const thumbnailUrl = getThumbnailUrl();

    const getHealthColor = (status: string) => {
        switch (status) {
            case 'on_track': return 'bg-emerald-500';
            case 'at_risk': return 'bg-amber-500';
            case 'blocked': return 'bg-red-500';
            default: return 'bg-zinc-400';
        }
    };

    const getTierStyle = (tier?: string) => {
        switch (tier?.toLowerCase()) {
            case 'core': return 'bg-zinc-900 text-white';
            case 'tune': return 'bg-indigo-600 text-white';
            case 'song': return 'bg-amber-500 text-black';
            default: return 'bg-zinc-200 text-zinc-700';
        }
    };

    const slaStyle = project.turnaroundSla ? SLA_STYLES[project.turnaroundSla] : null;
    const OutcomeIcon = project.primaryOutcome ? OUTCOME_ICONS[project.primaryOutcome] : null;
    const creativeIndicator = project.creativeControl ? CREATIVE_INDICATORS[project.creativeControl] : null;

    return (
        <div
            onClick={() => onClick(project)}
            className="group relative bg-white rounded-xl shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer overflow-hidden border border-zinc-100 hover:border-zinc-200"
        >
            {/* Thumbnail Area */}
            <div className="relative aspect-video bg-zinc-100 overflow-hidden">
                {thumbnailUrl ? (
                    <img
                        src={thumbnailUrl}
                        alt={project.name}
                        className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-300"
                    />
                ) : (
                    <div className={cn(
                        "w-full h-full flex items-center justify-center bg-gradient-to-br",
                        isOutbound 
                            ? "from-emerald-50 to-emerald-100" 
                            : "from-blue-50 to-blue-100"
                    )}>
                        {isOutbound ? (
                            <Upload className="w-12 h-12 text-emerald-300" />
                        ) : (
                            <Download className="w-12 h-12 text-blue-300" />
                        )}
                    </div>
                )}
                
                {/* Hover Play Overlay */}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-200 flex items-center justify-center">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-white/90 backdrop-blur-sm rounded-full p-3 shadow-lg">
                        <Play className="w-6 h-6 text-zinc-900" fill="currentColor" />
                    </div>
                </div>

                {/* Top badges */}
                <div className="absolute top-3 left-3 right-3 flex items-start justify-between">
                    {/* Left badges: Inbound/Outbound + Tier + SLA */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={cn(
                            "px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-md",
                            isOutbound 
                                ? "bg-emerald-500 text-white" 
                                : "bg-blue-500 text-white"
                        )}>
                            {isOutbound ? 'Out' : 'In'}
                        </span>
                        <span className={cn(
                            "px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-md",
                            getTierStyle(project.clientPlan)
                        )}>
                            {project.clientPlan || 'Standard'}
                        </span>
                        {/* SLA Badge - only show non-default */}
                        {slaStyle && project.turnaroundSla !== '3_5_days' && (
                            <span className={cn(
                                "px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider rounded-md flex items-center gap-1",
                                slaStyle.className
                            )}>
                                <Clock className="w-2.5 h-2.5" />
                                {slaStyle.label}
                            </span>
                        )}
                    </div>

                    {/* Right badges: Notes + Outcome */}
                    <div className="flex items-center gap-1.5">
                        {/* Outcome Icon */}
                        {OutcomeIcon && (
                            <span className="flex items-center justify-center w-6 h-6 bg-white/90 backdrop-blur-sm rounded-md" title={`Goal: ${project.primaryOutcome}`}>
                                <OutcomeIcon className="w-3.5 h-3.5 text-zinc-700" />
                            </span>
                        )}
                        {/* Unread Notes Badge */}
                        {project.unreadNotesCount && project.unreadNotesCount > 0 && (
                            <span className="flex items-center gap-1 px-2 py-0.5 bg-blue-500 text-white text-[10px] font-semibold rounded-md">
                                <MessageSquare className="w-3 h-3" />
                                {project.unreadNotesCount}
                            </span>
                        )}
                    </div>
                </div>

                {/* Bottom status bar */}
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-3 pt-8">
                    <div className="flex items-center justify-between">
                        {/* Pipeline Step + Format */}
                        <div className="flex items-center gap-2">
                            <span className="text-[10px] font-medium text-white/90 uppercase tracking-wider">
                                {getPipelineLabel(project.pipelineStep)}
                            </span>
                            {/* Delivery Format Icon */}
                            {(project.deliveryFormat || project.autoAdaptFormats) && (
                                <span className="text-sm" title={project.autoAdaptFormats ? 'Auto-adapt all formats' : project.deliveryFormat}>
                                    {project.autoAdaptFormats ? '📦' : FORMAT_ICONS[project.deliveryFormat as DeliveryFormat]}
                                </span>
                            )}
                        </div>

                        {/* Health Indicator */}
                        <div className="flex items-center gap-1.5">
                            <div className={cn("w-2 h-2 rounded-full", getHealthColor(project.healthStatus))} />
                            <span className="text-[10px] text-white/80 capitalize">
                                {project.healthStatus.replace('_', ' ')}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="p-4">
                {/* Project Name */}
                <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-zinc-900 text-sm leading-tight group-hover:text-zinc-700 transition-colors line-clamp-1 flex-1">
                        {project.name}
                    </h3>
                    {/* Kickoff call indicator */}
                    {project.requestKickoffCall && (
                        <Phone className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" title="Kickoff call requested" />
                    )}
                </div>

                {/* Client Name + Creative Control */}
                <div className="flex items-center justify-between mb-3">
                    <p className="text-xs text-zinc-500">
                        {project.clientName || 'No client assigned'}
                    </p>
                    {/* Creative Control Badge */}
                    {creativeIndicator && creativeIndicator.label && (
                        <span className={cn(
                            "px-1.5 py-0.5 text-[8px] font-bold uppercase rounded",
                            creativeIndicator.className
                        )}>
                            {creativeIndicator.label}
                        </span>
                    )}
                </div>

                {/* Metadata Row */}
                <div className="flex items-center justify-between text-xs text-zinc-400">
                    {/* Due Date */}
                    <div className="flex items-center gap-1">
                        {daysUntilDue !== null ? (
                            <>
                                {daysUntilDue <= 0 ? (
                                    <AlertCircle className="w-3.5 h-3.5 text-red-500" />
                                ) : daysUntilDue <= 3 ? (
                                    <Clock className="w-3.5 h-3.5 text-amber-500" />
                                ) : (
                                    <Calendar className="w-3.5 h-3.5" />
                                )}
                                <span className={cn(
                                    daysUntilDue <= 0 && "text-red-500 font-medium",
                                    daysUntilDue > 0 && daysUntilDue <= 3 && "text-amber-500 font-medium"
                                )}>
                                    {daysUntilDue <= 0 
                                        ? daysUntilDue === 0 ? 'Due today' : `${Math.abs(daysUntilDue)}d overdue`
                                        : `${daysUntilDue}d left`
                                    }
                                </span>
                            </>
                        ) : (
                            <span className="text-zinc-300">No due date</span>
                        )}
                    </div>

                    {/* Revisions indicator */}
                    {project.includedRevisions !== undefined && (
                        <span className="text-[9px] font-medium text-zinc-400">
                            {project.includedRevisions}R incl
                        </span>
                    )}

                    {/* View Arrow */}
                    <ChevronRight className="w-4 h-4 text-zinc-300 group-hover:text-zinc-500 group-hover:translate-x-0.5 transition-all" />
                </div>

                {/* Priority Badge - Only show if rush */}
                {project.priority === 'rush' && (
                    <div className="mt-3 pt-3 border-t border-zinc-100">
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-50 text-red-600 text-[10px] font-semibold uppercase tracking-wider rounded-md">
                            <AlertCircle className="w-3 h-3" />
                            Rush Priority
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
}
