import { supabase } from './supabaseClient';
import type { ScheduledPost, NewScheduledPost } from '../types/features';
import { AppError, handleDatabaseError } from './errorHandling';
import { logger } from './logger';

/**
 * Schedule a new social media post
 */
export async function schedulePost(post: NewScheduledPost): Promise<ScheduledPost> {
  try {
    logger.info('Scheduling social media post', {
      platform: post.platform,
      scheduled_time: post.scheduled_time,
    });

    const { data, error } = await supabase
      .from('scheduled_posts')
      .insert(post)
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('Failed to schedule post', 'POST_SCHEDULE_FAILED', 500);
    }

    logger.info('Post scheduled successfully', { id: data.id });
    return data;
  } catch (error) {
    logger.error('Error scheduling post', { error, post });
    throw error;
  }
}

/**
 * Get scheduled posts for a deliverable or account
 */
export async function getScheduledPosts(
  filters?: {
    deliverableId?: string;
    accountId?: string;
    status?: ScheduledPost['status'];
    platform?: ScheduledPost['platform'];
  }
): Promise<ScheduledPost[]> {
  try {
    logger.info('Fetching scheduled posts', filters);

    let query = supabase
      .from('scheduled_posts')
      .select('*')
      .order('scheduled_time', { ascending: true });

    if (filters?.deliverableId) {
      query = query.eq('deliverable_id', filters.deliverableId);
    }
    if (filters?.accountId) {
      query = query.eq('account_id', filters.accountId);
    }
    if (filters?.status) {
      query = query.eq('status', filters.status);
    }
    if (filters?.platform) {
      query = query.eq('platform', filters.platform);
    }

    const { data, error } = await query;

    if (error) throw handleDatabaseError(error);
    return data || [];
  } catch (error) {
    logger.error('Error fetching scheduled posts', { error, filters });
    throw error;
  }
}

/**
 * Get a single scheduled post by ID
 */
export async function getScheduledPost(id: string): Promise<ScheduledPost | null> {
  try {
    const { data, error } = await supabase
      .from('scheduled_posts')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw handleDatabaseError(error);
    return data;
  } catch (error) {
    logger.error('Error fetching scheduled post', { error, id });
    throw error;
  }
}

/**
 * Update a scheduled post
 */
export async function updateScheduledPost(
  id: string,
  updates: Partial<Omit<ScheduledPost, 'id' | 'created_at'>>
): Promise<ScheduledPost> {
  try {
    logger.info('Updating scheduled post', { id });

    const { data, error } = await supabase
      .from('scheduled_posts')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('Scheduled post not found', 'POST_NOT_FOUND', 404);
    }

    logger.info('Scheduled post updated', { id });
    return data;
  } catch (error) {
    logger.error('Error updating scheduled post', { error, id });
    throw error;
  }
}

/**
 * Cancel a scheduled post
 */
export async function cancelScheduledPost(id: string): Promise<ScheduledPost> {
  try {
    logger.info('Cancelling scheduled post', { id });

    return await updateScheduledPost(id, { status: 'cancelled' });
  } catch (error) {
    logger.error('Error cancelling scheduled post', { error, id });
    throw error;
  }
}

/**
 * Delete a scheduled post
 */
export async function deleteScheduledPost(id: string): Promise<void> {
  try {
    logger.info('Deleting scheduled post', { id });

    const { error } = await supabase.from('scheduled_posts').delete().eq('id', id);

    if (error) throw handleDatabaseError(error);

    logger.info('Scheduled post deleted', { id });
  } catch (error) {
    logger.error('Error deleting scheduled post', { error, id });
    throw error;
  }
}

/**
 * Get posts due for publishing (for worker/cron job)
 */
export async function getPostsDueForPublishing(): Promise<ScheduledPost[]> {
  try {
    const now = new Date().toISOString();

    const { data, error } = await supabase
      .from('scheduled_posts')
      .select('*')
      .eq('status', 'scheduled')
      .lte('scheduled_time', now)
      .order('scheduled_time', { ascending: true });

    if (error) throw handleDatabaseError(error);
    return data || [];
  } catch (error) {
    logger.error('Error fetching posts due for publishing', { error });
    throw error;
  }
}

/**
 * Mark post as publishing
 */
export async function markPostAsPublishing(id: string): Promise<ScheduledPost> {
  return updateScheduledPost(id, { status: 'publishing' });
}

/**
 * Mark post as published
 */
export async function markPostAsPublished(
  id: string,
  publishedUrl: string
): Promise<ScheduledPost> {
  return updateScheduledPost(id, {
    status: 'published',
    published_url: publishedUrl,
    published_at: new Date().toISOString(),
  });
}

/**
 * Mark post as failed
 */
export async function markPostAsFailed(
  id: string,
  errorMessage: string
): Promise<ScheduledPost> {
  try {
    const currentPost = await getScheduledPost(id);
    if (!currentPost) {
      throw new AppError('Post not found', 'POST_NOT_FOUND', 404);
    }

    const retryCount = currentPost.retry_count + 1;
    const shouldRetry = retryCount < currentPost.max_retries;

    return await updateScheduledPost(id, {
      status: shouldRetry ? 'scheduled' : 'failed',
      error_message: errorMessage,
      retry_count: retryCount,
    });
  } catch (error) {
    logger.error('Error marking post as failed', { error, id });
    throw error;
  }
}
