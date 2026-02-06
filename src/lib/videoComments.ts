import { supabase } from './supabaseClient';
import type { VideoComment, NewVideoComment, ActiveViewer } from '../types/features';
import { AppError, handleDatabaseError } from './errorHandling';
import { logger } from './logger';

/**
 * Add a comment to a video at a specific timestamp
 */
export async function addComment(comment: NewVideoComment): Promise<VideoComment> {
  try {
    logger.info('Adding video comment', {
      deliverable_id: comment.deliverable_id,
      timestamp: comment.timestamp_seconds,
    });

    // Validate timestamp
    if (comment.timestamp_seconds < 0) {
      throw new AppError('Timestamp cannot be negative', 'INVALID_TIMESTAMP', 400);
    }

    const { data, error } = await supabase
      .from('video_comments')
      .insert(comment)
      .select('*')
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('Failed to add comment', 'COMMENT_CREATE_FAILED', 500);
    }

    logger.info('Comment added', { id: data.id });
    return data;
  } catch (error) {
    logger.error('Error adding comment', { error, comment });
    throw error;
  }
}

/**
 * Get all comments for a deliverable
 */
export async function getComments(deliverableId: string): Promise<VideoComment[]> {
  try {
    const { data, error } = await supabase
      .from('video_comments')
      .select(`
        *,
        profiles:user_id (
          full_name,
          avatar_url
        ),
        resolver:resolved_by (
          full_name
        )
      `)
      .eq('deliverable_id', deliverableId)
      .is('parent_comment_id', null)
      .order('timestamp_seconds', { ascending: true });

    if (error) throw handleDatabaseError(error);

    // Get replies for each comment
    const comments = await Promise.all(
      (data || []).map(async (comment: any) => {
        const replies = await getReplies(comment.id);

        return {
          ...comment,
          user_name: comment.profiles?.full_name || 'Unknown',
          user_avatar: comment.profiles?.avatar_url,
          replies,
        };
      })
    );

    return comments;
  } catch (error) {
    logger.error('Error fetching comments', { error, deliverableId });
    throw error;
  }
}

/**
 * Get replies to a comment
 */
export async function getReplies(parentCommentId: string): Promise<VideoComment[]> {
  try {
    const { data, error } = await supabase
      .from('video_comments')
      .select(`
        *,
        profiles:user_id (
          full_name,
          avatar_url
        )
      `)
      .eq('parent_comment_id', parentCommentId)
      .order('created_at', { ascending: true });

    if (error) throw handleDatabaseError(error);

    return (data || []).map((comment: any) => ({
      ...comment,
      user_name: comment.profiles?.full_name || 'Unknown',
      user_avatar: comment.profiles?.avatar_url,
    }));
  } catch (error) {
    logger.error('Error fetching replies', { error, parentCommentId });
    throw error;
  }
}

/**
 * Reply to a comment
 */
export async function replyToComment(
  parentId: string,
  userId: string,
  text: string
): Promise<VideoComment> {
  try {
    // Get parent comment to get deliverable_id and timestamp
    const { data: parentComment, error: parentError } = await supabase
      .from('video_comments')
      .select('deliverable_id, timestamp_seconds')
      .eq('id', parentId)
      .single();

    if (parentError) throw handleDatabaseError(parentError);
    if (!parentComment) {
      throw new AppError('Parent comment not found', 'COMMENT_NOT_FOUND', 404);
    }

    return await addComment({
      deliverable_id: parentComment.deliverable_id,
      user_id: userId,
      timestamp_seconds: parentComment.timestamp_seconds,
      comment_text: text,
      parent_comment_id: parentId,
    });
  } catch (error) {
    logger.error('Error replying to comment', { error, parentId });
    throw error;
  }
}

/**
 * Resolve a comment
 */
export async function resolveComment(commentId: string, userId: string): Promise<VideoComment> {
  try {
    logger.info('Resolving comment', { commentId, userId });

    const { data, error } = await supabase
      .from('video_comments')
      .update({
        is_resolved: true,
        resolved_at: new Date().toISOString(),
        resolved_by: userId,
      })
      .eq('id', commentId)
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('Comment not found', 'COMMENT_NOT_FOUND', 404);
    }

    logger.info('Comment resolved', { commentId });
    return data;
  } catch (error) {
    logger.error('Error resolving comment', { error, commentId });
    throw error;
  }
}

