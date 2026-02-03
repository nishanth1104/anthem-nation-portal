import React, { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, GripVertical, User, Clock, CheckCircle2, Upload, Truck, Share2, X, Zap, Info, FolderKanban, FileInput, Edit3, Send, ShieldCheck, Palette, RefreshCw, MessageCircle, Phone, TrendingUp, Target, Users, Megaphone, DollarSign, Monitor, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { PIPELINE_STEPS, TOTAL_PIPELINE_STEPS, getPipelineLabel, isStepComplete } from "@/lib/pipelineConstants";
import type { TurnaroundSLA, PrimaryOutcome, CreativeControlLevel, CommunicationPreference, DeliveryFormat } from "@/lib/types";

// Use pipeline step numbers (1-7) as the canonical identifier
type PipelineStepNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;

// Config maps for display
const SLA_DISPLAY: Record<TurnaroundSLA, { label: string; className: string }> = {
    same_day: { label: 'Same-Day', className: 'bg-red-500 text-white' },
    '24_48h': { label: '24-48H', className: 'bg-amber-500 text-black' },
    '3_5_days': { label: '3-5 Days', className: 'bg-gray-200 text-black' },
    custom: { label: 'Custom', className: 'bg-purple-500 text-white' }
};

const OUTCOME_ICONS: Record<PrimaryOutcome, typeof TrendingUp> = {
    growth: TrendingUp,
    conversion: Target,
    retention: Users,
    authority: Megaphone,
    announcement: Zap,
    monetization: DollarSign
};

const CREATIVE_DISPLAY: Record<CreativeControlLevel, string> = {
    brand_strict: 'Brand Strict',
    balanced: 'Balanced',
    creative_freedom: 'Creative Freedom',
    experimental: 'Experimental'
};

const COMM_DISPLAY: Record<CommunicationPreference, string> = {
    no_comm_unless_blocked: 'Only if blocked',
    platform_comments: 'Platform only',
    slack_discord: 'Slack/Discord',
    email_summary: 'Email summary'
};

interface Project {
    id: string;
    name: string;
    customer: string;
    pipelineStep: PipelineStepNumber;
    editor: string;
    dueDate: string;
    dayOfWeek: number;
    creativeContext?: string;
    targetSegment?: string;
    volumeCommitment?: string;
    deliverySchedule?: string;
    primaryObjective?: string;
    ingestionPath?: string;
    distributionStatus?: string;
    targetChannels?: string[];
    addOns?: {
        clipRush: boolean;
        longFormRush: boolean;
        seoCalendar: boolean;
    };
    minutesUsed?: number;
    minutesTotal?: number;
    clipsUsed?: number;
    clipsTotal?: number;
    // NEW: Enhanced brief fields
    turnaroundSla?: TurnaroundSLA;
    primaryOutcome?: PrimaryOutcome;
    creativeControl?: CreativeControlLevel;
    communicationPreference?: CommunicationPreference;
    deliveryFormat?: DeliveryFormat;
    autoAdaptFormats?: boolean;
    includedRevisions?: number;
    requestKickoffCall?: boolean;
}

// Stage config for the canonical 7-step pipeline
const stageConfig: Record<PipelineStepNumber, { label: string; color: string; bgColor: string; icon: React.ComponentType<{ className?: string }> }> = {
    1: { label: "Client Submission", color: "text-[#3b82f6]", bgColor: "bg-[#3b82f6]", icon: FileInput },
    2: { label: "Editor Ingestion", color: "text-[#10b981]", bgColor: "bg-[#10b981]", icon: Upload },
    3: { label: "Editing", color: "text-[#6366f1]", bgColor: "bg-[#6366f1]", icon: Edit3 },
    4: { label: "QC Submission", color: "text-[#8b5cf6]", bgColor: "bg-[#8b5cf6]", icon: Send },
    5: { label: "Quality Control", color: "text-[#f59e0b]", bgColor: "bg-[#f59e0b]", icon: ShieldCheck },
    6: { label: "Delivery", color: "text-[#ef4444]", bgColor: "bg-[#ef4444]", icon: Truck },
    7: { label: "Distribution", color: "text-[#ec4899]", bgColor: "bg-[#ec4899]", icon: Share2 }
};

const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const pipelineStepNumbers: PipelineStepNumber[] = [1, 2, 3, 4, 5, 6, 7];

export function OperationalPipeline() {
    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedProject, setSelectedProject] = useState<Project | null>(null);
    const [weekOffset, setWeekOffset] = useState(0);
    const { toast } = useToast();

    useEffect(() => {
        fetchProjects();
    }, [weekOffset]);

    const fetchProjects = async () => {
        setLoading(true);
        try {
            // Joining projects with profiles (as editor) and accounts
            // Using pipeline_step as the canonical pipeline position
            const { data, error } = await supabase
                .from('projects')
                .select(`
          id,
          name,
          status,
          pipeline_step,
          sla_due_date,
          created_at,
          frequency,
          est_minutes_per_week,
          topic,
          primary_format,
          content_type,
          primary_goal,
          ingestion_method,
          distribution_status,
          dist_platforms,
          rush_short_enabled,
          rush_long_enabled,
          calendar_enabled,
          delivered_clips,
          estimated_clips,
          turnaround_sla,
          primary_outcome,
          creative_control,
          communication_preference,
          delivery_format,
          auto_adapt_formats,
          included_revisions,
          request_kickoff_call,
          accounts(company_name),
          profiles:editor_id(full_name)
        `)
                .eq('status', 'active');

            if (error) throw error;

            const mappedProjects: Project[] = (data || []).map((p: any) => {
                // Use SLA due date if available, otherwise fall back to created_at
                const dueDate = p.sla_due_date ? new Date(p.sla_due_date) : new Date(p.created_at);
                const day = dueDate.getDay();

                // Clamp pipeline_step to valid range (1-7)
                const pipelineStep = Math.max(1, Math.min(7, p.pipeline_step || 1)) as PipelineStepNumber;

                return {
                    id: p.id,
                    name: p.name,
                    customer: p.accounts?.company_name || 'Unknown',
                    pipelineStep: pipelineStep,
                    editor: p.profiles?.full_name || 'Unassigned',
                    dueDate: `${daysOfWeek[day]} —`,
                    dayOfWeek: day,
                    creativeContext: p.content_type || 'General',
                    targetSegment: p.topic || '—',
                    volumeCommitment: `${p.est_minutes_per_week ?? 0} MIN / WK`,
                    deliverySchedule: (p.frequency || 'weekly').toUpperCase(),
                    primaryObjective: p.primary_goal || '—',
                    ingestionPath: p.ingestion_method || 'Upload',
                    distributionStatus: p.distribution_status || '—',
                    targetChannels: p.dist_platforms || [],
                    addOns: { 
                        clipRush: p.rush_short_enabled || false, 
                        longFormRush: p.rush_long_enabled || false, 
                        seoCalendar: p.calendar_enabled || false 
                    },
                    minutesUsed: 0,
                    minutesTotal: p.est_minutes_per_week ?? 0,
                    clipsUsed: p.delivered_clips ?? 0,
                    clipsTotal: p.estimated_clips ?? 10,
                    turnaroundSla: p.turnaround_sla,
                    primaryOutcome: p.primary_outcome,
                    creativeControl: p.creative_control,
                    communicationPreference: p.communication_preference,
                    deliveryFormat: p.delivery_format,
                    autoAdaptFormats: p.auto_adapt_formats,
                    includedRevisions: p.included_revisions,
                    requestKickoffCall: p.request_kickoff_call
                };
            });

            setProjects(mappedProjects);
        } catch (error: any) {
            toast({ title: "Failed to fetch pipeline", description: error.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    const getProjectsForDay = (dayIndex: number) => {
        return projects.filter(p => p.dayOfWeek === dayIndex);
    };

    const getWeekDates = () => {
        const today = new Date();
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - today.getDay() + (weekOffset * 7));

        return daysOfWeek.map((day, i) => {
            const date = new Date(startOfWeek);
            date.setDate(startOfWeek.getDate() + i);
            return {
                day,
                date: date.getDate(),
                isToday: date.toDateString() === today.toDateString()
            };
        });
    };

    const weekDates = getWeekDates();
    // Pipeline step is 1-indexed, so currentStageIndex = pipelineStep - 1 for 0-based array indexing
    const currentStageIndex = selectedProject ? selectedProject.pipelineStep - 1 : -1;

    if (loading && projects.length === 0) {
        return <div className="h-64 flex items-center justify-center font-brand">Initializing Operation Pipeline...</div>;
    }

    return (
        <div className="flex gap-6 h-[800px]">
            {/* Main Calendar */}
            <div className="flex-1 border-[3px] border-black bg-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] flex flex-col">
                {/* Header */}
                <div className="border-b-[3px] border-black px-4 py-3 flex items-center justify-between bg-black text-white">
                    <h3 className="text-[10px] font-black uppercase tracking-[0.2em]">Operational Pipeline</h3>
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1">
                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0 hover:bg-white/20 text-white" onClick={() => setWeekOffset(prev => prev - 1)}>
                                <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <span className="text-[10px] font-black uppercase tracking-widest min-w-[80px] text-center">
                                {weekOffset === 0 ? "THIS WEEK" : weekOffset > 0 ? `W+${weekOffset}` : `W${weekOffset}`}
                            </span>
                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0 hover:bg-white/20 text-white" onClick={() => setWeekOffset(prev => prev + 1)}>
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Stage Legend - 7-step pipeline */}
                <div className="border-b-[3px] border-black px-4 py-2 flex items-center gap-4 overflow-x-auto no-scrollbar bg-gray-50">
                    {pipelineStepNumbers.map((stepNum) => {
                        const config = stageConfig[stepNum];
                        return (
                            <div key={stepNum} className="flex items-center gap-1.5 flex-shrink-0">
                                <div className={`h-2.5 w-2.5 rounded-none border border-black ${config.bgColor}`} />
                                <span className="text-[8px] font-black uppercase tracking-tighter text-gray-500">{stepNum}. {config.label.split(' ')[0]}</span>
                            </div>
                        );
                    })}
                </div>

                {/* Calendar Grid */}
                <div className="flex-1 overflow-auto bg-white">
                    <div className="grid grid-cols-7 min-h-full">
                        {/* Day Headers */}
                        {weekDates.map((dateInfo, i) => (
                            <div
                                key={i}
                                className={cn(
                                    "border-b-[3px] border-r-[3px] border-black px-2 py-3 text-center transition-colors",
                                    dateInfo.isToday ? 'bg-primary/10' : 'bg-white',
                                    i === 6 && 'border-r-0'
                                )}
                            >
                                <p className="text-[9px] font-black uppercase tracking-widest text-gray-400">{dateInfo.day}</p>
                                <p className={cn(
                                    "text-2xl font-brand font-black mt-1",
                                    dateInfo.isToday ? 'text-primary' : 'text-black'
                                )}>
                                    {dateInfo.date}
                                </p>
                            </div>
                        ))}

                        {/* Day Columns */}
                        {daysOfWeek.map((_, dayIndex) => (
                            <div
                                key={dayIndex}
                                className={cn(
                                    "border-r-[3px] border-black min-h-[400px] p-2 transition-colors",
                                    weekDates[dayIndex]?.isToday ? 'bg-primary/5' : 'bg-white',
                                    dayIndex === 6 && 'border-r-0'
                                )}
                            >
                                <div className="space-y-3">
                                    {getProjectsForDay(dayIndex).map(project => {
                                        const config = stageConfig[project.pipelineStep];
                                        return (
                                            <div
                                                key={project.id}
                                                onClick={() => setSelectedProject(project)}
                                                className={cn(
                                                    "cursor-pointer border-[2px] border-black p-2 transition-all hover:translate-x-[-1px] hover:translate-y-[-1px]",
                                                    selectedProject?.id === project.id ? 'bg-black text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]' : 'bg-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]'
                                                )}
                                                style={{
                                                    borderLeftWidth: '6px',
                                                    borderLeftColor: config.bgColor.replace('bg-[', '').replace(']', '')
                                                }}
                                            >
                                                <div className="flex items-start gap-1">
                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-[10px] font-black uppercase tracking-tight truncate leading-tight">{project.name}</p>
                                                        <p className="text-[9px] font-bold opacity-60 truncate mt-1">{project.customer}</p>
                                                        <div className="flex items-center gap-1 mt-2">
                                                            <User className="h-2.5 w-2.5 opacity-40" />
                                                            <span className="text-[8px] font-black uppercase truncate opacity-40">{project.editor.split(' ')[0]}</span>
                                                        </div>
                                                    </div>
                                                    <GripVertical className="h-3 w-3 opacity-20 mt-0.5 flex-shrink-0" />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Project Detail Panel (Sidebar) */}
            <div className={cn(
                "w-[340px] border-[3px] border-black bg-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] overflow-hidden transition-all duration-300",
                !selectedProject && "opacity-50 pointer-events-none"
            )}>
                {selectedProject ? (
                    <div className="h-full flex flex-col">
                        {/* Header */}
                        <div className="border-b-[3px] border-black px-4 py-3 flex items-center justify-between bg-black text-white">
                            <span className="text-[10px] font-black uppercase tracking-[0.2em]">Project Detail</span>
                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0 hover:bg-white/20 text-white" onClick={() => setSelectedProject(null)}>
                                <X className="h-4 w-4" />
                            </Button>
                        </div>

                        <div className="flex-1 overflow-y-auto">
                            {/* Stats Bar */}
                            <div className="px-4 py-3 border-b-[2px] border-black border-dashed flex justify-between bg-gray-50">
                                <div>
                                    <p className="text-[9px] font-black text-gray-400 uppercase">MINUTES</p>
                                    <p className="text-sm font-brand font-black">{selectedProject.minutesUsed} / {selectedProject.minutesTotal}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-[9px] font-black text-gray-400 uppercase">CLIPS</p>
                                    <p className="text-sm font-brand font-black">{selectedProject.clipsUsed} / {selectedProject.clipsTotal}</p>
                                </div>
                            </div>

                            {/* Title Section */}
                            <div className="px-4 py-4 border-b-[3px] border-black">
                                <div className="flex items-start justify-between">
                                    <h2 className="text-2xl font-brand font-black italic uppercase leading-none">{selectedProject.name}</h2>
                                    {selectedProject.requestKickoffCall && (
                                        <Phone className="w-4 h-4 text-amber-500" />
                                    )}
                                </div>
                                <div className="flex flex-wrap items-center gap-2 mt-3">
                                    <span className="text-[9px] px-2 py-0.5 bg-black text-white font-black tracking-widest uppercase">
                                        {stageConfig[selectedProject.pipelineStep].label}
                                    </span>
                                    {/* SLA Badge */}
                                    {selectedProject.turnaroundSla && selectedProject.turnaroundSla !== '3_5_days' && (
                                        <span className={cn(
                                            "text-[9px] px-2 py-0.5 font-black tracking-widest uppercase flex items-center gap-1",
                                            SLA_DISPLAY[selectedProject.turnaroundSla].className
                                        )}>
                                            <Clock className="w-2.5 h-2.5" />
                                            {SLA_DISPLAY[selectedProject.turnaroundSla].label}
                                        </span>
                                    )}
                                    {/* Outcome Badge */}
                                    {selectedProject.primaryOutcome && (() => {
                                        const Icon = OUTCOME_ICONS[selectedProject.primaryOutcome];
                                        return (
                                            <span className="text-[9px] px-2 py-0.5 bg-blue-100 text-blue-700 font-black tracking-widest uppercase flex items-center gap-1">
                                                <Icon className="w-2.5 h-2.5" />
                                                {selectedProject.primaryOutcome}
                                            </span>
                                        );
                                    })()}
                                    <span className="text-[10px] font-bold text-gray-400">/</span>
                                    <span className="text-[10px] font-black uppercase tracking-tight text-gray-500">{selectedProject.customer}</span>
                                </div>
                            </div>

                            {/* Project Brief Summary */}
                            <div className="p-4 border-b-[3px] border-black bg-gray-50">
                                <div className="flex items-center gap-2 mb-3">
                                    <FileText className="h-4 w-4 text-gray-400" />
                                    <span className="text-[10px] font-black uppercase tracking-[0.1em]">Project Brief</span>
                                </div>
                                <div className="space-y-2">
                                    {/* Creative Control */}
                                    <div className="flex items-center justify-between">
                                        <span className="text-[9px] uppercase text-gray-400 flex items-center gap-1">
                                            <Palette className="w-3 h-3" /> Creative
                                        </span>
                                        <span className={cn(
                                            "text-[9px] font-black uppercase px-2 py-0.5",
                                            selectedProject.creativeControl === 'brand_strict' && "bg-gray-200 text-gray-700",
                                            selectedProject.creativeControl === 'balanced' && "bg-blue-100 text-blue-700",
                                            selectedProject.creativeControl === 'creative_freedom' && "bg-green-100 text-green-700",
                                            selectedProject.creativeControl === 'experimental' && "bg-purple-100 text-purple-700",
                                            !selectedProject.creativeControl && "bg-blue-100 text-blue-700"
                                        )}>
                                            {selectedProject.creativeControl ? CREATIVE_DISPLAY[selectedProject.creativeControl] : 'Balanced'}
                                        </span>
                                    </div>
                                    {/* Revisions */}
                                    <div className="flex items-center justify-between">
                                        <span className="text-[9px] uppercase text-gray-400 flex items-center gap-1">
                                            <RefreshCw className="w-3 h-3" /> Revisions
                                        </span>
                                        <span className="text-[9px] font-black">
                                            {selectedProject.includedRevisions ?? 1} included
                                        </span>
                                    </div>
                                    {/* Communication */}
                                    <div className="flex items-center justify-between">
                                        <span className="text-[9px] uppercase text-gray-400 flex items-center gap-1">
                                            <MessageCircle className="w-3 h-3" /> Comms
                                        </span>
                                        <span className="text-[9px] font-bold text-gray-600">
                                            {selectedProject.communicationPreference ? COMM_DISPLAY[selectedProject.communicationPreference] : 'Only if blocked'}
                                        </span>
                                    </div>
                                    {/* Format */}
                                    <div className="flex items-center justify-between">
                                        <span className="text-[9px] uppercase text-gray-400 flex items-center gap-1">
                                            <Monitor className="w-3 h-3" /> Format
                                        </span>
                                        <span className="text-[9px] font-bold text-gray-600">
                                            {selectedProject.autoAdaptFormats ? 'Auto-Adapt' : (selectedProject.deliveryFormat?.replace('_', ' ') || 'TBD')}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Context Grid */}
                            <div className="p-4 border-b-[3px] border-black">
                                <div className="border-[2px] border-black p-4 bg-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                                    <div className="grid grid-cols-2 gap-x-4 gap-y-6">
                                        <div>
                                            <p className="text-[8px] font-black uppercase tracking-wide text-gray-400 mb-1">CREATIVE CONTEXT</p>
                                            <p className="text-xs font-black italic text-black uppercase">{selectedProject.creativeContext}</p>
                                            <p className="text-[8px] font-black uppercase text-primary mt-1 border-t border-primary/20 pt-1">
                                                SEGMENT: {selectedProject.targetSegment}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-[8px] font-black uppercase tracking-wide text-gray-400 mb-1">VOLUME COMMIT</p>
                                            <p className="text-sm font-black text-black">{selectedProject.volumeCommitment}</p>
                                            <p className="text-[8px] font-bold text-gray-400 mt-1 uppercase">{selectedProject.deliverySchedule}</p>
                                        </div>
                                        <div>
                                            <p className="text-[8px] font-black uppercase tracking-wide text-gray-400 mb-1">PRIMARY GOAL</p>
                                            <p className="text-[10px] font-black uppercase text-black">{selectedProject.primaryObjective}</p>
                                        </div>
                                        <div>
                                            <p className="text-[8px] font-black uppercase tracking-wide text-gray-400 mb-1">INGESTION</p>
                                            <p className="text-[10px] font-black uppercase text-black">{selectedProject.ingestionPath}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Managed Distribution */}
                            <div className="p-4 border-b-[3px] border-black">
                                <div className="bg-black text-white p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                                    <div className="flex items-center gap-2 mb-4">
                                        <Share2 className="h-4 w-4 text-[#10b981]" />
                                        <span className="text-[10px] font-black uppercase tracking-[0.15em]">Distribution Engine</span>
                                    </div>
                                    <div className="flex items-center justify-between mb-4 border-b border-white/20 pb-2">
                                        <span className="text-[9px] uppercase tracking-wide opacity-60">Status</span>
                                        <span className={cn(
                                            "text-[10px] font-black uppercase",
                                            selectedProject.distributionStatus === 'MANAGED' ? 'text-[#10b981]' : 'text-amber-400'
                                        )}>
                                            {selectedProject.distributionStatus}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-[9px] uppercase tracking-wide opacity-60">Target Channels</span>
                                        <div className="flex flex-wrap gap-1.5 mt-2">
                                            {selectedProject.targetChannels?.map((channel, i) => (
                                                <span key={i} className="text-[8px] font-black px-2 py-0.5 border border-white/30 bg-white/10 uppercase">
                                                    {channel}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Add-ons */}
                            <div className="p-4 border-b-[3px] border-black">
                                <div className="border-[2px] border-black p-4 bg-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                                    <div className="flex items-center gap-2 mb-4">
                                        <Zap className="h-4 w-4 text-amber-500" />
                                        <span className="text-[10px] font-black uppercase tracking-[0.1em]">Protocol Add-ons</span>
                                    </div>
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[10px] font-black uppercase opacity-60">24H Clip Rush</span>
                                            <Switch checked={selectedProject.addOns?.clipRush} disabled />
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-[10px] font-black uppercase opacity-60">Long-Form Rush</span>
                                            <Switch checked={selectedProject.addOns?.longFormRush} disabled />
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-[10px] font-black uppercase opacity-60">SEO Calendar</span>
                                            <Switch checked={selectedProject.addOns?.seoCalendar} disabled />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Recent Timeline */}
                            <div className="p-4">
                                <p className="text-[8px] font-black uppercase tracking-wide text-gray-400 mb-2">OPERATIONAL FLOW</p>
                                <div className="border-[2px] border-black p-4 bg-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                                    <div className="space-y-6">
                                        {pipelineStepNumbers.map((stepNum, index) => {
                                            const config = stageConfig[stepNum];
                                            const isComplete = index < currentStageIndex;
                                            const isCurrent = index === currentStageIndex;
                                            const isPending = index > currentStageIndex;

                                            return (
                                                <div key={stepNum} className="flex items-start gap-3">
                                                    <div className="flex flex-col items-center">
                                                        <div className={cn(
                                                            "h-6 w-6 border-2 border-black flex items-center justify-center transition-colors",
                                                            isComplete ? 'bg-[#10b981]' : isCurrent ? 'bg-primary' : 'bg-gray-100'
                                                        )}>
                                                            {isComplete ? (
                                                                <CheckCircle2 className="h-3.5 w-3.5 text-white" />
                                                            ) : isCurrent ? (
                                                                <Clock className="h-3.5 w-3.5 text-white" />
                                                            ) : (
                                                                <div className="h-2 w-2 bg-gray-300" />
                                                            )}
                                                        </div>
                                                        {index < pipelineStepNumbers.length - 1 && (
                                                            <div className={cn(
                                                                "w-[2px] h-6",
                                                                isComplete ? 'bg-[#10b981]' : 'bg-black'
                                                            )} />
                                                        )}
                                                    </div>
                                                    <div className={cn("transition-opacity", isPending ? 'opacity-30' : 'opacity-100')}>
                                                        <p className={cn(
                                                            "text-[10px] font-black uppercase leading-none",
                                                            isCurrent ? 'text-black underline' : 'text-gray-500'
                                                        )}>
                                                            {config.label}
                                                        </p>
                                                        {(isComplete || isCurrent) && (
                                                            <p className="text-[9px] font-bold text-gray-400 mt-1">
                                                                {selectedProject.dueDate}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="border-t-[3px] border-black px-4 py-3 bg-gray-50 flex items-center gap-2">
                            <Info className="h-3.5 w-3.5 text-gray-400" />
                            <span className="text-[8px] font-black uppercase tracking-widest text-gray-400">SECURE PROJECT METADATA ENCRYPTED</span>
                        </div>
                    </div>
                ) : (
                    <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-gray-50">
                        <div className="h-16 w-16 border-[3px] border-black bg-white flex items-center justify-center mb-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                            <FolderKanban className="h-8 w-8 text-gray-300" />
                        </div>
                        <h4 className="text-xs font-black uppercase tracking-[0.2em] text-black">Awaiting Project Selection</h4>
                        <p className="text-[10px] font-bold text-gray-400 mt-2 max-w-[200px] leading-relaxed">
                            Select any project from the calendar pulse to inspect production blueprints.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
