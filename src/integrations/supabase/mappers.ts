import { Project, MediaSource, MediaDeliverable } from '@/lib/types';
import type { Database } from './types';

/**
 * DB -> UI Mappers
 * Maps snake_case database rows to camelCase frontend interfaces.
 */

type ProfileRow = Database['public']['Tables']['profiles']['Row'];
type ProfileUpdate = Database['public']['Tables']['profiles']['Update'];

export interface Profile {
    id: string;
    userId: string;
    accountId: string;
    fullName: string | null;
    displayName: string | null;
    email: string | null;
    companyName: string | null;
    timezone: string;
    role: string;
    avatarUrl: string | null;
    emailNotifications: boolean;
    marketingEmails: boolean;
    weeklyDigest: boolean;
    clipsPerWeek: number | null;
    createdAt: string;
    updatedAt: string;
}

export const mapProfileRow = (row: ProfileRow): Profile => ({
    id: row.id,
    userId: row.user_id,
    accountId: row.account_id,
    fullName: row.full_name,
    displayName: row.display_name,
    email: (row as any).email ?? null,
    companyName: row.company_name,
    timezone: row.timezone,
    role: row.role,
    avatarUrl: row.avatar_url,
    emailNotifications: row.email_notifications,
    marketingEmails: row.marketing_emails,
    weeklyDigest: row.weekly_digest,
    clipsPerWeek: row.clips_per_week,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
});

export const mapProfileToUpdate = (profile: Partial<Profile>): ProfileUpdate => ({
    full_name: profile.fullName,
    display_name: profile.displayName,
    company_name: profile.companyName,
    timezone: profile.timezone,
    avatar_url: profile.avatarUrl,
    email_notifications: profile.emailNotifications,
    marketing_emails: profile.marketingEmails,
    weekly_digest: profile.weeklyDigest,
    updated_at: new Date().toISOString(),
});

export const mapProjectRow = (row: any): Project => ({
    id: row.id,
    accountId: row.account_id,
    name: row.name,
    contentType: row.content_type || 'other',
    frequency: row.frequency || 'weekly',
    primaryFormat: row.primary_format || 'short',
    topic: row.topic || '',
    primaryGoal: row.primary_goal || 'grow_audience',
    audience: row.audience,
    hookStyle: row.hook_style,
    ingestionMethod: row.ingestion_method || 'upload',
    driveLink: row.drive_link,
    deliverablesDest: row.deliverables_dest || 'same',
    hasArchive: row.has_archive || false,
    archiveHours: row.archive_hours || 0,
    estMinutesPerWeek: row.est_minutes_per_week || 60,
    avgSessionLength: row.avg_session_length,
    rushShortEnabled: row.rush_short_enabled || false,
    rushLongEnabled: row.rush_long_enabled || false,
    distMode: row.dist_mode || 'self',
    distPlatforms: row.dist_platforms || [],
    distributionStatus: row.distribution_status || 'self_serve',
    oauthConnected: row.oauth_connected || false,
    pendingAccess: row.pending_access || false,
    calendarEnabled: row.calendar_enabled || false,
    status: row.status === 'active' ? 'active' : 'draft',
    editorId: row.editor_id,
    assignedEditorName: row.assigned_editor_name,
    pipelineStep: row.pipeline_step || 1,
    estimatedClips: row.estimated_clips || 0,
    deliveredClips: row.delivered_clips || 0,
    clientName: row.client_name,
    clientEmail: row.client_email || row.accounts?.email,
    healthStatus: row.health_status,
    priority: row.priority === 'rush' ? 'rush' : 'normal',
    slaDueDate: row.sla_due_date,
    createdAt: row.created_at,
});

export const mapMediaSourceRow = (row: any): MediaSource => ({
    id: row.id,
    accountId: row.account_id,
    projectId: row.project_id,
    title: row.title || row.filename || "Untitled Source",
    ingestionMethod: row.ingestion_method || (row.storage_path?.startsWith('http') ? 'drive' : 'upload'),
    driveUrl: row.storage_path?.startsWith('http') ? row.storage_path : undefined,
    minutes: row.duration_seconds ? Math.round(row.duration_seconds / 60) : 0,
    notes: row.notes,
    status: row.status || 'submitted',
    createdAt: row.created_at,
});

export const mapDeliverableRow = (row: any): MediaDeliverable => ({
    id: row.id,
    accountId: row.account_id,
    projectId: row.project_id,
    sourceId: row.source_id,
    type: row.type || 'clip',
    title: row.title,
    durationSeconds: row.duration_seconds || 0,
    driveUrl: row.storage_path || '', // Mapping storage_path to driveUrl for the UI
    status: row.status || 'review',
    captionText: row.caption,
    hashtags: row.hashtags, // Note: hashtags might not be in DB yet, adding as placeholder
    thumbnailUrls: row.thumbnail_path ? [row.thumbnail_path] : (row.thumbnail_urls || []),
    createdAt: row.created_at,
});
