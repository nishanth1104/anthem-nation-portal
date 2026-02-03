
// --- AUTH & ACCOUNT ---
export type PlanType = 'song' | 'tune' | 'anthem';

export interface Account {
    id: string;
    companyName: string;
    email: string;
    plan: PlanType;
    helcimCustomerId: string | null;
    createdAt: string;
}

export interface Subscription {
    id: string;
    accountId: string;
    plan: PlanType;
    status: 'active' | 'past_due' | 'canceled';
    currentPeriodStart: string;
    currentPeriodEnd: string;
    priceMonthly: number;
    provider: 'helcim';
    helcimSubscriptionId: string | null;
    paymentLinkUrl: string | null;
    createdAt: string;
}

// --- PROJECTS ---
export type ContentType = 'podcast' | 'stream' | 'sermon' | 'course' | 'interviews' | 'other';
export type Frequency = 'weekly' | 'biweekly' | 'monthly';
export type PrimaryFormat = 'short' | 'mixed' | 'long';
export type PrimaryGoal = 'book_calls' | 'sell_product' | 'grow_audience' | 'donations' | 'other';
export type HookStyle = 'educational' | 'story' | 'opinion' | 'promo' | 'mixed';

// NEW: Turnaround SLA options
export type TurnaroundSLA = 'same_day' | '24_48h' | '3_5_days' | 'custom';

// NEW: Delivery Format (aspect ratio / export type)
export type DeliveryFormat = 'vertical_9_16' | 'square_1_1' | 'landscape_16_9' | 'multi_format' | 'platform_native';

// NEW: Primary Outcome (enhanced goals for auto-fill)
export type PrimaryOutcome = 'growth' | 'conversion' | 'retention' | 'authority' | 'announcement' | 'monetization';

// NEW: Creative Control Level
export type CreativeControlLevel = 'brand_strict' | 'balanced' | 'creative_freedom' | 'experimental';

// NEW: Reference Types
export interface ProjectReference {
    type: 'visual_style' | 'pacing' | 'energy' | 'do_not_do';
    url?: string;
    fileId?: string;
    notes?: string; // capped at 200 chars
}

// NEW: Communication Preference
export type CommunicationPreference = 'no_comm_unless_blocked' | 'platform_comments' | 'slack_discord' | 'email_summary';

// NEW: Revision config
export interface RevisionConfig {
    includedRevisions: 0 | 1 | 2;
    extraRevisionCost: number; // per revision
}

export interface Project {
    id: string;
    accountId: string;
    name: string;
    contentType: ContentType;
    frequency: Frequency;
    primaryFormat: PrimaryFormat;
    topic: string;
    primaryGoal: PrimaryGoal;
    audience?: string;
    hookStyle?: HookStyle;
    ingestionMethod: 'drive' | 'upload';
    driveLink?: string;
    deliverablesDest: 'same' | 'new';
    hasArchive: boolean;
    archiveHours: number;
    estMinutesPerWeek: number;
    avgSessionLength?: string;
    rushShortEnabled: boolean;
    rushLongEnabled: boolean;
    distMode: 'self' | 'managed';
    distPlatforms: string[]; // canonical keys: tiktok|instagram|youtube_shorts|x
    distributionStatus: 'active' | 'pending_access' | 'self_serve';
    oauthConnected: boolean;
    pendingAccess: boolean;
    calendarEnabled: boolean;
    status: 'active' | 'draft';
    editorId: string | null;
    assignedEditorName?: string;
    pipelineStep?: number; // 1-7 (Client Submission → Distribution)
    estimatedClips?: number;
    deliveredClips?: number;
    clientName?: string; // Optional for admin view
    clientEmail?: string; // Added for delivery contact
    clientPlan?: string;
    createdAt: string;
    // Command Center Fields
    healthStatus: 'on_track' | 'at_risk' | 'blocked';
    priority: 'normal' | 'rush';
    slaDueDate?: string;
    // Video content (populated when fetching with videos)
    longFormVideo?: LongFormVideo;
    shortFormVideos?: ShortFormVideo[];
    // Client notes count (for badge display)
    unreadNotesCount?: number;
    
