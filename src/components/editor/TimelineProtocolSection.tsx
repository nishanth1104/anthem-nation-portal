import { useState, useEffect } from 'react';
import { CheckCircle2, Clock, Circle, ChevronRight, AlertCircle, Loader2, Link2, CheckSquare, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { IngestionPortal, isIngestionPortalComplete } from './IngestionPortal';
import { OutputPortal, isOutputPortalComplete } from './OutputPortal';
import type {
    Project,
    ProtocolDefinition,
    ProtocolRequirementResponse,
    ProjectMilestone,
    MediaDeliverable,
    IngestionPortalFormConfig,
    IngestionPortalPayload,
    OutputPortalFormConfig,
    OutputPortalPayload,
    ClientSubmissionPayload,
} from '@/lib/types';

// Total pipeline steps (6-step flow)
const TOTAL_STEPS = 7;

interface TimelineProtocolSectionProps {
    project: Project;
    protocols: ProtocolDefinition[];
    protocolResponses: Map<number, ProtocolRequirementResponse>;
    milestones?: ProjectMilestone[];
    deliverables?: MediaDeliverable[];
    minimized?: boolean;
    onSaveProtocolResponse?: (stepId: number, payload: Record<string, unknown>) => Promise<void>;
    onAdvanceStep?: () => Promise<void>;
    readOnly?: boolean;
}

export function TimelineProtocolSection({
    project,
    protocols,
    protocolResponses,
    milestones = [],
    deliverables = [],
    minimized = false,
    onSaveProtocolResponse,
    onAdvanceStep,
    readOnly = false,
}: TimelineProtocolSectionProps) {
    const [selectedStep, setSelectedStep] = useState<number>(project.pipelineStep || 1);
    const [saving, setSaving] = useState(false);

    const currentStep = project.pipelineStep || 1;

    // Get step status
    const getStepStatus = (stepId: number): 'completed' | 'current' | 'upcoming' => {
        if (stepId < currentStep) return 'completed';
        if (stepId === currentStep) return 'current';
        return 'upcoming';
    };

    // Get protocol for selected step
    const selectedProtocol = protocols.find(p => p.stepId === selectedStep);
    const selectedResponse = protocolResponses.get(selectedStep);

    // Check if current step is complete
    const isCurrentStepComplete = () => {
        if (!selectedProtocol) return true;
        return isProtocolComplete(selectedProtocol, selectedResponse, {
            deliverablesCount: deliverables.length,
        });
    };

    // Handle save
    const handleSave = async (payload: Record<string, unknown>) => {
        if (!onSaveProtocolResponse || readOnly) return;
        setSaving(true);
        try {
            await onSaveProtocolResponse(selectedStep, payload);
        } finally {
            setSaving(false);
        }
    };

    // Minimized progress bar view
    if (minimized) {
        const progress = ((currentStep - 1) / (TOTAL_STEPS - 1)) * 100;
        return (
            <div className="p-3 bg-zinc-50 rounded-lg">
                <div className="flex items-center justify-between text-xs text-zinc-500 mb-2">
                    <span>Pipeline Progress</span>
                    <span>{currentStep}/{TOTAL_STEPS}</span>
                </div>
                <div className="h-1.5 bg-zinc-200 rounded-full overflow-hidden">
                    <div 
                        className="h-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${progress}%` }}
                    />
                </div>
            </div>
        );
    }

    const pipelineSteps = protocols.length > 0 
        ? protocols.sort((a, b) => a.sortOrder - b.sortOrder)
        : defaultSteps;

    return (
        <div className="bg-white rounded-xl shadow-sm border border-zinc-100 overflow-hidden">
            <div className="px-4 py-3 border-b border-zinc-100">
                <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                    Pipeline Progress
                </h4>
            </div>

            <div className="flex">
                {/* Step Rail */}
                <div className="w-64 border-r border-zinc-100 bg-zinc-50/50">
                    <div className="p-3 space-y-1">
                        {pipelineSteps.map((step) => {
                            const stepId = 'stepId' in step ? step.stepId : parseInt(step.id);
                            const status = getStepStatus(stepId);
                            const isSelected = selectedStep === stepId;
                            
                            return (
                                <button
                                    key={stepId}
                                    onClick={() => setSelectedStep(stepId)}
                                    className={cn(
                                        "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all",
                                        isSelected 
                                            ? "bg-white shadow-sm border border-zinc-200" 
                                            : "hover:bg-white/50",
                                        status === 'upcoming' && !isSelected && "opacity-50"
                                    )}
                                >
                                    {/* Status Icon */}
                                    <div className={cn(
                                        "flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center",
                                        status === 'completed' && "bg-emerald-100",
                                        status === 'current' && "bg-blue-100",
                                        status === 'upcoming' && "bg-zinc-100"
                                    )}>
                                        {status === 'completed' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                                        {status === 'current' && <Clock className="w-4 h-4 text-blue-600" />}
                                        {status === 'upcoming' && <Circle className="w-4 h-4 text-zinc-300" />}
                                    </div>

                                    {/* Step Info */}
                                    <div className="flex-1 min-w-0">
                                        <p className={cn(
                                            "text-sm font-medium truncate",
                                            status === 'upcoming' ? "text-zinc-400" : "text-zinc-700"
                                        )}>
                                            {'name' in step ? step.name : step.label}
                                        </p>
                                        {'owner' in step && (
                                            <p className="text-[10px] text-zinc-400 uppercase tracking-wider">
                                                {step.owner}
                                            </p>
                                        )}
                                    </div>

                                    {/* Arrow */}
                                    {isSelected && (
                                        <ChevronRight className="w-4 h-4 text-zinc-400" />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Active Step Content */}
                <div className="flex-1 p-6">
                    {selectedProtocol ? (
                        <div className="space-y-6">
                            {/* Step Header */}
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <span className={cn(
                                        "px-2 py-0.5 text-[10px] font-medium uppercase rounded-full",
                                        getStepStatus(selectedStep) === 'completed' && "bg-emerald-50 text-emerald-600",
                                        getStepStatus(selectedStep) === 'current' && "bg-blue-50 text-blue-600",
                                        getStepStatus(selectedStep) === 'upcoming' && "bg-zinc-100 text-zinc-500"
                                    )}>
                                        Step {selectedStep}
                                    </span>
                                    {selectedProtocol.owner && (
                                        <span className="text-xs text-zinc-400">
                                            Owner: {selectedProtocol.owner}
                                        </span>
                                    )}
                                </div>
                                <h3 className="text-lg font-semibold text-zinc-900">
                                    {selectedProtocol.name}
                                </h3>
                            </div>

                            {/* Protocol Form */}
                            <RefinedProtocolForm
                                protocol={selectedProtocol}
                                response={selectedResponse || null}
                                deliverables={deliverables}
                                onSave={handleSave}
                                disabled={readOnly || saving || getStepStatus(selectedStep) !== 'current'}
                                projectDriveLink={project.driveLink}
                            />

                            {/* Advance Button */}
                            {!readOnly && getStepStatus(selectedStep) === 'current' && selectedStep < TOTAL_STEPS && (
                                <div className="pt-4 border-t border-zinc-100">
                                    <Button
                                        onClick={onAdvanceStep}
                                        disabled={!isCurrentStepComplete() || saving}
                                        className="w-full"
                                    >
                                        {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                                        Complete & Advance to Next Step
                                    </Button>
                                    {!isCurrentStepComplete() && (
                                        <p className="text-xs text-amber-600 mt-2 flex items-center gap-1">
                                            <AlertCircle className="w-3 h-3" />
                                            Complete all requirements to advance
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* Completed State */}
                            {getStepStatus(selectedStep) === 'completed' && (
                                <div className="p-4 bg-emerald-50 rounded-lg flex items-center gap-3">
                                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                                    <p className="text-sm text-emerald-700">This step has been completed</p>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="h-full flex items-center justify-center text-zinc-400">
                            <p className="text-sm">Select a step to view details</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

// Refined Protocol Form - Cleaner design
function RefinedProtocolForm({
    protocol,
    response,
    deliverables = [],
    onSave,
    disabled,
    projectDriveLink,
}: {
    protocol: ProtocolDefinition;
    response: ProtocolRequirementResponse | null;
    deliverables?: MediaDeliverable[];
    onSave: (payload: Record<string, unknown>) => void;
    disabled?: boolean;
    projectDriveLink?: string;
}) {
    const payload = (response?.payload as Record<string, unknown>) ?? {};
    const formConfig = protocol.formConfig as Record<string, unknown>;

    if (protocol.formType === 'checklist') {
        const items = (formConfig.items as string[]) ?? [];
        const checks = (payload.checks as Record<string, boolean>) ?? {};
        
        return (
            <div className="space-y-2">
                {items.map((item) => {
                    const isChecked = !!checks[item];
                    return (
                        <button
                            key={item}
                            onClick={() => !disabled && onSave({ checks: { ...checks, [item]: !isChecked } })}
                            disabled={disabled}
                            className={cn(
                                "w-full flex items-center gap-3 p-4 rounded-lg border transition-all text-left",
                                isChecked 
                                    ? "bg-emerald-50 border-emerald-200" 
                                    : "bg-white border-zinc-200 hover:border-zinc-300",
                                disabled && "opacity-60 cursor-not-allowed"
                            )}
                        >
                            <div className={cn(
                                "w-5 h-5 rounded-md border-2 flex items-center justify-center transition-colors",
                                isChecked 
                                    ? "bg-emerald-500 border-emerald-500" 
                                    : "border-zinc-300"
                            )}>
                                {isChecked && <CheckSquare className="w-3 h-3 text-white" />}
                            </div>
                            <span className={cn(
                                "text-sm font-medium",
                                isChecked ? "text-emerald-700" : "text-zinc-600"
                            )}>
                                {item}
                            </span>
                        </button>
                    );
                })}
            </div>
        );
    }

    if (protocol.formType === 'link_input') {
        const label = (formConfig.label as string) ?? 'Link';
        const placeholder = (formConfig.placeholder as string) ?? 'Paste URL';
        const link = (payload.link as string) ?? '';
        
        return (
            <div className="space-y-3">
                <label className="flex items-center gap-2 text-sm font-medium text-zinc-700">
                    <Link2 className="w-4 h-4" />
                    {label}
                </label>
                <Input
                    className="h-11"
                    placeholder={placeholder}
                    value={link}
                    onChange={(e) => onSave({ link: e.target.value })}
                    disabled={disabled}
                />
                {link && (
                    <a 
                        href={link} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-xs text-blue-600 hover:underline"
                    >
                        Open link in new tab
                    </a>
                )}
            </div>
        );
    }

    if (protocol.formType === 'video_library_qc') {
        const decisions = (payload.decisions as Record<string, 'approved' | 'rejected' | 'pending' | 'flagged'>) ?? {};
        
        if (deliverables.length === 0) {
            return (
                <div className="p-8 text-center border border-dashed border-zinc-200 rounded-lg">
                    <p className="text-sm text-zinc-400">No deliverables to review yet</p>
                </div>
            );
        }

        return (
            <div className="space-y-3">
                {deliverables.map((deliverable) => {
                    const decision = decisions[deliverable.id] || 'pending';
                    return (
                        <div 
                            key={deliverable.id}
                            className="flex items-center justify-between p-4 bg-zinc-50 rounded-lg"
                        >
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-zinc-200 rounded flex items-center justify-center">
                                    <Clock className="w-5 h-5 text-zinc-400" />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-zinc-700">{deliverable.title}</p>
                                    <p className="text-xs text-zinc-400">{deliverable.durationSeconds}s • {deliverable.type}</p>
                                </div>
                            </div>
                            
                            <div className="flex items-center gap-2">
                                <Button
                                    size="sm"
                                    variant={decision === 'approved' ? 'default' : 'outline'}
                                    onClick={() => onSave({ decisions: { ...decisions, [deliverable.id]: 'approved' } })}
                                    disabled={disabled}
                                    className={cn(
                                        "h-8",
                                        decision === 'approved' && "bg-emerald-600 hover:bg-emerald-700"
                                    )}
                                >
                                    <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                                    Approve
                                </Button>
                                <Button
                                    size="sm"
                                    variant={decision === 'rejected' ? 'destructive' : 'outline'}
                                    onClick={() => onSave({ decisions: { ...decisions, [deliverable.id]: 'rejected' } })}
                                    disabled={disabled}
                                    className="h-8"
                                >
                                    Reject
                                </Button>
                            </div>
                        </div>
                    );
                })}
            </div>
        );
    }

    if (protocol.formType === 'video_input') {
        const link = (payload.link as string) ?? '';
        return (
            <div className="space-y-3">
                <label className="flex items-center gap-2 text-sm font-medium text-zinc-700">
                    <Link2 className="w-4 h-4" />
                    Video URL
                </label>
                <Input
                    className="h-11"
                    placeholder="Paste video URL or upload link"
                    value={link}
                    onChange={(e) => onSave({ link: e.target.value })}
                    disabled={disabled}
                />
            </div>
        );
    }

    // NEW: Client Submission form (Step 1 - read-only for editors)
    if (protocol.formType === 'client_submission') {
        const submissionPayload = payload as ClientSubmissionPayload;
        
        return (
            <div className="space-y-4">
                <div className="flex items-center gap-2 p-4 bg-blue-50 rounded-lg border border-blue-100">
                    <User className="w-5 h-5 text-blue-600" />
                    <div>
                        <p className="text-sm font-medium text-blue-900">Client Submission Step</p>
                        <p className="text-xs text-blue-600">This step is completed by the client in their portal</p>
                    </div>
                </div>
                
                {submissionPayload?.submittedAt ? (
                    <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
                        <p className="text-sm font-medium text-emerald-700">
                            {submissionPayload.mode === 'media_hub' ? 'Media Hub Upload' : 'Drive Link'} submitted
                        </p>
                        {submissionPayload.driveLink && (
                            <a 
                                href={submissionPayload.driveLink} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-xs text-emerald-600 hover:underline"
                            >
                                View submitted content
                            </a>
                        )}
                    </div>
                ) : (
                    <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                        <p className="text-sm text-amber-700">Waiting for client to submit content...</p>
                    </div>
                )}
            </div>
        );
    }

    // NEW: Ingestion Portal form (Step 2 - Editor's main entry point)
    if (protocol.formType === 'ingestion_portal') {
        const config = formConfig as IngestionPortalFormConfig;
        const ingestionPayload: IngestionPortalPayload = (payload as IngestionPortalPayload) || {
            mode: 'drive_link',
            driveLink: '',
            uploadedFileIds: [],
            checklist: {},
        };
        
        return (
            <IngestionPortal
                config={config}
                payload={ingestionPayload}
                onSave={(newPayload) => onSave(newPayload)}
                disabled={disabled}
            />
        );
    }

    // NEW: Output Portal form (Step 4 - Editor submits finished content for QC)
    if (protocol.formType === 'output_portal') {
        const config = formConfig as OutputPortalFormConfig;
        const outputPayload: OutputPortalPayload = (payload as OutputPortalPayload) || {
            mode: 'drive_link',
            driveLink: '',
            uploadedFileIds: [],
            checklist: {},
        };
        
        return (
            <OutputPortal
                config={config}
                payload={outputPayload}
                onSave={(newPayload) => onSave(newPayload)}
                disabled={disabled}
            />
        );
    }

    return (
        <div className="p-8 text-center border border-dashed border-zinc-200 rounded-lg">
            <p className="text-sm text-zinc-400">No form configured for this step</p>
        </div>
    );
}

// Protocol completion check
function isProtocolComplete(
    protocol: ProtocolDefinition,
    response: ProtocolRequirementResponse | null,
    context?: { deliverablesCount?: number }
): boolean {
    const payload = (response?.payload as Record<string, unknown>) ?? {};
    const formConfig = protocol.formConfig as Record<string, unknown>;

    if (protocol.formType === 'checklist') {
        const items = (formConfig.items as string[]) ?? [];
        const checks = (payload.checks as Record<string, boolean>) ?? {};
        return items.length > 0 && items.every((item) => !!checks[item]);
    }

    if (protocol.formType === 'link_input') {
        const link = (payload.link as string)?.trim();
        const required = formConfig.required !== false;
        return required ? !!link : true;
    }

    if (protocol.formType === 'video_library_qc') {
        const decisions = (payload.decisions as Record<string, string>) ?? {};
        const count = context?.deliverablesCount ?? 0;
        if (count === 0) return true;
        const allDecided = Object.keys(decisions).length >= count;
        const noFlags = !Object.values(decisions).some(d => d === 'flagged');
        return allDecided && noFlags;
    }

    if (protocol.formType === 'video_input') {
        return !!(payload.link as string)?.trim();
    }

    // NEW: Client Submission (Step 1)
    if (protocol.formType === 'client_submission') {
        const submissionPayload = payload as ClientSubmissionPayload;
        if (submissionPayload?.submittedAt) return true;
        if (submissionPayload?.mode === 'drive_link' && submissionPayload?.driveLink?.trim()) return true;
        if (submissionPayload?.mode === 'media_hub' && (submissionPayload?.mediaHubFileIds?.length ?? 0) > 0) return true;
        return false;
    }

    // NEW: Ingestion Portal (Step 2)
    if (protocol.formType === 'ingestion_portal') {
        const config = formConfig as IngestionPortalFormConfig;
        const ingestionPayload = payload as IngestionPortalPayload;
        const checklistItems = config.checklist ?? [];
        return isIngestionPortalComplete(ingestionPayload, checklistItems);
    }

    // NEW: Output Portal (Step 4 - Editor submits finished content)
    if (protocol.formType === 'output_portal') {
        const config = formConfig as OutputPortalFormConfig;
        const outputPayload = payload as OutputPortalPayload;
        const checklistItems = config.checklist ?? [];
        return isOutputPortalComplete(outputPayload, checklistItems);
    }

    return true;
}

// Default steps fallback (7-step pipeline)
const defaultSteps = [
    { id: '1', label: 'Client Submission', owner: 'Client' },
    { id: '2', label: 'Editor Ingestion', owner: 'Editor' },
    { id: '3', label: 'Editing', owner: 'Editor' },
    { id: '4', label: 'QC Submission', owner: 'Editor' },
    { id: '5', label: 'Quality Control', owner: 'QA' },
    { id: '6', label: 'Delivery', owner: 'Ops' },
    { id: '7', label: 'Distribution', owner: 'Client' },
];
