import { supabase } from '@/integrations/supabase/client';
import { mapProfileRow, mapProfileToUpdate, type Profile } from '@/integrations/supabase/mappers';

export async function getOrCreateProfile(userId: string): Promise<Profile | null> {
    try {
        // Try to fetch existing profile
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('user_id', userId)
            .single();

        if (error) {
            if (error.code === 'PGRST116') {
                // Profile doesn't exist - this should be created by trigger
                // Wait a moment and retry (trigger might be running)
                await new Promise(resolve => setTimeout(resolve, 1000));

                const { data: retryData, error: retryError } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('user_id', userId)
                    .single();

                if (retryError) {
                    console.error('Profile not found after retry:', retryError);
                    return null;
                }
                return retryData ? mapProfileRow(retryData) : null;
            }
            throw error;
        }

        return data ? mapProfileRow(data) : null;
    } catch (error) {
        console.error('Error fetching profile:', error);
        return null;
    }
}

export async function updateProfile(
    userId: string,
    updates: Partial<Profile>
): Promise<Profile | null> {
    try {
        const dbUpdates = mapProfileToUpdate(updates);

        const { data, error } = await (supabase
            .from('profiles') as any)
            .update(dbUpdates)
            .eq('user_id', userId)
            .select()
            .single();

        if (error) throw error;
        return data ? mapProfileRow(data) : null;
    } catch (error) {
        console.error('Error updating profile:', error);
        throw error;
    }
}

export async function updatePreferences(
    userId: string,
    preferences: {
        emailNotifications?: boolean;
        marketingEmails?: boolean;
        weeklyDigest?: boolean;
    }
): Promise<void> {
    try {
        const { error } = await (supabase
            .from('profiles') as any)
            .update({
                email_notifications: preferences.emailNotifications,
                marketing_emails: preferences.marketingEmails,
                weekly_digest: preferences.weeklyDigest,
                updated_at: new Date().toISOString(),
            })
            .eq('user_id', userId);

        if (error) throw error;
    } catch (error) {
        console.error('Error updating preferences:', error);
        throw error;
    }
}

export async function listEditors(): Promise<Profile[]> {
    try {
        // Try the editors_list view first (includes active project count)
        const { data: viewData, error: viewError } = await supabase
            .from('editors_list')
            .select('*');

        if (!viewError && viewData && viewData.length > 0) {
            return viewData.map((row: any) => ({
                id: row.id,
                userId: row.user_id,
                accountId: '', // Not included in view
                fullName: row.full_name,
                displayName: row.display_name,
                email: row.email,
                companyName: null,
                timezone: 'America/New_York',
                role: row.role,
                avatarUrl: row.avatar_url,
                emailNotifications: true,
                marketingEmails: false,
                weeklyDigest: true,
                clipsPerWeek: null,
                createdAt: '',
                updatedAt: '',
                activeProjects: row.active_projects // Bonus field from view
            } as Profile & { activeProjects?: number }));
        }

        // Fallback to direct query
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .in('role', ['editor', 'admin'])
            .order('full_name', { ascending: true, nullsFirst: false });

        if (error) {
            console.error('Error listing editors:', error);
            throw error;
        }
        
        return (data || []).map(mapProfileRow);
    } catch (error) {
        console.error('Error listing editors:', error);
        return [];
    }
}

export async function promoteToEditor(userId: string): Promise<boolean> {
    try {
        const { error } = await supabase
            .from('profiles')
            .update({ role: 'editor', updated_at: new Date().toISOString() })
            .eq('user_id', userId);

        if (error) throw error;
        return true;
    } catch (error) {
        console.error('Error promoting to editor:', error);
        return false;
    }
}