    // NEW: Enhanced project fields for call-reduction
    turnaroundSla?: TurnaroundSLA;
    turnaroundCustomDate?: string; // ISO date for custom turnaround
    deliveryFormat?: DeliveryFormat;
    autoAdaptFormats?: boolean; // Auto-export all formats
    primaryOutcome?: PrimaryOutcome;
    creativeControl?: CreativeControlLevel;
    references?: ProjectReference[];
    includedRevisions?: 0 | 1 | 2;
    extraRevisionCost?: number;
    communicationPreference?: CommunicationPreference;
    requestKickoffCall?: boolean;
    kickoffCallFee?: number;
}

export interface ProjectAssignment {
    id: string;
    projectId: string;
    role: 'editor' | 'backup_editor' | 'qa' | 'ops';
    userId: string;
    assignedAt: string;
    dueDate?: string;
    acknowledged: boolean;
    acknowledgedAt?: string;
}

export interface ProjectChecklist {
    id: string;
    projectId: string;
    stepId: number;
    itemKey: string;
    isChecked: boolean;
    checkedBy?: string;
    checkedAt?: string;
}

export interface ProjectBlocker {
    id: string;
    projectId: string;
    stepId: number;
    reason: string;
    blockedBy: string;
    blockedAt: string;
    resolvedAt?: string;
    resolvedBy?: string;
}

export interface ProjectActivityLog {
    id: string;
    projectId: string;
    actorId: string;
    actionType: string;
    description: string;
    metadata?: any;
    createdAt: string;
}

export interface ProjectNote {
    id: string;
    projectId: string;
    noteType: 'internal' | 'client_facing';
    content: string;
    updatedAt: string;
    updatedBy: string;
}

// --- PROTOCOL REQUIREMENTS (7-step pipeline: client submission → distribution) ---
export type ProtocolFormType = 
    | 'checklist' 
    | 'video_input' 
    | 'link_input' 
    | 'video_preview' 
    | 'video_library_qc'
    | 'client_submission'   // Step 1: Client provides source via Media Hub or Drive
    | 'ingestion_portal'    // Step 2: Editor ingestion with link/upload + checklist
    | 'output_portal';      // Step 4: Editor submits finished content for QC

export interface ProtocolDefinition {
    stepId: number;
    name: string;
    owner: string;
    formType: ProtocolFormType;
    formConfig: 
        | ChecklistFormConfig 
        | LinkInputFormConfig 
        | VideoLibraryQCFormConfig 
        | ClientSubmissionFormConfig 
        | IngestionPortalFormConfig 
        | OutputPortalFormConfig
        | Record<string, unknown>;
    sortOrder: number;
}

export interface ChecklistFormConfig {
    items: string[];
}

export interface LinkInputFormConfig {
    label: string;
    placeholder: string;
    required?: boolean;
}

export interface VideoLibraryQCFormConfig {
    title?: string;
    description?: string;
}

// NEW: Client Submission form config (Step 1)
export interface ClientSubmissionFormConfig {
    modes: ('media_hub' | 'drive_link')[];
    label: string;
    mediaHubLabel?: string;
    driveLinkLabel?: string;
    driveLinkPlaceholder?: string;
}

// NEW: Ingestion Portal form config (Step 2)
export interface IngestionPortalFormConfig {
    linkLabel: string;
    linkPlaceholder?: string;
    uploadLabel: string;
    uploadDescription?: string;
    checklist: string[];
}

// NEW: Output Portal form config (Step 4 - Editor submits finished content)
export interface OutputPortalFormConfig {
    linkLabel: string;
    linkPlaceholder?: string;
    uploadLabel: string;
    uploadDescription?: string;
    checklist: string[];
}

export interface ProtocolRequirementResponse {
    id: string;
    projectId: string;
    stepId: number;
    payload: 
        | ChecklistPayload 
        | LinkInputPayload 
        | VideoLibraryQCPayload 
        | ClientSubmissionPayload 
        | IngestionPortalPayload 
        | OutputPortalPayload
        | Record<string, unknown>;
    completedAt?: string;
    updatedAt: string;
}

export interface ChecklistPayload {
    checks?: Record<string, boolean>;
}

export interface LinkInputPayload {
    link?: string;
}

export interface VideoLibraryQCPayload {
    decisions?: Record<string, 'approved' | 'rejected' | 'pending' | 'flagged'>;
}

