/**
 * Canonical 7-Step Production Pipeline
 * 
 * This is the single source of truth for pipeline steps across all portals:
 * - Admin Portal
 * - Client Portal  
 * - Editor Portal
 * 
 * Any changes to pipeline structure should be made here and will propagate
 * to all components that import these constants.
 */

export interface PipelineStep {
    id: number;
    name: string;
    owner: 'Client' | 'Editor' | 'QA' | 'Ops';
    description: string;
    formType: string;
}

/**
 * The canonical 7-step pipeline definition
 * Matches the database schema in protocol_definitions table
 */
export const PIPELINE_STEPS: PipelineStep[] = [
    {
        id: 1,
        name: 'Client Submission',
        owner: 'Client',
        description: 'Client provides source content via Media Hub or Drive',
        formType: 'client_submission',
    },
    {
        id: 2,
        name: 'Editor Ingestion',
        owner: 'Editor',
        description: 'Editor organizes and prepares client source content',
        formType: 'ingestion_portal',
    },
    {
        id: 3,
        name: 'Editing',
        owner: 'Editor',
        description: 'Editor creates clips and content from source material',
        formType: 'checklist',
    },
    {
        id: 4,
        name: 'QC Submission',
        owner: 'Editor',
        description: 'Editor submits finished content for QC review',
        formType: 'output_portal',
    },
    {
        id: 5,
        name: 'Quality Control',
        owner: 'QA',
        description: 'QA team reviews and approves/rejects deliverables',
        formType: 'video_library_qc',
    },
    {
        id: 6,
        name: 'Delivery',
        owner: 'Ops',
        description: 'Final export and delivery to client',
        formType: 'checklist',
    },
    {
        id: 7,
        name: 'Distribution',
        owner: 'Client',
        description: 'Content is scheduled and posted to platforms',
        formType: 'checklist',
    },
];

/**
 * Total number of steps in the pipeline
 */
export const TOTAL_PIPELINE_STEPS = PIPELINE_STEPS.length;

/**
 * Get a pipeline step by its ID (1-7)
 */
export function getPipelineStep(stepId: number): PipelineStep | undefined {
    return PIPELINE_STEPS.find(s => s.id === stepId);
}

/**
 * Get the label for a pipeline step
 */
export function getPipelineLabel(stepId: number): string {
    return getPipelineStep(stepId)?.name ?? 'Unknown';
}

/**
 * Check if a step is an "inbound" step (content coming in: steps 1-4)
 * vs "outbound" step (content going out: steps 5-7)
 */
export function isInboundStep(stepId: number): boolean {
    return stepId >= 1 && stepId <= 4;
}

export function isOutboundStep(stepId: number): boolean {
    return stepId >= 5 && stepId <= 7;
}

/**
 * Check if a step is complete relative to the current step
 */
export function isStepComplete(stepId: number, currentStep: number): boolean {
    return stepId < currentStep;
}

/**
 * Check if the pipeline is complete (at final step)
 */
export function isPipelineComplete(currentStep: number): boolean {
    return currentStep >= TOTAL_PIPELINE_STEPS;
}

/**
 * Fallback protocol definitions for when database is empty
 * Matches the structure expected by ProtocolRequirementsForm
 */
export const FALLBACK_PROTOCOL_DEFINITIONS = PIPELINE_STEPS.map(step => ({
    stepId: step.id,
    name: step.name,
    owner: step.owner,
    formType: step.formType,
    formConfig: getDefaultFormConfig(step.formType),
    sortOrder: step.id,
}));

function getDefaultFormConfig(formType: string): Record<string, unknown> {
    switch (formType) {
        case 'client_submission':
            return {
                modes: ['media_hub', 'drive_link'],
                label: 'Submit your source content',
                mediaHubLabel: 'Upload via Media Hub',
                driveLinkLabel: 'Provide Google Drive link',
                driveLinkPlaceholder: 'Paste Google Drive or source URL',
            };
        case 'ingestion_portal':
            return {
                linkLabel: 'Source Drive link',
                linkPlaceholder: 'Paste organized source URL',
                uploadLabel: 'Upload files',
                uploadDescription: 'Upload organized source files',
                checklist: ['Source organized', 'Minutes logged', 'Brief reviewed'],
            };
        case 'checklist':
            return {
                items: ['Task completed', 'Quality verified', 'Ready for next step'],
            };
        case 'output_portal':
            return {
                linkLabel: 'Output Drive link',
                linkPlaceholder: 'Paste deliverables folder URL',
                uploadLabel: 'Upload deliverables',
                uploadDescription: 'Upload finished clips and content',
                checklist: ['All clips rendered', 'Captions applied', 'Ready for QC'],
            };
        case 'video_library_qc':
            return {
                title: 'Review deliverables',
                description: 'Approve or request changes for each deliverable',
            };
        default:
            return {};
    }
}