/**
 * Unresolve a comment
 */
export async function unresolveComment(commentId: string): Promise<VideoComment> {
  try {
    logger.info('Unresolving comment', { commentId });

    const { data, error } = await supabase
      .from('video_comments')
      .update({
        is_resolved: false,
        resolved_at: null,
        resolved_by: null,
      })
      .eq('id', commentId)
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('Comment not found', 'COMMENT_NOT_FOUND', 404);
    }

    logger.info('Comment unresolved', { commentId });
    return data;
  } catch (error) {
    logger.error('Error unresolving comment', { error, commentId });
    throw error;
  }
}

/**
 * Update a comment
 */
export async function updateComment(commentId: string, text: string): Promise<VideoComment> {
  try {
    const { data, error } = await supabase
      .from('video_comments')
      .update({
        comment_text: text,
        updated_at: new Date().toISOString(),
      })
      .eq('id', commentId)
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('Comment not found', 'COMMENT_NOT_FOUND', 404);
    }

    return data;
  } catch (error) {
    logger.error('Error updating comment', { error, commentId });
    throw error;
  }
}

/**
 * Delete a comment
 */
export async function deleteComment(commentId: string): Promise<void> {
  try {
    logger.info('Deleting comment', { commentId });

    const { error } = await supabase.from('video_comments').delete().eq('id', commentId);

    if (error) throw handleDatabaseError(error);

    logger.info('Comment deleted', { commentId });
  } catch (error) {
    logger.error('Error deleting comment', { error, commentId });
    throw error;
  }
}

/**
 * Update active viewer status
 */
export async function updateViewerStatus(
  deliverableId: string,
  userId: string,
  currentTimestamp?: number
): Promise<ActiveViewer> {
  try {
    const { data, error } = await supabase
      .from('active_viewers')
      .upsert(
        {
          deliverable_id: deliverableId,
          user_id: userId,
          last_seen_at: new Date().toISOString(),
          current_timestamp_seconds: currentTimestamp,
        },
        { onConflict: 'deliverable_id,user_id' }
      )
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    return data;
  } catch (error) {
    logger.error('Error updating viewer status', { error, deliverableId, userId });
    throw error;
  }
}

/**
 * Get active viewers for a deliverable
 */
export async function getActiveViewers(deliverableId: string): Promise<ActiveViewer[]> {
  try {
    // Get viewers active in last 5 minutes
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();

    const { data, error } = await supabase
      .from('active_viewers')
      .select(`
        *,
        profiles:user_id (
          full_name,
          avatar_url
        )
      `)
      .eq('deliverable_id', deliverableId)
      .gte('last_seen_at', fiveMinutesAgo);

    if (error) throw handleDatabaseError(error);

    return (data || []).map((viewer: any) => ({
      ...viewer,
      user_name: viewer.profiles?.full_name || 'Unknown',
      user_avatar: viewer.profiles?.avatar_url,
    }));
  } catch (error) {
    logger.error('Error fetching active viewers', { error, deliverableId });
    throw error;
  }
}

/**
 * Remove viewer from active list
 */
export async function removeViewer(deliverableId: string, userId: string): Promise<void> {
  try {
    const { error } = await supabase
      .from('active_viewers')
      .delete()
      .eq('deliverable_id', deliverableId)
      .eq('user_id', userId);

    if (error) throw handleDatabaseError(error);
  } catch (error) {
    logger.error('Error removing viewer', { error, deliverableId, userId });
    throw error;
  }
}

/**
 * Subscribe to real-time comments
 */
export function subscribeToComments(
  deliverableId: string,
  callback: (comment: VideoComment) => void
) {
  return supabase
    .channel(`comments:${deliverableId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'video_comments',
        filter: `deliverable_id=eq.${deliverableId}`,
      },
      (payload) => {
        callback(payload.new as VideoComment);
      }
    )
    .subscribe();
}

/**
 * Subscribe to real-time active viewers
 */
export function subscribeToViewers(
  deliverableId: string,
  callback: (viewers: ActiveViewer[]) => void
) {
  return supabase
    .channel(`viewers:${deliverableId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'active_viewers',
        filter: `deliverable_id=eq.${deliverableId}`,
      },
      async () => {
        // Fetch updated viewer list
        const viewers = await getActiveViewers(deliverableId);
        callback(viewers);
      }
    )
    .subscribe();
}
