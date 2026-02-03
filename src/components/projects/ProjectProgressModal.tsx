
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Project, ProjectAssignment, ProjectChecklist, ProjectBlocker, ProjectActivityLog, TurnaroundSLA, PrimaryOutcome, CreativeControlLevel, CommunicationPreference, DeliveryFormat } from "@/lib/types";
import { CheckCircle2, Clock, Bell, X, Loader2, Play, Video, Download, ExternalLink, UserPlus, Mail, AlertCircle, ShieldAlert, Flag, Activity, CheckSquare, MessageSquare, Save, Trophy, FileText, Palette, RefreshCw, Phone, TrendingUp, Target, Users, Megaphone, Zap, DollarSign, Monitor, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { saveProject } from "@/lib/projectsStoreSupabase";
import { listEditors } from "@/lib/profile";
import { Profile } from "@/integrations/supabase/mappers";
import { useToast } from "@/hooks/use-toast";
import { AddPersonnelModal } from "../admin/AddPersonnelModal";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "../ui/input";
import { MediaDeliverable, ProtocolDefinition, ProtocolRequirementResponse } from "@/lib/types";
import { format, addDays, parseISO } from "date-fns";
import { ProtocolRequirementsForm, isProtocolComplete } from "./ProtocolRequirementsForm";
import { listProtocolDefinitions, getProtocolResponse, upsertProtocolResponse } from "@/lib/protocolSupabase";
import { PIPELINE_STEPS, TOTAL_PIPELINE_STEPS, FALLBACK_PROTOCOL_DEFINITIONS, isPipelineComplete, getPipelineLabel } from "@/lib/pipelineConstants";

interface ProjectProgressModalProps {
    project: Project | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onRefresh?: () => void;
}

// Use shared fallback protocols from pipelineConstants
const FALLBACK_PROTOCOLS: ProtocolDefinition[] = FALLBACK_PROTOCOL_DEFINITIONS as ProtocolDefinition[];

// Config maps for brief display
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

export function ProjectProgressModal({ project, open, onOpenChange, onRefresh }: ProjectProgressModalProps) {
    const [isUpdating, setIsUpdating] = useState(false);
    const [editors, setEditors] = useState<Profile[]>([]);
    const [loadingEditors, setLoadingEditors] = useState(false);
    const [showAddEditor, setShowAddEditor] = useState(false);
    const [activeTab, setActiveTab] = useState<'details' | 'logs' | 'notes' | 'brief'>('details');
    const [noteContent, setNoteContent] = useState("");
    const [savingNote, setSavingNote] = useState(false);

    // Command Center State
    const [assignments, setAssignments] = useState<ProjectAssignment[]>([]);
    const [checklists, setChecklists] = useState<ProjectChecklist[]>([]);
    const [blockers, setBlockers] = useState<ProjectBlocker[]>([]);
    const [logs, setLogs] = useState<ProjectActivityLog[]>([]);
    const [loadingData, setLoadingData] = useState(false);

    const [deliverables, setDeliverables] = useState<MediaDeliverable[]>([]);
    const [estimateClips, setEstimateClips] = useState(project?.estimatedClips || 0);

    // Protocol definitions and current step response (dynamic forms)
    const [protocols, setProtocols] = useState<ProtocolDefinition[]>([]);
    const [protocolResponse, setProtocolResponse] = useState<ProtocolRequirementResponse | null>(null);
    const [viewStep, setViewStep] = useState<number>(1);

    // Sync viewStep with project's actual step when opened
    useEffect(() => {
        if (open && project) {
            setViewStep(project.pipelineStep ?? 1);
        }
    }, [open, project]);

    // Fetch protocol response when viewStep changes
    useEffect(() => {
        if (open && project && viewStep) {
            fetchProtocolData(viewStep);
        }
    }, [viewStep, open, project]);

    const fetchProtocolData = async (stepId: number) => {
        try {
            const response = await getProtocolResponse(project!.id, stepId);
            setProtocolResponse(response ?? null);
        } catch (error) {
            console.error("Error fetching protocol data:", error);
            setProtocolResponse(null);
        }
    };

    // Campaign complete celebration (when advancing to step 5)
    const [showCampaignComplete, setShowCampaignComplete] = useState(false);

    const { toast } = useToast();

    useEffect(() => {
        if (!open) setShowCampaignComplete(false);
    }, [open]);

    // When opening a project that's at the final step (completed), show campaign complete
    useEffect(() => {
        if (open && project && isPipelineComplete(project.pipelineStep ?? 1)) {
            setShowCampaignComplete(true);
        }
    }, [open, project?.id, project?.pipelineStep]);

    useEffect(() => {
        if (open && project) {
            fetchEditors();
            fetchCommandCenterData();
        }
    }, [open, project]);

    const fetchEditors = async () => {
        setLoadingEditors(true);
        try {
            const list = await listEditors();
            setEditors(list);
        } catch (err) {
            console.error("Failed to fetch editors", err);
        } finally {
            setLoadingEditors(false);
        }
    };

    const fetchCommandCenterData = async () => {
        if (!project) return;
        setLoadingData(true);
        try {
            const currentStep = project.pipelineStep ?? 1;
            const [assRes, checkRes, blockRes, logRes, mediaRes] = await Promise.all([
                (supabase as any).from('project_assignments').select('*').eq('project_id', project.id),
                (supabase as any).from('project_checklists').select('*').eq('project_id', project.id),
                (supabase as any).from('project_blockers').select('*').eq('project_id', project.id).is('resolved_at', null),
                (supabase as any).from('project_activity_logs').select('*').eq('project_id', project.id).order('created_at', { ascending: false }),
                supabase.from('media_deliverables').select('*').eq('project_id', project.id),
            ]);

            if (assRes.data) setAssignments(assRes.data as any);
            if (checkRes.data) setChecklists(checkRes.data as any);
            if (blockRes.data) setBlockers(blockRes.data as any);
            if (logRes.data) setLogs(logRes.data as any);
            if (mediaRes.data) setDeliverables(mediaRes.data as any);

            try {
                const protocolsList = await listProtocolDefinitions();
                if (protocolsList.length > 0) {
                    setProtocols(protocolsList);
                } else {
                    console.warn("Using fallback protocols (DB empty)");
                    setProtocols(FALLBACK_PROTOCOLS);
                }
            } catch (protocolErr) {
                console.warn("Protocol definitions not loaded, using fallback", protocolErr);
                setProtocols(FALLBACK_PROTOCOLS);
            }

            const noteRes = await (supabase as any).from('project_notes').select('*').eq('project_id', project.id).eq('note_type', 'internal').single();
            if (noteRes.data) setNoteContent(noteRes.data.content || "");
        } catch (err) {
            console.error("Failed to fetch command center data", err);
        } finally {
            setLoadingData(false);
        }
    };

    const handleAssignEditor = async (editorId: string) => {
        if (!project) return;
        const editor = editors.find(e => e.id === editorId);
        if (!editor) {
            toast({ title: "Editor not found", description: "Please refresh and try again.", variant: "destructive" });
            return;
        }

        const editorName = editor.displayName || editor.fullName || editor.email || 'Editor';
        const shouldNotifyClient = window.confirm(
            `Assign ${editorName} to this project?\n\nPress OK to Assign & Notify Client.\nPress Cancel to Abort Assignment.`
        );

        if (!shouldNotifyClient) return;

        setIsUpdating(true);
        try {
            // Try using RPC function first (more reliable)
            const { data: rpcResult, error: rpcError } = await (supabase as any).rpc('assign_editor_to_project', {
                p_project_id: project.id,
                p_editor_id: editor.id
            });

            if (rpcError) {
                console.warn('RPC assign failed, falling back to direct update:', rpcError);
                
                // Fallback: Update Project Core directly
                await saveProject({
                    ...project,
                    editorId: editor.id,
                    assignedEditorName: editor.fullName || editor.displayName || "Unknown"
                }, project.accountId);

                // Create/Update Assignment Record
                const { error } = await (supabase as any).from('project_assignments').upsert({
                    project_id: project.id,
                    role: 'editor',
                    user_id: editor.id,
                    assigned_at: new Date().toISOString(),
                    acknowledged: false
                }, { onConflict: 'project_id, role' });

                if (error) throw error;
            } else if (rpcResult && !(rpcResult as any).success) {
                throw new Error((rpcResult as any).error || 'Assignment failed');
            }

            // Notify clients (in-app + email via outbox)
            try {
                await supabase.functions.invoke('notify', {
                    body: {
                        account_id: project.accountId,
                        event_type: 'editor_assigned',
                        title: 'Editor assigned',
                        body: `An editor was assigned to your project: ${editor.displayName || editor.fullName || 'Editor'}.`,
                        data: {
                            projectId: project.id,
                            projectName: project.name,
                            editorName: editor.displayName || editor.fullName || null,
                        },
                        recipient_scope: 'clients',
                        channels: ['in_app', 'email'],
                    }
                });
                toast({ title: "Specialist Assigned", description: "Client notified." });
            } catch (notifyErr) {
                console.error("Failed to notify client", notifyErr);
                toast({ title: "Specialist Assigned", description: "Warning: Client notification failed.", variant: "destructive" });
            }

            onRefresh?.();
            fetchCommandCenterData();
        } catch (err: any) {
            toast({ title: "Assignment Failed", description: err.message, variant: "destructive" });
        } finally {
            setIsUpdating(false);
        }
    };

    const handleChecklistToggle = async (stepId: number, itemKey: string, isChecked: boolean) => {
        if (!project) return;

        // Optimistic Update
        const newChecklists = [...checklists];
        const existingIdx = newChecklists.findIndex(c => c.stepId === stepId && c.itemKey === itemKey);

        if (existingIdx >= 0) {
            newChecklists[existingIdx] = { ...newChecklists[existingIdx], isChecked };
        } else {
            newChecklists.push({ id: 'opt', projectId: project.id, stepId, itemKey, isChecked } as any);
        }
        setChecklists(newChecklists);

        try {
            const { error } = await (supabase as any).from('project_checklists').upsert({
                project_id: project.id,
                step_id: stepId,
                item_key: itemKey,
                is_checked: isChecked,
                checked_at: new Date().toISOString()
            }, { onConflict: 'project_id, step_id, item_key' });

            if (error) throw error;
        } catch (err) {
            console.error("Failed to toggle item", err);
            // Revert on fail would go here
        }
    };

    const toggleRush = async () => {
        if (!project) return;
        const newPriority = project.priority === 'rush' ? 'normal' : 'rush';
        try {
            // 1) Update project priority
            const updated = await saveProject({ ...project, priority: newPriority }, project.accountId);

            // 2) Notify clients (rush on/off) via unified notify()
            try {
                await supabase.functions.invoke('notify', {
                    body: {
                        account_id: project.accountId,
                        event_type: 'project_priority',
                        title: newPriority === 'rush' ? 'Rush activated' : 'Rush removed',
                        body: newPriority === 'rush'
                            ? `Project "${project.name}" is now marked as Rush.`
                            : `Project "${project.name}" is back to Normal priority.`,
                        data: { projectId: project.id, projectName: project.name, priority: newPriority },
                        recipient_scope: 'clients',
                        channels: ['in_app', 'email'],
                    }
                });
            } catch (notifyErr) {
                console.error("Rush notification error", notifyErr);
            }

            toast({
                title: "Priority Updated",
                description: `Project is now ${newPriority.toUpperCase()}`,
            });
            onRefresh?.();
        } catch (err) {
            console.error("Failed to toggle rush priority", err);
            toast({ title: "Failed to update priority", variant: "destructive" });
        }
    }

    const toggleBlock = async () => {
        if (!project) return;

        // If currently blocked, unblock
        if (project.healthStatus === 'blocked') {
            try {
                await saveProject({ ...project, healthStatus: 'on_track' }, project.accountId);
                // Resolve active blockers
                await (supabase as any).from('project_blockers')
                    .update({ resolved_at: new Date().toISOString() })
                    .eq('project_id', project.id)
                    .is('resolved_at', null);

                toast({ title: "Project Unblocked", description: "Health status reset to On Track." });
                onRefresh?.();
                fetchCommandCenterData();
            } catch (err) {
                toast({ title: "Failed to unblock", variant: "destructive" });
            }
            return;
        }

        // To Block: Simple prompt for now (UI enhancement later: dedicated modal)
        const reason = window.prompt("Reason for blocking this project:");
        if (!reason) return;

        try {
            await saveProject({ ...project, healthStatus: 'blocked' }, project.accountId);
            const { data: userData } = await supabase.auth.getUser();

            // Create Blocker record
            await (supabase as any).from('project_blockers').insert({
                project_id: project.id,
                step_id: project.pipelineStep || 1,
                reason: reason,
                blocked_by: userData.user?.id
            });

            toast({ title: "Project Blocked", description: "Health status set to Blocked." });
            onRefresh?.();
            fetchCommandCenterData();
        } catch (err) {
            toast({ title: "Failed to block", variant: "destructive" });
        }
    }

    const handleNotify = async () => {
        if (!project) return;
        const confirmNudge = window.confirm(`Send nudge notification to ${project.assignedEditorName || 'assigned editor'}?`);
        if (!confirmNudge) return;

        try {
            await supabase.functions.invoke('notify', {
                body: {
                    account_id: project.accountId,
                    event_type: 'manual_nudge',
                    title: 'Action required',
                    body: `Action required on project "${project.name}".`,
                    data: { projectId: project.id, projectName: project.name },
                    recipient_profile_ids: project.editorId ? [project.editorId] : [],
                    recipient_scope: 'all_profiles',
                    channels: ['in_app', 'email'],
                }
            });
            toast({ title: "Notification Sent", description: "Nudge queued." });
        } catch (err) {
            console.error("Notify failed", err);
            toast({ title: "Failed to dispatch", variant: "destructive" });
        }
    };

    const handleAdvanceStep = async () => {
        if (!project) return;
        const currentStep = project.pipelineStep || 1;
        if (currentStep >= TOTAL_PIPELINE_STEPS) return;

        setIsUpdating(true);
        try {
            const result = await saveProject({
                ...project,
                pipelineStep: currentStep + 1
            }, project.accountId);

            if (!result) throw new Error("Failed to save project state to database");

            // Log it
            const { data: userData } = await supabase.auth.getUser();
            const { error: logError } = await (supabase as any).from('project_activity_logs').insert({
                project_id: project.id,
                actor_id: userData.user?.id,
                action_type: 'status_change',
                description: `Project advanced to Step ${currentStep + 1}`
            });

            if (logError) {
                console.error("Log error:", logError);
                // Don't block main success if logging fails, but warn
            }

            // Notify clients: pipeline stage update (in_app + email)
            const newStep = currentStep + 1;
            const stepLabel = getPipelineLabel(newStep);
            const nextStepLabel = newStep < TOTAL_PIPELINE_STEPS ? getPipelineLabel(newStep + 1) : null;
            try {
                await supabase.functions.invoke('notify', {
                    body: {
                        account_id: project.accountId,
                        event_type: 'project_stage',
                        title: `Pipeline update: ${stepLabel}`,
                        body: `Project "${project.name}" is now at ${stepLabel}.${nextStepLabel ? ` Next: ${nextStepLabel}.` : ''} Updated at ${format(new Date(), 'PPp')}.`,
                        data: {
                            projectId: project.id,
                            projectName: project.name,
                            pipelineStep: newStep,
                            stepLabel,
                            nextStepLabel: nextStepLabel ?? undefined,
                        },
                        recipient_scope: 'clients',
                        channels: ['in_app', 'email'],
                    },
                });
            } catch (notifyErr) {
                console.warn('Pipeline stage notify failed (non-blocking):', notifyErr);
            }

            toast({ title: "Protocol Advanced", description: `Advanced to Step ${currentStep + 1}` });
            // Show celebration when advancing to final step
            if (currentStep + 1 === TOTAL_PIPELINE_STEPS) setShowCampaignComplete(true);
            onRefresh?.();
        } catch (err: any) {
            console.error("Advance error:", err);
            toast({
                title: "Advance Failed",
                description: err.message || "Unknown error occurred",
                variant: "destructive"
            });
        } finally {
            setIsUpdating(false);
        }
    };

    const handleSaveNote = async () => {
        if (!project) return;
        setSavingNote(true);
        try {
            const { data: userData } = await supabase.auth.getUser();
            const { error } = await (supabase as any).from('project_notes').upsert({
                project_id: project.id,
                note_type: 'internal',
                content: noteContent,
                updated_by: userData.user?.id,
                updated_at: new Date().toISOString()
            }, { onConflict: 'project_id, note_type' });

            if (error) throw error;
            toast({ title: "Notes Saved", description: "Internal project notes updated." });
        } catch (err: any) {
            toast({ title: "Failed to save notes", description: err.message, variant: "destructive" });
        } finally {
            setSavingNote(false);
        }
    };

    const handleSaveProtocolResponse = async (payload: Record<string, unknown>) => {
        if (!project) return;
        const step = project.pipelineStep ?? 1;
        const updated = await upsertProtocolResponse(project.id, step, payload);
        if (updated) setProtocolResponse(updated);
    };

    if (!project) return null;

    // Use canonical 7-step pipeline from shared constants
    const pipelineSteps = PIPELINE_STEPS.map(step => ({
        id: step.id,
        label: step.name,
        owner: step.owner,
        checks: getDefaultChecksForStep(step.id),
    }));

    // Default checklist items for legacy fallback display
    function getDefaultChecksForStep(stepId: number): string[] {
        switch (stepId) {
            case 1: return ['Content Submitted', 'Source Available', 'Brief Provided'];
            case 2: return ['Source Organized', 'Minutes Logged', 'Brief Reviewed'];
            case 3: return ['Clips Selected', 'Captions Applied', 'Draft Uploaded'];
            case 4: return ['All Clips Rendered', 'Ready for QC'];
            case 5: return ['Audio/Video Sync', 'Branding Check', 'Captions Accuracy'];
            case 6: return ['Final Export', 'Client Notification', 'Drive Link Sent'];
            case 7: return ['Scheduled', 'Posted', 'Analytics Reviewed'];
            default: return [];
        }
    }

    const currentStep = project.pipelineStep || 1;
    const currentStepDef = pipelineSteps[currentStep - 1];
    const currentProtocol = protocols.find((p) => p.stepId === currentStep);

    // View variables (for rendering the selected step)
    const viewStepDef = pipelineSteps[(viewStep || 1) - 1];
    const viewProtocol = protocols.find((p) => p.stepId === viewStep);

    // Check if we are viewing the active step
    const isViewingActive = viewStep === currentStep;

    const canAdvance = currentProtocol
        ? isProtocolComplete(currentProtocol, protocolResponse, {
            projectDriveLink: project.driveLink,
            deliverablesCount: deliverables.length,
        })
        : true;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="fixed left-[50%] top-[50%] z-50 max-w-4xl w-full p-0 rounded-none border-none shadow-[0_20px_50px_rgba(0,0,0,0.15)] overflow-hidden font-helvetica flex flex-col h-[90vh] translate-x-[-50%] translate-y-[-50%]">

                {/* Campaign complete overlay (when user advances to step 5) */}
                {showCampaignComplete && (
                    <div
                        className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-300"
                        onClick={() => setShowCampaignComplete(false)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => e.key === 'Enter' && setShowCampaignComplete(false)}
                        aria-label="Dismiss campaign complete"
                    >
                        {/* Confetti burst — dots in a circle, pop in and fade */}
                        <div className="absolute inset-0 overflow-hidden pointer-events-none">
                            {[...Array(24)].map((_, i) => (
                                <div
                                    key={i}
                                    className="absolute left-1/2 top-1/2 w-2 h-2 -translate-x-1/2 -translate-y-1/2"
                                    style={{
                                        transform: `translate(-50%, -50%) rotate(${i * 15}deg) translateY(-90px)`,
                                    }}
                                >
                                    <div
                                        className="w-full h-full rounded-sm animate-campaign-confetti"
                                        style={{
                                            backgroundColor: ['#10b981', '#6366f1', '#f59e0b', '#ec4899', '#8b5cf6', '#fff'][i % 6],
                                            animationDelay: `${i * 0.035}s`,
                                        }}
                                    />
                                </div>
                            ))}
                        </div>
                        <div className="relative text-center px-8 py-12 bg-white border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] animate-in zoom-in-95 fade-in duration-500">
                            <div className="flex justify-center mb-4">
                                <div className="rounded-full bg-emerald-500 p-4 animate-in zoom-in duration-700 delay-150">
                                    <Trophy className="w-16 h-16 text-white" />
                                </div>
                            </div>
                            <h3 className="text-3xl font-black uppercase italic tracking-tight text-black mb-2">
                                Campaign complete
                            </h3>
                            <p className="text-sm font-bold uppercase tracking-widest text-gray-500 mb-6">
                                You’ve reached distribution. Nice work.
                            </p>
                            <Button
                                onClick={(e) => { e.stopPropagation(); setShowCampaignComplete(false); }}
                                className="rounded-none bg-black text-white font-black uppercase text-[10px] tracking-widest px-6 h-10 hover:bg-gray-800"
                            >
                                Continue
                            </Button>
                        </div>
                    </div>
                )}

                {/* A) HEADER */}
                <div className="bg-black text-white p-6 shrink-0 flex justify-between items-start">
                    <div className="space-y-1">
                        <div className="flex items-center gap-3">
                            <h2 className="text-3xl font-brand font-black uppercase tracking-tight italic">
                                {project.name}
                            </h2>
                            <Badge className={cn(
                                "rounded-none text-[9px] font-black uppercase tracking-widest border-2",
                                project.healthStatus === 'blocked' ? "bg-red-500 border-red-600" :
                                    project.healthStatus === 'at_risk' ? "bg-yellow-500 text-black border-yellow-600" :
                                        "bg-emerald-500 border-emerald-600"
                            )}>
                                {project.healthStatus?.replace('_', ' ') || 'ON TRACK'}
                            </Badge>
                            {project.priority === 'rush' && (
                                <Badge className="bg-purple-600 border-purple-400 rounded-none text-[9px] font-black uppercase animate-pulse">
                                    RUSH PRIORITY
                                </Badge>
                            )}
                        </div>
                        <p className="text-white/60 font-bold uppercase text-[10px] tracking-widest flex items-center gap-4">
                            <span>Client: {project.clientName || 'Unknown'}</span>
                            <span>•</span>
                            <span>Due: {project.slaDueDate ? format(parseISO(project.slaDueDate), 'MMM dd') : 'Auto (7 days)'}</span>
                            <span>•</span>
                            <span>Owner: {project.assignedEditorName || 'UNASSIGNED'}</span>
                        </p>
                    </div>
                    <button onClick={() => onOpenChange(false)} className="text-white/50 hover:text-white p-2">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* B) CONTROL STRIP */}
                <div className="bg-gray-100 border-b-2 border-black p-3 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-2">
                        <Select value={project.editorId || ""} onValueChange={handleAssignEditor} disabled={isUpdating || loadingEditors}>
                            <SelectTrigger className="w-[220px] h-9 border-2 border-black rounded-none font-bold text-[10px] uppercase tracking-widest bg-white">
                                <SelectValue placeholder={loadingEditors ? "Loading..." : "Assign Editor"} />
                            </SelectTrigger>
                            <SelectContent className="rounded-none border-2 border-black">
                                {editors.length === 0 ? (
                                    <div className="px-3 py-2 text-xs text-gray-500">No editors found</div>
                                ) : (
                                    editors.map(e => (
                                        <SelectItem key={e.id} value={e.id} className="font-bold text-xs uppercase">
                                            {e.displayName || e.fullName || e.email || 'Unknown'}
                                        </SelectItem>
                                    ))
                                )}
                            </SelectContent>
                        </Select>

                        <div className="h-6 w-[2px] bg-black/10 mx-2" />

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={toggleRush}
                            className={cn(
                                "rounded-none border-2 h-9 font-black uppercase text-[10px] tracking-widest",
                                project.priority === 'rush' ? "bg-purple-100 border-purple-500 text-purple-700" : "border-black hover:bg-black hover:text-white"
                            )}
                        >
                            <Flag className="w-3 h-3 mr-2" />
                            {project.priority === 'rush' ? 'Rush Active' : 'Set Rush'}
                        </Button>

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={toggleBlock}
                            className={cn(
                                "rounded-none border-2 h-9 font-black uppercase text-[10px] tracking-widest",
                                project.healthStatus === 'blocked' ? "bg-red-100 border-red-500 text-red-700" : "border-black hover:bg-black hover:text-white"
                            )}
                        >
                            <ShieldAlert className="w-3 h-3 mr-2" />
                            {project.healthStatus === 'blocked' ? 'Unblock' : 'Block'}
                        </Button>

                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setActiveTab('notes')}
                            className={cn("rounded-none text-[10px] font-black uppercase tracking-widest", activeTab === 'notes' && "bg-black text-white")}
                        >
                            <MessageSquare className="w-3 h-3 mr-2" /> Notes
                        </Button>

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleNotify}
                            className="rounded-none border-2 border-black h-9 font-black uppercase text-[10px] tracking-widest hover:bg-black hover:text-white"
                        >
                            <Mail className="w-3 h-3 mr-2" />
                            Notify
                        </Button>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setActiveTab('brief')}
                            className={cn("rounded-none text-[10px] font-black uppercase tracking-widest", activeTab === 'brief' && "bg-black text-white")}
                        >
                            <FileText className="w-3 h-3 mr-2" /> Brief
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setActiveTab('details')}
                            className={cn("rounded-none text-[10px] font-black uppercase tracking-widest", activeTab === 'details' && "bg-black text-white")}
                        >
                            <Activity className="w-3 h-3 mr-2" /> Command
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setActiveTab('logs')}
                            className={cn("rounded-none text-[10px] font-black uppercase tracking-widest", activeTab === 'logs' && "bg-black text-white")}
                        >
                            <MessageSquare className="w-3 h-3 mr-2" /> Logs
                        </Button>
                    </div>
                </div>

                {/* C) MAIN CONTENT AREA */}
                <div className="flex-1 overflow-y-auto bg-gray-50 p-8">
                    {activeTab === 'details' ? (
                        <div className="grid grid-cols-12 gap-8 max-w-6xl mx-auto">

                            {/* LEFT RAIL: Steps (protocols or fallback) */}
                            <div className="col-span-4 space-y-4">
                                <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-2">Protocol Sequence</h3>
                                <div className="space-y-2">
                                    {(protocols.length ? protocols.map(p => ({ id: p.stepId, name: p.name, owner: p.owner })) : pipelineSteps.map(s => ({ id: s.id, name: s.label, owner: s.owner }))).map((step: { id: number; name: string; owner: string }) => {
                                        const isPast = step.id < currentStep;
                                        const isCurrent = step.id === currentStep;
                                        const isSelected = step.id === viewStep;

                                        return (
                                            <div
                                                key={step.id}
                                                onClick={() => setViewStep(step.id)}
                                                className={cn(
                                                    "border-2 p-4 transition-all relative rounded-none cursor-pointer hover:bg-gray-50",
                                                    isSelected ? "bg-white border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] ring-1 ring-black" :
                                                        isPast ? "bg-gray-100 border-gray-300 text-gray-400" : "bg-white border-gray-200 opacity-50 hover:opacity-100"
                                                )}>
                                                <div className="flex justify-between items-center mb-1">
                                                    <span className="text-[10px] font-black uppercase tracking-widest">Step 0{step.id}</span>
                                                    {isPast && <CheckCircle2 className="w-4 h-4" />}
                                                    {isCurrent && <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />}
                                                </div>
                                                <div className="font-black uppercase text-lg italic">{step.name}</div>
                                                <div className="text-[9px] uppercase tracking-wider font-bold mt-2 flex items-center gap-2">
                                                    <span>Owner: {step.owner}</span>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>

                            {/* CENTER: Active Step Workspace */}
                            <div className="col-span-8 space-y-6">
                                <div className="bg-white border-2 border-black p-8 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
                                    <div className="flex justify-between items-start mb-6 border-b-2 border-black/5 pb-4">
                                        <div>
                                            <h3 className="text-2xl font-brand font-black uppercase italic tracking-tight">
                                                {(viewProtocol?.name ?? viewStepDef?.label)} Protocol
                                            </h3>
                                            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mt-1">
                                                Active Operator: {project.assignedEditorName || 'Unassigned'}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            {/* Show visual indicator if not viewing active step */}
                                            {!isViewingActive && (
                                                <div className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">
                                                    Viewing Step {viewStep}
                                                </div>
                                            )}
                                            <div className="text-[9px] font-black uppercase tracking-widest text-gray-400">Target</div>
                                            <div className="font-bold">Today</div>
                                        </div>
                                    </div>

                                    {/* Dynamic requirements form (checklist / link / video library QC) or legacy checklist */}
                                    <div className="space-y-4 mb-8">
                                        {viewProtocol ? (
                                            <ProtocolRequirementsForm
                                                protocol={viewProtocol}
                                                response={protocolResponse ?? (viewStep === 1 && project.driveLink
                                                    ? { id: '', projectId: project.id, stepId: 1, payload: { link: project.driveLink }, updatedAt: '' }
                                                    : null)}
                                                deliverables={deliverables}
                                                onSave={handleSaveProtocolResponse}
                                                disabled={isUpdating}
                                                projectDriveLink={project.driveLink}
                                            />
                                        ) : (
                                            <>
                                                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 flex items-center gap-2">
                                                    <CheckSquare className="w-3 h-3" /> Requirements
                                                </h4>
                                                <div className="space-y-2">
                                                    {viewStepDef?.checks.map(check => {
                                                        const isChecked = checklists.some(c => c.stepId === viewStep && c.itemKey === check && c.isChecked);
                                                        return (
                                                            <div
                                                                key={check}
                                                                onClick={() => handleChecklistToggle(viewStep, check, !isChecked)}
                                                                className={cn(
                                                                    "flex items-center gap-3 p-3 border cursor-pointer hover:bg-gray-50 transition-colors rounded-none",
                                                                    isChecked ? "bg-gray-50 border-emerald-500" : "border-gray-200"
                                                                )}
                                                            >
                                                                <div className={cn(
                                                                    "w-5 h-5 border-2 flex items-center justify-center transition-colors rounded-none",
                                                                    isChecked ? "bg-emerald-500 border-emerald-500" : "border-gray-300"
                                                                )}>
                                                                    {isChecked && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                                                                </div>
                                                                <span className={cn(
                                                                    "font-bold text-xs uppercase tracking-wide",
                                                                    isChecked ? "text-gray-900" : "text-gray-500"
                                                                )}>{check}</span>
                                                            </div>
                                                        )
                                                    })}
                                                </div>
                                            </>
                                        )}
                                    </div>

                                    {/* Action Footer */}
                                    <div className="pt-6 border-t-2 border-black/5 flex justify-end">
                                        {isViewingActive ? (
                                            <Button
                                                onClick={handleAdvanceStep}
                                                disabled={!canAdvance || isUpdating}
                                                className="rounded-none bg-black text-white hover:bg-gray-800 font-black uppercase tracking-widest text-[10px] h-12 px-8 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.2)]"
                                            >
                                                Complete Step
                                            </Button>
                                        ) : (
                                            <Button
                                                onClick={() => setViewStep(currentStep)}
                                                variant="outline"
                                                className="rounded-none border-2 border-black font-black uppercase tracking-widest text-[10px] h-12 px-8"
                                            >
                                                Return to Current Step
                                            </Button>
                                        )}

                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="max-w-4xl mx-auto space-y-4">
                            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Activity Ledger</h3>
                            <div className="bg-white border-2 border-black">
                                {logs.length === 0 ? (
                                    <div className="p-8 text-center italic text-gray-400 text-xs">No activity recorded for this command unit.</div>
                                ) : (
                                    <div className="divide-y divide-gray-100">
                                        {logs.map(log => (
                                            <div key={log.id} className="p-4 flex gap-4">
                                                <div className="text-[10px] font-black text-gray-400 w-24 shrink-0">
                                                    {format(parseISO(log.createdAt), 'MM/dd HH:mm')}
                                                </div>
                                                <div>
                                                    <div className="text-xs font-bold uppercase tracking-wide">{log.description}</div>
                                                    <div className="text-[10px] text-gray-500 font-mono mt-1">{log.actionType}</div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === 'brief' && (
                        <div className="max-w-4xl mx-auto space-y-6">
                            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Project Brief</h3>
                            
                            {/* Brief Summary Card */}
                            <div className="bg-white border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                                <div className="bg-black text-white p-4">
                                    <h4 className="font-black uppercase tracking-widest text-sm flex items-center gap-2">
                                        <FileText className="w-4 h-4" />
                                        Client-Defined Specifications
                                    </h4>
                                </div>
                                
                                <div className="p-6 space-y-6">
                                    {/* Quick Stats */}
                                    <div className="grid grid-cols-4 gap-4">
                                        <div className="text-center p-4 border-2 border-black">
                                            <p className="text-2xl font-black">{project.estMinutesPerWeek || 0}</p>
                                            <p className="text-[9px] uppercase tracking-widest text-gray-500">Min/Week</p>
                                        </div>
                                        <div className="text-center p-4 border-2 border-black">
                                            <p className="text-2xl font-black">{project.includedRevisions ?? 1}</p>
                                            <p className="text-[9px] uppercase tracking-widest text-gray-500">Revisions</p>
                                        </div>
                                        <div className="text-center p-4 border-2 border-black">
                                            <p className="text-sm font-black">
                                                {project.turnaroundSla ? SLA_DISPLAY[project.turnaroundSla] : '3-5 Days'}
                                            </p>
                                            <p className="text-[9px] uppercase tracking-widest text-gray-500">Turnaround</p>
                                        </div>
                                        <div className="text-center p-4 border-2 border-black">
                                            <p className="text-sm font-black">
                                                {project.autoAdaptFormats ? 'Auto-Adapt' : (project.deliveryFormat ? FORMAT_DISPLAY[project.deliveryFormat].split(' ')[0] : 'TBD')}
                                            </p>
                                            <p className="text-[9px] uppercase tracking-widest text-gray-500">Format</p>
                                        </div>
                                    </div>

                                    {/* Primary Outcome */}
                                    {project.primaryOutcome && (
                                        <div className="border-2 border-black p-4">
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Primary Outcome</span>
                                                {(() => {
                                                    const config = OUTCOME_CONFIG[project.primaryOutcome];
                                                    const Icon = config.icon;
                                                    return (
                                                        <span className={cn("flex items-center gap-1 px-3 py-1 text-xs font-black uppercase", config.color)}>
                                                            <Icon className="w-3 h-3" />
                                                            {config.label}
                                                        </span>
                                                    );
                                                })()}
                                            </div>
                                            <p className="text-sm text-gray-600">
                                                Content optimized for <strong>{OUTCOME_CONFIG[project.primaryOutcome].label.toLowerCase()}</strong>
                                            </p>
                                        </div>
                                    )}

                                    {/* Creative Control */}
                                    <div className="border-2 border-black p-4">
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Creative Direction</span>
                                            <span className={cn(
                                                "flex items-center gap-1 px-3 py-1 text-xs font-black uppercase",
                                                project.creativeControl === 'brand_strict' && "bg-gray-100 text-gray-700",
                                                project.creativeControl === 'balanced' && "bg-blue-50 text-blue-700",
                                                project.creativeControl === 'creative_freedom' && "bg-green-50 text-green-700",
                                                project.creativeControl === 'experimental' && "bg-purple-50 text-purple-700",
                                                !project.creativeControl && "bg-blue-50 text-blue-700"
                                            )}>
                                                <Palette className="w-3 h-3" />
                                                {project.creativeControl ? CREATIVE_DISPLAY[project.creativeControl].label : 'Balanced'}
                                            </span>
                                        </div>
                                        <p className="text-sm text-gray-600">
                                            {project.creativeControl ? CREATIVE_DISPLAY[project.creativeControl].description : 'Brand-aligned with creative input'}
                                        </p>
                                    </div>

                                    {/* Communication & Kickoff */}
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="border-2 border-black p-4">
                                            <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 block mb-2">Communication</span>
                                            <p className="text-sm font-bold flex items-center gap-2">
                                                <MessageCircle className="w-4 h-4 text-gray-400" />
                                                {project.communicationPreference ? COMM_DISPLAY[project.communicationPreference] : 'Only if blocked'}
                                            </p>
                                        </div>
                                        <div className={cn(
                                            "border-2 p-4",
                                            project.requestKickoffCall ? "border-amber-500 bg-amber-50" : "border-black"
                                        )}>
                                            <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 block mb-2">Kickoff Call</span>
                                            <p className={cn(
                                                "text-sm font-bold flex items-center gap-2",
                                                project.requestKickoffCall && "text-amber-700"
                                            )}>
                                                <Phone className="w-4 h-4" />
                                                {project.requestKickoffCall ? `Requested ($${project.kickoffCallFee || 75})` : 'Not requested'}
                                            </p>
                                        </div>
                                    </div>

                                    {/* References */}
                                    {project.references && project.references.length > 0 && (
                                        <div className="border-2 border-black p-4">
                                            <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 block mb-3">References</span>
                                            <div className="space-y-2">
                                                {project.references.map((ref, idx) => (
                                                    <div key={idx} className="flex items-center justify-between p-3 bg-gray-50">
                                                        <div>
                                                            <span className={cn(
                                                                "text-[10px] font-black uppercase",
                                                                ref.type === 'do_not_do' ? "text-red-600" : "text-gray-600"
                                                            )}>
                                                                {ref.type.replace('_', ' ')}
                                                            </span>
                                                            {ref.notes && <p className="text-xs text-gray-500 mt-0.5 italic">{ref.notes}</p>}
                                                        </div>
                                                        {ref.url && (
                                                            <a
                                                                href={ref.url}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="flex items-center gap-1 text-xs text-blue-600 hover:underline"
                                                            >
                                                                <ExternalLink className="w-3 h-3" /> View
                                                            </a>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Revision Policy */}
                                    <div className="border-2 border-black p-4 bg-gray-50">
                                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 block mb-2">Revision Policy</span>
                                        <div className="flex items-center gap-4">
                                            <span className="text-sm font-bold flex items-center gap-2">
                                                <RefreshCw className="w-4 h-4 text-gray-400" />
                                                {project.includedRevisions ?? 1} revision{(project.includedRevisions ?? 1) !== 1 ? 's' : ''} included
                                            </span>
                                            {project.extraRevisionCost && (
                                                <span className="text-xs text-gray-500">${project.extraRevisionCost}/extra</span>
                                            )}
                                        </div>
                                        <p className="text-[9px] text-gray-400 mt-2 italic">
                                            Revision = changes to approved cuts. New asset requests = new project.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'notes' && (
                        <div className="max-w-4xl mx-auto space-y-4">
                            <div className="flex justify-between items-center">
                                <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Internal Notes</h3>
                                <span className="text-[9px] font-bold text-gray-400">Visible to Editors & Admins Only</span>
                            </div>
                            <div className="bg-white border-2 border-black p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                                <textarea
                                    className="w-full h-64 resize-none border-none focus:ring-0 text-sm font-mono bg-gray-50 p-4"
                                    placeholder="// Enter internal operational notes, creative preferences, or client quirks here..."
                                    value={noteContent}
                                    onChange={(e) => setNoteContent(e.target.value)}
                                />
                                <div className="flex justify-end mt-4 pt-4 border-t border-gray-100">
                                    <Button
                                        onClick={handleSaveNote}
                                        disabled={savingNote}
                                        className="rounded-none border-2 border-black bg-black text-white hover:bg-gray-800 font-black uppercase text-[10px] tracking-widest h-10 px-6"
                                    >
                                        {savingNote ? <Loader2 className="animate-spin w-4 h-4" /> : <><Save className="w-4 h-4 mr-2" /> Save Notes</>}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog >
    );
}