// NEW: Client Submission payload (Step 1)
export interface ClientSubmissionPayload {
    mode: 'media_hub' | 'drive_link';
    driveLink?: string;
    mediaHubFileIds?: string[];
    submittedAt?: string;
}

// NEW: Ingestion Portal payload (Step 2)
export interface IngestionPortalPayload {
    mode: 'drive_link' | 'upload';
    driveLink?: string;
    uploadedFileIds?: string[];
    checklist?: Record<string, boolean>;
}

// NEW: Output Portal payload (Step 4 - Editor submits finished content)
export interface OutputPortalPayload {
    mode: 'drive_link' | 'upload';
    driveLink?: string;
    uploadedFileIds?: string[];
    checklist?: Record<string, boolean>;
    submittedAt?: string;
}

export interface ProjectMilestone {
    id: string;
    projectId: string;
    title: string;
    description?: string;
    targetDate?: string;
    completedAt?: string;
    status: 'pending' | 'in_progress' | 'completed';
    createdAt: string;
}

export interface WebhookConfig {
    id: string;
    url: string;
    eventType: string;
    isActive: boolean;
    createdAt: string;
}

// --- VIDEO CONTENT ---
export interface LongFormVideo {
    id: string;
    projectId: string;
    title: string;
    thumbnailUrl?: string;
    duration: number; // seconds
    uploadDate: string;
    driveUrl?: string;
    status: 'processing' | 'ready' | 'archived';
}

export interface ShortFormVideo {
    id: string;
    projectId: string;
    thumbnailUrl?: string;
    duration: number; // seconds
    platform: 'Instagram Reel' | 'TikTok' | 'YouTube Short' | 'Instagram Story' | 'LinkedIn' | 'X';
    uploadDate: string;
    driveUrl?: string;
    status: 'editing' | 'review' | 'approved' | 'delivered';
    captionText?: string;
}

// --- CLIENT NOTES ---
export interface ClientNote {
    id: string;
    projectId: string;
    userId: string;
    content: string;
    isFromClient: boolean;
    isRead: boolean;
    createdAt: string;
    // Joined fields
    authorName?: string;
    authorEmail?: string;
}

// --- MEDIA ---
export interface MediaSource {
    id: string;
    accountId: string;
    projectId: string;
    title: string;
    ingestionMethod: 'drive' | 'upload';
    driveUrl?: string;
    minutes: number;
    notes?: string;
    status: 'submitted' | 'ingested' | 'needs_info' | 'processing';
    createdAt: string;
}

export interface MediaDeliverable {
    id: string;
    accountId: string;
    projectId: string;
    sourceId?: string;
    type: 'clip' | 'montage' | 'longform';
    title: string;
    durationSeconds: number;
    driveUrl: string;
    status: 'editing' | 'review' | 'delivered';
    captionText?: string;
    hashtags?: string;
    thumbnailUrls: string[];
    createdAt: string;
}

// --- BILLING & LEDGER ---
export type LedgerEventType =
    | 'subscription_base'
    | 'clip_delivery'
    | 'rush_clip'
    | 'overage_minutes'
    | 'extra_clip'
    | 'distribution_post'
    | 'seo_short_week'
    | 'seo_longform'
    | 'setup_fee'
    | 'adjustment';

export interface UsageLedger {
    id: string;
    accountId: string;
    projectId?: string;
    periodKey: string; // YYYY-MM
    eventType: LedgerEventType;
    qty: number;
    unitPrice: number;
    amount: number;
    meta?: any;
    createdAt: string;
}

export interface Invoice {
    id: string;
    accountId: string;
    invoiceNumber: string; // added for display
    periodKey: string;
    periodStart: string;
    periodEnd: string;
    dueDate: string; // added for display
    status: 'draft' | 'due' | 'paid' | 'overdue' | 'void';
    subtotal: number;
    taxes: number; // added for display
    total: number;
    paymentProvider: 'helcim';
    helcimTransactionId?: string | null;
    paymentLinkUrl: string | null;
    createdAt: string;
}

export interface InvoiceLineItem {
    id: string;
    invoiceId: string;
    type: 'subscription' | 'rush' | 'overage' | 'extra_clip' | 'distribution' | 'seo' | 'setup' | 'adjustment';
    label: string;
    qty: number;
    unitPrice: number;
    amount: number;
    notes?: string;
    sourceRefs: string[]; // usageLedger ids
}
