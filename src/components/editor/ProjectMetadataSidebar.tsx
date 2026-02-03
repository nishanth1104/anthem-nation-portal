import React from "react";
import { Share2, Zap, Info, Shield, CheckCircle2, Clock, ExternalLink, Link2, Palette, MessageCircle, RefreshCw, Phone, TrendingUp, Target, Users, Megaphone, DollarSign, Monitor } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Project, MediaSource, TurnaroundSLA, PrimaryOutcome, CreativeControlLevel, CommunicationPreference, DeliveryFormat } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ProjectMetadataSidebarProps {
    project: Project;
    sources?: MediaSource[];
}

// Config maps for display
const SLA_DISPLAY: Record<TurnaroundSLA, string> = {
    same_day: 'Same-Day',
    '24_48h': '24-48 Hours',
    '3_5_days': '3-5 Business Days',
    custom: 'Custom Date'
};

const OUTCOME_DISPLAY: Record<PrimaryOutcome, { label: string; icon: typeof TrendingUp }> = {
    growth: { label: 'Growth', icon: TrendingUp },
    conversion: { label: 'Conversion', icon: Target },
    retention: { label: 'Retention', icon: Users },
    authority: { label: 'Authority', icon: Megaphone },
    announcement: { label: 'Announcement', icon: Zap },
    monetization: { label: 'Monetization', icon: DollarSign }
};

