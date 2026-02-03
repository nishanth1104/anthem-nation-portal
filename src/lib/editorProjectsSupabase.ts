import { supabase } from "@/integrations/supabase/client";
import type {
    Project,
    LongFormVideo,
    ShortFormVideo,
    ClientNote,
    MediaDeliverable,
    ProtocolRequirementResponse,
} from "./types";

// ============ MAPPERS ============

function mapProjectRow(row: any): Project {
    return {
        id: row.id,
        accountId: row.account_id,
        name: row.name,
        contentType: row.content_type,
        frequency: row.frequency,
        primaryFormat: row.primary_format,
        topic: row.topic,
        primaryGoal: row.primary_goal,
        audience: row.audience,
        hookStyle: row.hook_style,
        ingestionMethod: row.ingestion_method,
        driveLink: row.drive_link,
        deliverablesDest: row.deliverables_dest,
        hasArchive: row.has_archive,
        archiveHours: row.archive_hours,
        estMinutesPerWeek: row.est_minutes_per_week,
        avgSessionLength: row.avg_session_length,
        rushShortEnabled: row.rush_short_enabled,
        rushLongEnabled: row.rush_long_enabled,
        distMode: row.dist_mode,
        distPlatforms: row.dist_platforms ?? [],
        distributionStatus: row.distribution_status,
        oauthConnected: row.oauth_connected,
        pendingAccess: row.pending_access,
        calendarEnabled: row.calendar_enabled,
        status: row.status,
        editorId: row.editor_id,
        assignedEditorName: row.assigned_editor_name,
        pipelineStep: row.pipeline_step ?? 1,
        estimatedClips: row.estimated_clips,
        deliveredClips: row.delivered_clips,
        clientName: row.client_name,
        clientEmail: row.client_email,
        clientPlan: row.client_plan,
        createdAt: row.created_at,
        healthStatus: row.health_status ?? 'on_track',
        priority: row.priority ?? 'normal',
        slaDueDate: row.sla_due_date,
    };
}

function mapLongFormVideoRow(row: any): LongFormVideo {
    return {
        id: row.id,
        projectId: row.project_id,
        title: row.title,
        thumbnailUrl: row.thumbnail_url,
        duration: row.duration ?? 0,
        uploadDate: row.upload_date,
        driveUrl: row.drive_url,
        status: row.status ?? 'processing',
    };
}

function mapShortFormVideoRow(row: any): ShortFormVideo {
    return {
        id: row.id,
        projectId: row.project_id,
        thumbnailUrl: row.thumbnail_url,
        duration: row.duration ?? 0,
        platform: row.platform,
        uploadDate: row.upload_date,
        driveUrl: row.drive_url,
        status: row.status ?? 'editing',
        captionText: row.caption_text,
    };
}

function mapClientNoteRow(row: any): ClientNote {
    return {
        id: row.id,
        projectId: row.project_id,
        userId: row.user_id,
        content: row.content,
        isFromClient: row.is_from_client,
        isRead: row.is_read,
        createdAt: row.created_at,
        authorName: row.profiles?.full_name ?? row.profiles?.display_name,
        authorEmail: row.profiles?.email,
    };
}

function mapDeliverableRow(row: any): MediaDeliverable {
    return {
        id: row.id,
        accountId: row.account_id,
        projectId: row.project_id,
        sourceId: row.source_id,
        type: row.type,
        title: row.title,
        durationSeconds: row.duration_seconds ?? 0,
        driveUrl: row.drive_url,
        status: row.status,
        captionText: row.caption_text,
        hashtags: row.hashtags,
        thumbnailUrls: row.thumbnail_urls ?? [],
        createdAt: row.created_at,
    };
}

// ============ PROJECT QUERIES ============

export async function listEditorProjects(editorId: string): Promise<Project[]> {
    const { data, error } = await (supabase as any)
        .from("projects")
        .select(`
            *,
            profiles:account_id (
                full_name,
                display_name,
                email
            )
        `)
        .eq("editor_id", editorId)
        .eq("status", "active")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("listEditorProjects error:", error);
        return [];
    }

    return (data ?? []).map((row: any) => ({
        ...mapProjectRow(row),
        clientName: row.profiles?.full_name ?? row.profiles?.display_name,
        clientEmail: row.profiles?.email,
    }));
}

