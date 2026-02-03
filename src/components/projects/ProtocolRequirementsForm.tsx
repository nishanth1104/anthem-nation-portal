import { CheckCircle2, Link2, Play, ThumbsUp, ThumbsDown, Film, Upload, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { QualityControlWorkspace } from "./QualityControlWorkspace";
import { IngestionPortal, isIngestionPortalComplete } from "@/components/editor/IngestionPortal";
import { OutputPortal, isOutputPortalComplete } from "@/components/editor/OutputPortal";
import type {
  ProtocolDefinition,
  ProtocolRequirementResponse,
  ChecklistPayload,
  LinkInputPayload,
  VideoLibraryQCPayload,
  ClientSubmissionPayload,
  IngestionPortalPayload,
  IngestionPortalFormConfig,
  OutputPortalPayload,
  OutputPortalFormConfig,
  ClientSubmissionFormConfig,
  MediaDeliverable,
} from "@/lib/types";

interface ProtocolRequirementsFormProps {
  protocol: ProtocolDefinition;
  response: ProtocolRequirementResponse | null;
  deliverables?: MediaDeliverable[];
  onSave: (payload: Record<string, unknown>) => void;
  disabled?: boolean;
  projectDriveLink?: string; // Added for QC source video
}

export function ProtocolRequirementsForm({
  protocol,
  response,
  deliverables = [],
  onSave,
  disabled,
  projectDriveLink,
}: ProtocolRequirementsFormProps) {
  const payload = response?.payload as Record<string, unknown> | undefined ?? {};
  const formConfig = protocol.formConfig as Record<string, unknown>;

  if (protocol.formType === "checklist") {
    const items = (formConfig.items as string[]) ?? [];
    const checks = (payload.checks as Record<string, boolean>) ?? {};
    return (
      <ChecklistForm
        items={items}
        checks={checks}
        onToggle={(key, checked) => onSave({ checks: { ...checks, [key]: checked } })}
        disabled={disabled}
      />
    );
  }

  if (protocol.formType === "link_input") {
    const label = (formConfig.label as string) ?? "Link";
    const placeholder = (formConfig.placeholder as string) ?? "Paste URL";
    const link = (payload.link as string) ?? "";
    return (
      <LinkInputForm
        label={label}
        placeholder={placeholder}
        value={link}
        onChange={(link) => onSave({ link })}
        disabled={disabled}
      />
    );
  }

  if (protocol.formType === "video_library_qc") {
    // Upgraded workspace
    const decisions = (payload.decisions as Record<string, "approved" | "rejected" | "pending" | "flagged">) ?? {};
    return (
      <QualityControlWorkspace
        deliverables={deliverables}
        decisions={decisions}
        onDecision={(id, decision) => onSave({ decisions: { ...decisions, [id]: decision } })}
        sourceVideoUrl={projectDriveLink}
        disabled={disabled}
      />
    );
  }

  if (protocol.formType === "video_input") {
    const link = (payload.link as string) ?? "";
    return (
      <div className="space-y-4">
        <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Video input</p>
        <LinkInputForm
          label="Video URL or upload link"
          placeholder="Paste video URL or link to file"
          value={link}
          onChange={(link) => onSave({ link })}
          disabled={disabled}
        />
      </div>
    );
  }

  if (protocol.formType === "video_preview") {
    return (
      <div className="space-y-4 border-2 border-dashed border-gray-200 p-8 text-center">
        <Film className="w-10 h-10 mx-auto text-gray-300" />
        <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Video preview</p>
        <p className="text-xs text-gray-500">Preview will appear when deliverables are available.</p>
      </div>
    );
  }

  // NEW: Client Submission form (Step 1 - Client Portal)
  if (protocol.formType === "client_submission") {
    const config = formConfig as ClientSubmissionFormConfig;
    const submissionPayload = payload as ClientSubmissionPayload;
    const mode = submissionPayload.mode || 'drive_link';
    const driveLink = submissionPayload.driveLink || '';
    
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 p-4 bg-blue-50 rounded-lg border border-blue-100">
          <User className="w-5 h-5 text-blue-600" />
          <div>
            <p className="text-sm font-medium text-blue-900">Client Submission Step</p>
            <p className="text-xs text-blue-600">This step is completed by the client in their portal</p>
          </div>
        </div>
        
        {/* Show current submission status if available */}
        {submissionPayload.submittedAt && (
          <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
            <p className="text-sm font-medium text-emerald-700">
              {mode === 'media_hub' ? 'Media Hub Upload' : 'Drive Link'} submitted
            </p>
            {driveLink && (
              <a 
                href={driveLink} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-xs text-emerald-600 hover:underline"
              >
                View submitted content
              </a>
            )}
          </div>
        )}
        
        {!submissionPayload.submittedAt && (
          <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
            <p className="text-sm text-amber-700">Waiting for client to submit content...</p>
          </div>
        )}
      </div>
    );
  }

  // NEW: Ingestion Portal form (Step 2 - Editor Portal)
  if (protocol.formType === "ingestion_portal") {
    const config = formConfig as IngestionPortalFormConfig;
    const ingestionPayload = (payload as IngestionPortalPayload) || {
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
  if (protocol.formType === "output_portal") {
    const config = formConfig as OutputPortalFormConfig;
    const outputPayload = (payload as OutputPortalPayload) || {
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

  return null;
}

function ChecklistForm({
  items,
  checks,
  onToggle,
  disabled,
}: {
  items: string[];
  checks: Record<string, boolean>;
  onToggle: (key: string, checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-2">
      <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 flex items-center gap-2 mb-4">
        Requirements
      </h4>
      <div className="space-y-2">
        {items.map((item) => {
          const isChecked = !!checks[item];
          return (
            <div
              key={item}
              onClick={() => !disabled && onToggle(item, !isChecked)}
              className={cn(
                "flex items-center gap-3 p-3 border cursor-pointer hover:bg-gray-50 transition-colors rounded-none",
                isChecked ? "bg-gray-50 border-emerald-500" : "border-gray-200",
                disabled && "opacity-60 pointer-events-none"
              )}
            >
              <div
                className={cn(
                  "w-5 h-5 border-2 flex items-center justify-center transition-colors rounded-none",
                  isChecked ? "bg-emerald-500 border-emerald-500" : "border-gray-300"
                )}
              >
                {isChecked && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
              </div>
              <span
                className={cn(
                  "font-bold text-xs uppercase tracking-wide",
                  isChecked ? "text-gray-900" : "text-gray-500"
                )}
              >
                {item}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LinkInputForm({
  label,
  placeholder,
  value,
  onChange,
  disabled,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-2">
      <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 flex items-center gap-2">
        <Link2 className="w-3 h-3" /> {label}
      </h4>
      <Input
        className="rounded-none border-2 border-black font-mono text-sm"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
      />
    </div>
  );
}

// Deprecated inline form - logic moved to QualityControlWorkspace.tsx
// Keeping empty shell if needed for fallback or type ref, but removing usage.

export function isProtocolComplete(
  protocol: ProtocolDefinition,
  response: ProtocolRequirementResponse | null,
  context?: { projectDriveLink?: string; deliverablesCount?: number }
): boolean {
  const payload = response?.payload as Record<string, unknown> | undefined ?? {};
  const formConfig = protocol.formConfig as Record<string, unknown>;

  if (protocol.formType === "checklist") {
    const items = (formConfig.items as string[]) ?? [];
    const checks = (payload.checks as Record<string, boolean>) ?? {};
    return items.length > 0 && items.every((item) => !!checks[item]);
  }

  if (protocol.formType === "link_input") {
    const link = (payload.link as string)?.trim();
    const required = formConfig.required !== false;
    if (required) return !!link;
    return true;
  }

  if (protocol.formType === "video_library_qc") {
    const decisions = (payload.decisions as Record<string, string>) ?? {};
    const count = context?.deliverablesCount ?? 0;
    if (count === 0) return true; // Or false? If no deliverables, QC is technically not done? But let's assume valid.

    // Core QC Logic:
    // 1. All items must have a decision.
    // 2. No items can be "flagged".

    const allDecided = Object.keys(decisions).length === count; // Basic check (assuming keys match IDs) - better to verify against ID list if available but context count is rough proxy.
    // Ideally we iterate known potential IDs. But context only gives count.

    const hasFlags = Object.values(decisions).some(decision => decision === 'flagged');
    const allValid = Object.values(decisions).every(d => d === 'approved' || d === 'rejected' || d === 'flagged'); // ensure no 'pending' if length matches

    return allDecided && allValid && !hasFlags;
  }

  if (protocol.formType === "video_input") {
    return !!(payload.link as string)?.trim();
  }

  // NEW: Client Submission (Step 1)
  if (protocol.formType === "client_submission") {
    const submissionPayload = payload as ClientSubmissionPayload;
    // Complete if content was submitted (has a submission timestamp or has content)
    if (submissionPayload.submittedAt) return true;
    if (submissionPayload.mode === 'drive_link' && submissionPayload.driveLink?.trim()) return true;
    if (submissionPayload.mode === 'media_hub' && (submissionPayload.mediaHubFileIds?.length ?? 0) > 0) return true;
    return false;
  }

  // NEW: Ingestion Portal (Step 2)
  if (protocol.formType === "ingestion_portal") {
    const config = formConfig as IngestionPortalFormConfig;
    const ingestionPayload = payload as IngestionPortalPayload;
    const checklistItems = config.checklist ?? [];
    return isIngestionPortalComplete(ingestionPayload, checklistItems);
  }

  // NEW: Output Portal (Step 4 - Editor submits finished content)
  if (protocol.formType === "output_portal") {
    const config = formConfig as OutputPortalFormConfig;
    const outputPayload = payload as OutputPortalPayload;
    const checklistItems = config.checklist ?? [];
    return isOutputPortalComplete(outputPayload, checklistItems);
  }

  return true;
}
