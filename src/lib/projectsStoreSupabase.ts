import { supabase } from '@/integrations/supabase/client';
import { Project } from './types';
import { mapProjectRow } from '@/integrations/supabase/mappers';

/**
 * Supabase-powered project store
 * Replaces localStorage with database queries
 */

export async function listProjects(accountId?: string): Promise<Project[]> {
    try {
        let query = supabase
            .from('projects')
            .select(`
                *,
                accounts(company_name, email, plan)
            `);

        if (accountId) {
            query = query.eq('account_id', accountId);
        }

        const { data, error } = await query.order('created_at', { ascending: false });

        if (error) {
            console.error('Error fetching projects:', error);
            return [];
        }

        return (data || []).map((row: any) => ({
            ...mapProjectRow(row),
            clientName: row.accounts?.company_name,
            clientEmail: row.accounts?.email,
            clientPlan: row.accounts?.plan
        }));
    } catch (error) {
        console.error('Error fetching projects:', error);
        return [];
    }
}

export async function saveProject(p: Project, accountId: string): Promise<Project | null> {
    try {
        // Convert camelCase to snake_case for DB
        const dbRow = {
            name: p.name,
            account_id: accountId,
            content_type: p.contentType,
            frequency: p.frequency,
            primary_format: p.primaryFormat,
            topic: p.topic,
            primary_goal: p.primaryGoal,
            audience: p.audience,
            hook_style: p.hookStyle,
            ingestion_method: p.ingestionMethod,
            drive_link: p.driveLink,
            deliverables_dest: p.deliverablesDest,
            has_archive: p.hasArchive,
            archive_hours: p.archiveHours,
            est_minutes_per_week: p.estMinutesPerWeek,
            avg_session_length: p.avgSessionLength,
            rush_short_enabled: p.rushShortEnabled,
            rush_long_enabled: p.rushLongEnabled,
            dist_mode: p.distMode,
            dist_platforms: p.distPlatforms,
            distribution_status: p.distributionStatus,
            oauth_connected: p.oauthConnected,
            pending_access: p.pendingAccess,
            calendar_enabled: p.calendarEnabled,
            status: p.status,
            editor_id: p.editorId,
            assigned_editor_name: p.assignedEditorName,
            pipeline_step: p.pipelineStep,
            estimated_clips: p.estimatedClips,
            delivered_clips: p.deliveredClips,
            client_email: p.clientEmail,
            updated_at: new Date().toISOString(),
            // Command Center Fields
            health_status: p.healthStatus,
            priority: p.priority,
            sla_due_date: p.slaDueDate
        };

        // Check if project exists
        const { data: existing } = await supabase
            .from('projects')
            .select('id')
            .eq('id', p.id)
            .single();

        if (existing) {
            // Update existing project
            const { data, error } = await supabase
                .from('projects')
                .update(dbRow as any)
                .eq('id', p.id)
                .select()
                .single();

            if (error) throw error;
            return mapProjectRow(data);
        } else {
            // Insert new project
            const { data, error } = await supabase
                .from('projects')
                .insert([{
                    ...dbRow,
                    id: p.id // Keep the ID from the frontend if it's already set (e.g. crypto.randomUUID())
                }] as any)
                .select()
                .single();

            if (error) throw error;
            return mapProjectRow(data);
        }
    } catch (error) {
        console.error('Error saving project:', error);
        throw error;
    }
}

export async function getProject(id: string): Promise<Project | undefined> {
    try {
        const { data, error } = await supabase
            .from('projects')
            .select('*')
            .eq('id', id)
            .single();

        if (error) {
            console.error('Error fetching project:', error);
            return undefined;
        }

        return data ? mapProjectRow(data) : undefined;
    } catch (error) {
        console.error('Error fetching project:', error);
        return undefined;
    }
}

export async function deleteProject(id: string): Promise<boolean> {
    try {
        const { error } = await supabase
            .from('projects')
            .delete()
            .eq('id', id);

        if (error) throw error;
        return true;
    } catch (error) {
        console.error('Error deleting project:', error);
        return false;
    }
}
