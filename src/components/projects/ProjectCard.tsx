
import { Project, TurnaroundSLA, PrimaryOutcome, CreativeControlLevel } from '@/lib/types';
import { CheckCircle2, Clock, Circle, ChevronRight, Zap, TrendingUp, Target, Users, Megaphone, DollarSign, Phone } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PIPELINE_STEPS, TOTAL_PIPELINE_STEPS, getPipelineLabel } from '@/lib/pipelineConstants';

interface ProjectCardProps {
    project: Project;
    onClick: () => void;
}

// SLA Badge styling
const SLA_CONFIG: Record<TurnaroundSLA, { label: string; className: string }> = {
    same_day: { label: 'SAME-DAY', className: 'bg-red-500 text-white' },
    '24_48h': { label: '24-48H', className: 'bg-amber-500 text-black' },
    '3_5_days': { label: '3-5 DAYS', className: 'bg-gray-200 text-black' },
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

export function ProjectCard({ project, onClick }: ProjectCardProps) {
    // Use canonical 7-step pipeline
    const steps = PIPELINE_STEPS.map(s => s.id);

    const renderStep = (stepIdx: number) => {
        const currentStep = project.pipelineStep || 1;
        if (stepIdx < currentStep) {
            return (
                <div className="flex items-center justify-center w-4 h-4 bg-black border border-black">
                    <CheckCircle2 className="w-3 h-3 text-white" />
                </div>
            );
        } else if (stepIdx === currentStep) {
            return (
                <div className="flex items-center justify-center w-4 h-4 bg-black border border-black animate-pulse" />
            );
        } else {
            return (
                <div className="flex items-center justify-center w-4 h-4 bg-white border border-black/10" />
            );
        }
    };

    const slaConfig = project.turnaroundSla ? SLA_CONFIG[project.turnaroundSla] : null;
    const OutcomeIcon = project.primaryOutcome ? OUTCOME_ICONS[project.primaryOutcome] : null;

    return (
        <div
            onClick={onClick}
            className="group flex items-center justify-between p-8 bg-white border-b border-black/10 hover:bg-black hover:text-white transition-all cursor-pointer"
        >
            <div className="flex-1 space-y-4">
                <div className="flex justify-between items-start">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <h3 className="text-xl font-black uppercase tracking-tight group-hover:text-white">{project.name}</h3>
                            {project.requestKickoffCall && (
                                <Phone className="w-4 h-4 text-amber-500" title="Kickoff call requested" />
                            )}
                        </div>
                        <p className="text-[10px] group-hover:text-white/60 text-black/40 font-black uppercase tracking-widest">{project.clientName || 'General Client'}</p>
                    </div>
                    <div className="flex items-center gap-2">
                        {/* Turnaround SLA Badge */}
                        {slaConfig && project.turnaroundSla !== '3_5_days' && (
                            <div className={cn(
                                "px-2 py-0.5 text-[9px] font-black uppercase tracking-widest flex items-center gap-1",
                                slaConfig.className
                            )}>
                                <Clock className="w-3 h-3" />
                                {slaConfig.label}
                            </div>
                        )}
                        {/* Outcome Badge */}
                        {OutcomeIcon && (
                            <div className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[9px] font-black uppercase tracking-widest flex items-center gap-1 group-hover:bg-blue-500 group-hover:text-white">
                                <OutcomeIcon className="w-3 h-3" />
                                {project.primaryOutcome}
                            </div>
                        )}
                        {/* Format Badge */}
                        <div className="px-3 py-1 bg-[#1A1A1A] text-white text-[10px] font-black uppercase tracking-widest rounded-none">
                            {project.primaryFormat === 'short' ? 'SHORT-FORM' :
                                project.primaryFormat === 'long' ? 'LONG-FORM' : 'MIXED-MEDIA'}
                        </div>
                        <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-gray-900 transition-colors" />
                    </div>
                </div>

                <div className="flex items-center gap-6">
                    <div className="flex items-center">
                        {steps.map((step, idx) => (
                            <div key={step} className="flex items-center">
                                {renderStep(step)}
                                {idx < steps.length - 1 && (
                                    <div className={cn(
                                        "w-6 h-[1px]",
                                        step < (project.pipelineStep || 1) ? "bg-black" : "bg-black/10"
                                    )} />
                                )}
                            </div>
                        ))}
                    </div>

                    <span className="text-[10px] font-black group-hover:text-white/60 text-black/40 uppercase tracking-widest pt-0.5">
                        Editor: {project.assignedEditorName || 'Unassigned'}
                    </span>

                    {/* Creative Control Indicator */}
                    {project.creativeControl && project.creativeControl !== 'balanced' && (
                        <span className={cn(
                            "text-[9px] font-black uppercase tracking-widest pt-0.5 px-2 py-0.5",
                            project.creativeControl === 'brand_strict' && "bg-gray-100 text-gray-600 group-hover:bg-white/20 group-hover:text-white/80",
                            project.creativeControl === 'creative_freedom' && "bg-green-100 text-green-700 group-hover:bg-green-500 group-hover:text-white",
                            project.creativeControl === 'experimental' && "bg-purple-100 text-purple-700 group-hover:bg-purple-500 group-hover:text-white"
                        )}>
                            {project.creativeControl.replace('_', ' ')}
                        </span>
                    )}

                    {project.estimatedClips ? (
                        <span className="text-[10px] font-black group-hover:text-white/60 text-black/40 uppercase tracking-widest pt-0.5 ml-4 border-l border-black/10 group-hover:border-white/10 pl-4">
                            Clips: {project.deliveredClips || 0} / {project.estimatedClips}
                        </span>
                    ) : null}

                    {/* Revisions Indicator */}
                    {project.includedRevisions !== undefined && (
                        <span className="text-[9px] font-bold group-hover:text-white/60 text-black/40 uppercase tracking-widest pt-0.5">
                            {project.includedRevisions}R
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
}