export async function listAllActiveProjects(): Promise<Project[]> {
    // For admin/editors who can see all projects
    const { data, error } = await (supabase as any)
        .from("projects")
        .select("*")
        .eq("status", "active")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("listAllActiveProjects error:", error);
        return [];
    }

    return (data ?? []).map(mapProjectRow);
}

export async function getProjectWithDetails(projectId: string): Promise<{
    project: Project | null;
    longFormVideo: LongFormVideo | null;
    shortFormVideos: ShortFormVideo[];
    clientNotes: ClientNote[];
    deliverables: MediaDeliverable[];
    protocolResponses: Map<number, ProtocolRequirementResponse>;
}> {
    const [
        projectResult,
        longFormResult,
        shortFormResult,
        notesResult,
        deliverablesResult,
        responsesResult,
    ] = await Promise.all([
        (supabase as any).from("projects").select("*").eq("id", projectId).single(),
        (supabase as any).from("long_form_videos").select("*").eq("project_id", projectId).maybeSingle(),
        (supabase as any).from("short_form_videos").select("*").eq("project_id", projectId).order("upload_date", { ascending: false }),
        (supabase as any).from("client_notes").select(`*, profiles:user_id (full_name, display_name, email)`).eq("project_id", projectId).order("created_at", { ascending: false }),
        (supabase as any).from("media_deliverables").select("*").eq("project_id", projectId).order("created_at", { ascending: false }),
        (supabase as any).from("protocol_requirement_responses").select("*").eq("project_id", projectId),
    ]);

    // Map protocol responses to a Map
    const protocolResponses = new Map<number, ProtocolRequirementResponse>();
    if (responsesResult.data) {
        for (const row of responsesResult.data) {
            protocolResponses.set(row.step_id, {
                id: row.id,
                projectId: row.project_id,
                stepId: row.step_id,
                payload: row.payload ?? {},
                completedAt: row.completed_at,
                updatedAt: row.updated_at,
            });
        }
    }

    return {
        project: projectResult.data ? mapProjectRow(projectResult.data) : null,
        longFormVideo: longFormResult.data ? mapLongFormVideoRow(longFormResult.data) : null,
        shortFormVideos: (shortFormResult.data ?? []).map(mapShortFormVideoRow),
        clientNotes: (notesResult.data ?? []).map(mapClientNoteRow),
        deliverables: (deliverablesResult.data ?? []).map(mapDeliverableRow),
        protocolResponses,
    };
}

// ============ CLIENT NOTES ============

export async function createClientNote(
    projectId: string,
    userId: string,
    content: string,
    isFromClient: boolean = true
): Promise<ClientNote | null> {
    const { data, error } = await (supabase as any)
        .from("client_notes")
        .insert({
            project_id: projectId,
            user_id: userId,
            content,
            is_from_client: isFromClient,
        })
        .select()
        .single();

    if (error) {
        console.error("createClientNote error:", error);
        return null;
    }

    return data ? mapClientNoteRow(data) : null;
}

export async function markNoteAsRead(noteId: string): Promise<boolean> {
    const { error } = await (supabase as any)
        .from("client_notes")
        .update({ is_read: true })
        .eq("id", noteId);

    if (error) {
        console.error("markNoteAsRead error:", error);
        return false;
    }

    return true;
}

export async function getClientNotes(projectId: string): Promise<ClientNote[]> {
    const { data, error } = await (supabase as any)
        .from("client_notes")
        .select(`
            *,
            profiles:user_id (full_name, display_name, email)
        `)
        .eq("project_id", projectId)
        .order("created_at", { ascending: false });

    if (error) {
        console.error("getClientNotes error:", error);
        return [];
    }

    return (data ?? []).map(mapClientNoteRow);
}

