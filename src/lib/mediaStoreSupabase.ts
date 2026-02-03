import { supabase } from '@/integrations/supabase/client';
import { MediaSource, MediaDeliverable } from './types';
import { mapMediaSourceRow, mapDeliverableRow } from '@/integrations/supabase/mappers';

/**
 * List media sources for an account, optionally filtered by project
 */
export async function listMediaSources(
    accountId: string,
    projectId?: string
): Promise<MediaSource[]> {
    try {
        let query = supabase
            .from('media_sources')
            .select('*')
            .eq('account_id', accountId)
            .order('created_at', { ascending: false });

        if (projectId && projectId !== 'all') {
            query = query.eq('project_id', projectId);
        }

        const { data, error } = await query;

        if (error) {
            console.error('Error fetching media sources:', error);
            return [];
        }

        return (data || []).map(mapMediaSourceRow);
    } catch (error) {
        console.error('Error fetching media sources:', error);
        return [];
    }
}

/**
 * Save a media source (insert or update)
 */
export async function saveMediaSource(
    source: Partial<MediaSource>,
    accountId: string
): Promise<MediaSource | null> {
    try {
        // Convert camelCase to snake_case for DB
        const dbRow = {
            account_id: accountId,
            project_id: source.projectId,
            title: source.title,
            status: source.status,
            notes: source.notes,
            // Determine storage path / ingestion method
            storage_path: source.driveUrl || (source as any).storagePath,
            updated_at: new Date().toISOString()
        };

        // Check if source exists
        if (source.id) {
            const { data: existing } = await supabase
                .from('media_sources')
                .select('id')
                .eq('id', source.id)
                .single();

            if (existing) {
                // Update existing
                const { data, error } = await supabase
                    .from('media_sources')
                    .update(dbRow)
                    .eq('id', source.id)
                    .select()
                    .single();

                if (error) throw error;
                return mapMediaSourceRow(data);
            }
        }

        // Insert new
        const { data, error } = await supabase
            .from('media_sources')
            .insert([{ ...dbRow, id: source.id }])
            .select()
            .single();

        if (error) throw error;
        return mapMediaSourceRow(data);
    } catch (error) {
        console.error('Error saving media source:', error);
        return null;
    }
}

/**
 * Delete a media source
 */
export async function deleteMediaSource(id: string): Promise<boolean> {
    try {
        const { error } = await supabase
            .from('media_sources')
            .delete()
            .eq('id', id);

        if (error) throw error;
        return true;
    } catch (error) {
        console.error('Error deleting media source:', error);
        return false;
    }
}

/**
 * List media deliverables for an account, optionally filtered by project
 */
export async function listMediaDeliverables(
    accountId: string,
    projectId?: string
): Promise<MediaDeliverable[]> {
    try {
        let query = supabase
            .from('media_deliverables')
            .select('*')
            .eq('account_id', accountId)
            .order('created_at', { ascending: false });

        if (projectId && projectId !== 'all') {
            query = query.eq('project_id', projectId);
        }

        const { data, error } = await query;

        if (error) {
            console.error('Error fetching media deliverables:', error);
            return [];
        }

        return (data || []).map(mapDeliverableRow);
    } catch (error) {
        console.error('Error fetching media deliverables:', error);
        return [];
    }
}

/**
 * Save a media deliverable (insert or update)
 */
export async function saveMediaDeliverable(
    deliverable: Partial<MediaDeliverable>,
    accountId: string
): Promise<MediaDeliverable | null> {
    try {
        // Convert camelCase to snake_case for DB
        const dbRow = {
            account_id: accountId,
            project_id: deliverable.projectId,
            source_id: deliverable.sourceId,
            title: deliverable.title,
            type: deliverable.type,
            status: deliverable.status,
            caption: deliverable.captionText,
            storage_path: deliverable.driveUrl,
            thumbnail_path: deliverable.thumbnailUrls?.[0],
            updated_at: new Date().toISOString()
        };

        // Check if deliverable exists
        if (deliverable.id) {
            const { data: existing } = await supabase
                .from('media_deliverables')
                .select('id')
                .eq('id', deliverable.id)
                .single();

            if (existing) {
                // Update existing
                const { data, error } = await supabase
                    .from('media_deliverables')
                    .update(dbRow)
                    .eq('id', deliverable.id)
                    .select()
                    .single();

                if (error) throw error;
                return mapDeliverableRow(data);
            }
        }

        // Insert new
        const { data, error } = await supabase
            .from('media_deliverables')
            .insert([{ ...dbRow, id: deliverable.id }])
            .select()
            .single();

        if (error) throw error;
        return mapDeliverableRow(data);
    } catch (error) {
        console.error('Error saving media deliverable:', error);
        return null;
    }
}

/**
 * Delete a media deliverable
 */
export async function deleteMediaDeliverable(id: string): Promise<boolean> {
    try {
        const { error } = await supabase
            .from('media_deliverables')
            .delete()
            .eq('id', id);

        if (error) throw error;
        return true;
    } catch (error) {
        console.error('Error deleting media deliverable:', error);
        return false;
    }
}

/**
 * Get a single media source by ID
 */
export async function getMediaSource(id: string): Promise<MediaSource | null> {
    try {
        const { data, error } = await supabase
            .from('media_sources')
            .select('*')
            .eq('id', id)
            .single();

        if (error) throw error;
        return data ? mapMediaSourceRow(data) : null;
    } catch (error) {
        console.error('Error fetching media source:', error);
        return null;
    }
}

/**
 * Get a single media deliverable by ID
 */
export async function getMediaDeliverable(id: string): Promise<MediaDeliverable | null> {
    try {
        const { data, error } = await supabase
            .from('media_deliverables')
            .select('*')
            .eq('id', id)
            .single();

        if (error) throw error;
        return data ? mapDeliverableRow(data) : null;
    } catch (error) {
        console.error('Error fetching media deliverable:', error);
        return null;
    }
}

/**
 * Upload a file to Supabase Storage
 */
export async function uploadMediaFile(
    bucket: 'sources' | 'deliverables',
    file: File,
    accountId: string,
    projectId: string
): Promise<string | null> {
    try {
        const fileExt = file.name.split('.').pop();
        const fileName = `${accountId}/${projectId}/${crypto.randomUUID()}.${fileExt}`;

        const { data, error } = await supabase.storage
            .from(bucket)
            .upload(fileName, file);

        if (error) throw error;
        return data.path;
    } catch (error) {
        console.error(`Upload to ${bucket} failed:`, error);
        return null;
    }
}

/**
 * Generate a signed URL for a private storage file
 */
export async function getMediaSignedUrl(
    bucket: 'sources' | 'deliverables',
    path: string
): Promise<string | null> {
    try {
        const { data, error } = await supabase.storage
            .from(bucket)
            .createSignedUrl(path, 3600); // 1 hour expiry

        if (error) throw error;
        return data.signedUrl;
    } catch (error) {
        console.error('Failed to generate signed URL:', error);
        return null;
    }
}