const CREATIVE_DISPLAY: Record<CreativeControlLevel, string> = {
    brand_strict: 'Brand Strict',
    balanced: 'Balanced',
    creative_freedom: 'Creative Freedom',
    experimental: 'Experimental / Viral'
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

export function ProjectMetadataSidebar({ project, sources = [] }: ProjectMetadataSidebarProps) {
    const outcomeConfig = project.primaryOutcome ? OUTCOME_DISPLAY[project.primaryOutcome] : null;
    const OutcomeIcon = outcomeConfig?.icon;

    return (
        <div className="space-y-6">
            {/* Project Brief Summary */}
            <div className="border-[2px] border-black bg-white">
                <div className="border-b-[2px] border-black px-4 py-2 bg-black text-white">
                    <h3 className="text-[10px] font-black uppercase tracking-widest">Project Brief</h3>
                </div>
                <div className="p-4 space-y-4">
                    {/* Turnaround SLA */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Clock className="w-3 h-3 text-black/40" />
                            <span className="text-[9px] uppercase tracking-wide text-black/40">Turnaround</span>
                        </div>
                        <span className={cn(
                            "text-[10px] font-black uppercase px-2 py-0.5",
                            project.turnaroundSla === 'same_day' && "bg-red-100 text-red-700",
                            project.turnaroundSla === '24_48h' && "bg-amber-100 text-amber-700",
                            (!project.turnaroundSla || project.turnaroundSla === '3_5_days') && "bg-gray-100 text-gray-700",
                            project.turnaroundSla === 'custom' && "bg-purple-100 text-purple-700"
                        )}>
                            {project.turnaroundSla ? SLA_DISPLAY[project.turnaroundSla] : '3-5 Days'}
                        </span>
                    </div>

                    {/* Delivery Format */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Monitor className="w-3 h-3 text-black/40" />
                            <span className="text-[9px] uppercase tracking-wide text-black/40">Format</span>
                        </div>
                        <span className="text-[10px] font-black uppercase">
                            {project.autoAdaptFormats ? 'Auto-Adapt All' : (project.deliveryFormat ? FORMAT_DISPLAY[project.deliveryFormat] : 'TBD')}
                        </span>
                    </div>

                    {/* Primary Outcome */}
                    {outcomeConfig && OutcomeIcon && (
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <OutcomeIcon className="w-3 h-3 text-black/40" />
                                <span className="text-[9px] uppercase tracking-wide text-black/40">Outcome</span>
                            </div>
                            <span className="text-[10px] font-black uppercase bg-blue-100 text-blue-700 px-2 py-0.5">
                                {outcomeConfig.label}
                            </span>
                        </div>
                    )}

                    {/* Creative Control */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Palette className="w-3 h-3 text-black/40" />
                            <span className="text-[9px] uppercase tracking-wide text-black/40">Creative</span>
                        </div>
                        <span className={cn(
                            "text-[10px] font-black uppercase px-2 py-0.5",
                            project.creativeControl === 'brand_strict' && "bg-gray-100 text-gray-700",
                            project.creativeControl === 'balanced' && "bg-gray-50 text-gray-600",
                            project.creativeControl === 'creative_freedom' && "bg-green-100 text-green-700",
                            project.creativeControl === 'experimental' && "bg-purple-100 text-purple-700"
                        )}>
                            {project.creativeControl ? CREATIVE_DISPLAY[project.creativeControl] : 'Balanced'}
                        </span>
                    </div>

                    {/* Revisions */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <RefreshCw className="w-3 h-3 text-black/40" />
                            <span className="text-[9px] uppercase tracking-wide text-black/40">Revisions</span>
                        </div>
                        <span className="text-[10px] font-black">
                            {project.includedRevisions ?? 1} included
                            {project.extraRevisionCost && <span className="text-black/40 font-normal"> (${project.extraRevisionCost}/extra)</span>}
                        </span>
                    </div>

                    {/* Communication */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <MessageCircle className="w-3 h-3 text-black/40" />
                            <span className="text-[9px] uppercase tracking-wide text-black/40">Comms</span>
                        </div>
                        <span className="text-[10px] font-bold text-black/60">
                            {project.communicationPreference ? COMM_DISPLAY[project.communicationPreference] : 'Only if blocked'}
                        </span>
                    </div>

                    {/* Kickoff Call */}
                    {project.requestKickoffCall && (
                        <div className="flex items-center justify-between pt-2 border-t border-black/10">
                            <div className="flex items-center gap-2">
                                <Phone className="w-3 h-3 text-amber-500" />
                                <span className="text-[9px] uppercase tracking-wide text-amber-600">Kickoff Call</span>
                            </div>
                            <span className="text-[10px] font-black text-amber-600">
                                Requested {project.kickoffCallFee ? `($${project.kickoffCallFee})` : ''}
                            </span>
                        </div>
                    )}
                </div>
            </div>

            {/* References (if any) */}
            {project.references && project.references.length > 0 && (
                <div className="border-[2px] border-black bg-white">
                    <div className="border-b-[2px] border-black px-4 py-2 bg-white">
                        <h3 className="text-[10px] font-black uppercase tracking-widest text-black">References</h3>
                    </div>
                    <div className="p-4 space-y-3">
                        {project.references.map((ref, idx) => (
                            <div key={idx} className="space-y-1">
                                <div className="flex items-center justify-between">
                                    <span className="text-[9px] font-bold uppercase text-black/60">
                                        {ref.type.replace('_', ' ')}
                                    </span>
                                    {ref.url && (
                                        <a
                                            href={ref.url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-[9px] text-blue-600 hover:underline flex items-center gap-1"
                                        >
                                            <ExternalLink className="w-2.5 h-2.5" />
                                            View
                                        </a>
                                    )}
                                </div>
                                {ref.notes && (
                                    <p className="text-[9px] text-black/50 italic line-clamp-2">{ref.notes}</p>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Context Grid */}
            <div className="border-[2px] border-black bg-white">
                <div className="border-b-[2px] border-black px-4 py-2 bg-white">
                    <h3 className="text-[10px] font-black uppercase tracking-widest text-black">Project Details</h3>
                </div>
                <div className="p-6 space-y-6">
                    <div className="grid grid-cols-2 gap-x-4 gap-y-6">
                        <div>
                            <p className="text-[8px] font-black uppercase tracking-widest text-black/40 mb-1">Content Type</p>
                            <p className="text-xs font-black text-black uppercase">{project.contentType}</p>
                        </div>
                        <div>
                            <p className="text-[8px] font-black uppercase tracking-widest text-black/40 mb-1">Volume</p>
                            <p className="text-sm font-black text-black">{project.estMinutesPerWeek || 0} MIN / WK</p>
                            <p className="text-[8px] font-bold text-black/40 mt-1 uppercase">{project.frequency}</p>
                        </div>
                        <div>
                            <p className="text-[8px] font-black uppercase tracking-widest text-black/40 mb-1">Primary Goal</p>
                            <p className="text-[10px] font-black uppercase text-black">{project.primaryGoal?.replace('_', ' ') || 'Not set'}</p>
                        </div>
                        <div>
                            <p className="text-[8px] font-black uppercase tracking-widest text-black/40 mb-1">Ingestion</p>
                            <p className="text-[10px] font-black uppercase text-black">{project.ingestionMethod || 'Manual'}</p>
                        </div>
                    </div>

                    {project.driveLink && (
                        <div className="pt-4 border-t border-black/10">
                            <a
                                href={project.driveLink}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center justify-between group p-3 border-[2px] border-black bg-white hover:bg-black hover:text-white transition-all"
                            >
                                <span className="text-[10px] font-black uppercase tracking-widest">Master Folder</span>
                                <ExternalLink className="h-3 w-3" />
                            </a>
                        </div>
                    )}
                </div>
            </div>

            {/* Ingested Source Material */}
            {sources.length > 0 && (
                <div className="border-[2px] border-black bg-white">
                    <div className="border-b-[2px] border-black px-4 py-2 bg-white">
                        <h3 className="text-[10px] font-black uppercase tracking-widest text-black">Source Assets</h3>
                    </div>
                    <div className="p-4 space-y-3">
                        {sources.map(source => (
                            <div key={source.id} className="p-3 border-[1px] border-black/20 flex items-center justify-between group bg-white hover:bg-gray-50 transition-colors">
                                <div className="space-y-0.5">
                                    <p className="text-[10px] font-black uppercase truncate max-w-[150px]">{source.title}</p>
                                    <p className="text-[8px] font-bold text-black/40 uppercase tracking-widest">{source.minutes} MIN // {source.status}</p>
                                </div>
                                {source.driveUrl && (
                                    <a
                                        href={source.driveUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="h-8 w-8 bg-black text-white flex items-center justify-center hover:bg-gray-800 transition-colors"
                                    >
                                        <Link2 className="h-3 w-3" />
                                    </a>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Distribution */}
            <div className="border-[2px] border-black bg-white text-black">
                <div className="p-6">
                    <div className="flex items-center gap-2 mb-4">
                        <Share2 className="h-4 w-4 text-black" />
                        <span className="text-[10px] font-black uppercase tracking-widest">Distribution Status</span>
                    </div>
                    <div className="flex items-center justify-between mb-4 border-b border-black/10 pb-2">
                        <span className="text-[9px] uppercase tracking-wide text-black/40">Mode</span>
                        <span className="text-[10px] font-black uppercase">
                            {project.distMode || 'SELF-SERVE'}
                        </span>
                    </div>
                    <div className="mb-4">
                        <span className="text-[9px] uppercase tracking-wide text-black/40">Status</span>
                        <p className="text-[10px] font-black uppercase mt-1">
                            {project.distributionStatus?.replace('_', ' ') || 'PENDING'}
                        </p>
                    </div>
                    <div>
                        <span className="text-[9px] uppercase tracking-wide text-black/40">Channels</span>
                        <div className="flex flex-wrap gap-1.5 mt-2">
                            {project.distPlatforms?.map((channel, i) => (
                                <span key={i} className="text-[8px] font-black px-2 py-0.5 border border-black/20 bg-gray-50 uppercase">
                                    {channel}
                                </span>
                            ))}
                            {(!project.distPlatforms || project.distPlatforms.length === 0) && (
                                <span className="text-[8px] font-black px-2 py-0.5 border border-white/30 bg-white/10 uppercase opacity-40">
                                    NONE DEFINED
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="flex items-center gap-2 px-2 opacity-20">
                <Shield className="h-3 w-3 text-black" />
                <span className="text-[8px] font-black uppercase tracking-widest text-black">Secure</span>
            </div>
        </div>
    );
}