export async function getUnreadNotesCount(projectId: string): Promise<number> {
    const { count, error } = await (supabase as any)
        .from("client_notes")
        .select("*", { count: "exact", head: true })
        .eq("project_id", projectId)
        .eq("is_read", false);

    if (error) {
        console.error("getUnreadNotesCount error:", error);
        return 0;
    }

    return count ?? 0;
}

// ============ VIDEO MANAGEMENT ============

export async function getLongFormVideo(projectId: string): Promise<LongFormVideo | null> {
    const { data, error } = await (supabase as any)
        .from("long_form_videos")
        .select("*")
        .eq("project_id", projectId)
        .maybeSingle();

    if (error) {
        console.error("getLongFormVideo error:", error);
        return null;
    }

    return data ? mapLongFormVideoRow(data) : null;
}

export async function getShortFormVideos(projectId: string): Promise<ShortFormVideo[]> {
    const { data, error } = await (supabase as any)
        .from("short_form_videos")
        .select("*")
        .eq("project_id", projectId)
        .order("upload_date", { ascending: false });

    if (error) {
        console.error("getShortFormVideos error:", error);
        return [];
    }

    return (data ?? []).map(mapShortFormVideoRow);
}

export async function createLongFormVideo(
    projectId: string,
    title: string,
    duration: number,
    driveUrl?: string,
    thumbnailUrl?: string
): Promise<LongFormVideo | null> {
    const { data, error } = await (supabase as any)
        .from("long_form_videos")
        .insert({
            project_id: projectId,
            title,
            duration,
            drive_url: driveUrl,
            thumbnail_url: thumbnailUrl,
            status: 'ready',
        })
        .select()
        .single();

    if (error) {
        console.error("createLongFormVideo error:", error);
        return null;
    }

    return data ? mapLongFormVideoRow(data) : null;
}

export async function createShortFormVideo(
    projectId: string,
    platform: ShortFormVideo['platform'],
    duration: number,
    driveUrl?: string,
    thumbnailUrl?: string,
    captionText?: string
): Promise<ShortFormVideo | null> {
    const { data, error } = await (supabase as any)
        .from("short_form_videos")
        .insert({
            project_id: projectId,
            platform,
            duration,
            drive_url: driveUrl,
            thumbnail_url: thumbnailUrl,
            caption_text: captionText,
            status: 'editing',
        })
        .select()
        .single();

    if (error) {
        console.error("createShortFormVideo error:", error);
        return null;
    }

    return data ? mapShortFormVideoRow(data) : null;
}

// ============ EMAIL NOTIFICATION ============

export async function sendClientNoteEmail(
    projectName: string,
    clientName: string,
    noteContent: string,
    projectId: string
): Promise<boolean> {
    // This will call an edge function or external API to send email
    // For now, we'll use a simple approach with a webhook or edge function
    
    try {
        // Option 1: Call Supabase Edge Function
        const { data, error } = await supabase.functions.invoke('notify-client-note', {
            body: {
                to: 'communications@theagsm.com',
                projectName,
                clientName,
                noteContent,
                projectId,
            },
        });

        if (error) {
            console.error("sendClientNoteEmail edge function error:", error);
            return false;
        }

        return true;
    } catch (err) {
        console.error("sendClientNoteEmail error:", err);
        return false;
    }
}

// ============ PROJECT UPDATES ============

export async function advanceProjectStep(projectId: string): Promise<boolean> {
    // Get current step
    const { data: project, error: fetchError } = await (supabase as any)
        .from("projects")
        .select("pipeline_step")
        .eq("id", projectId)
        .single();

    if (fetchError || !project) {
        console.error("advanceProjectStep fetch error:", fetchError);
        return false;
    }

    const currentStep = project.pipeline_step ?? 1;
    if (currentStep >= 5) {
        console.log("Project already at final step");
        return true;
    }

    const { error: updateError } = await (supabase as any)
        .from("projects")
        .update({ pipeline_step: currentStep + 1 })
        .eq("id", projectId);

    if (updateError) {
        console.error("advanceProjectStep update error:", updateError);
        return false;
    }

    return true;
}
