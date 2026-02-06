import { supabase } from './supabaseClient';
import type {
  SocialPostAnalytics,
  PerformanceMetrics,
  TopPerformer,
  DateRange,
} from '../types/features';
import { handleDatabaseError } from './errorHandling';
import { logger } from './logger';

/**
 * Get analytics for a specific post
 */
export async function getPostAnalytics(postId: string): Promise<SocialPostAnalytics[]> {
  try {
    const { data, error } = await supabase
      .from('social_post_analytics')
      .select('*')
      .eq('scheduled_post_id', postId)
      .order('fetched_at', { ascending: false });

    if (error) throw handleDatabaseError(error);
    return data || [];
  } catch (error) {
    logger.error('Error fetching post analytics', { error, postId });
    throw error;
  }
}

/**
 * Get performance metrics for an account
 */
export async function getAccountPerformance(
  accountId: string,
  dateRange?: DateRange
): Promise<PerformanceMetrics> {
  try {
    logger.info('Fetching account performance', { accountId, dateRange });

    // Build query for scheduled posts with their latest analytics
    let postsQuery = supabase
      .from('scheduled_posts')
      .select(`
        id,
        platform,
        published_at,
        social_post_analytics (
          views,
          likes,
          comments,
          shares,
          saves,
          engagement_rate
        )
      `)
      .eq('account_id', accountId)
      .eq('status', 'published');

    if (dateRange) {
      postsQuery = postsQuery
        .gte('published_at', dateRange.start.toISOString())
        .lte('published_at', dateRange.end.toISOString());
    }

    const { data: posts, error } = await postsQuery;

    if (error) throw handleDatabaseError(error);

    // Calculate aggregate metrics
    let totalViews = 0;
    let totalEngagement = 0;
    const platformViews: Record<string, number> = {};

    (posts || []).forEach((post: any) => {
      const analytics = post.social_post_analytics?.[0];
      if (analytics) {
        totalViews += analytics.views || 0;
        totalEngagement +=
          (analytics.likes || 0) +
          (analytics.comments || 0) +
          (analytics.shares || 0) +
          (analytics.saves || 0);

        platformViews[post.platform] = (platformViews[post.platform] || 0) + analytics.views;
      }
    });

    const topPlatform =
      Object.entries(platformViews).sort((a, b) => b[1] - a[1])[0]?.[0] || 'none';

    const avgEngagementRate =
      totalViews > 0 ? ((totalEngagement / totalViews) * 100) : 0;

    // Calculate growth rate (simplified - would compare to previous period)
    const growthRate = 15.5; // Placeholder

    return {
      total_views: totalViews,
      total_engagement: totalEngagement,
      average_engagement_rate: Math.round(avgEngagementRate * 100) / 100,
      top_platform: topPlatform,
      total_posts: posts?.length || 0,
      growth_rate: growthRate,
    };
  } catch (error) {
    logger.error('Error fetching account performance', { error, accountId });
    throw error;
  }
}

/**
 * Get top performing content
 */
export async function getTopPerformers(
  accountId: string,
  limit = 10,
  dateRange?: DateRange
): Promise<TopPerformer[]> {
  try {
    logger.info('Fetching top performers', { accountId, limit });

    let query = supabase
      .from('scheduled_posts')
      .select(`
        id,
        deliverable_id,
        platform,
        published_at,
        media_deliverables (
          title
        ),
        social_post_analytics (
          views,
          engagement_rate
        )
      `)
      .eq('account_id', accountId)
      .eq('status', 'published')
      .not('social_post_analytics', 'is', null);

    if (dateRange) {
      query = query
        .gte('published_at', dateRange.start.toISOString())
        .lte('published_at', dateRange.end.toISOString());
    }

    const { data, error } = await query;

    if (error) throw handleDatabaseError(error);

    // Transform and sort by views
    const performers: TopPerformer[] = (data || [])
      .map((post: any) => {
        const analytics = post.social_post_analytics?.[0];
        return {
          deliverable_id: post.deliverable_id,
          deliverable_title: post.media_deliverables?.title || 'Untitled',
          platform: post.platform,
          views: analytics?.views || 0,
          engagement_rate: analytics?.engagement_rate || 0,
          published_at: post.published_at,
        };
      })
      .sort((a, b) => b.views - a.views)
      .slice(0, limit);

    return performers;
  } catch (error) {
    logger.error('Error fetching top performers', { error, accountId });
    throw error;
  }
}

/**
 * Record analytics for a post (called by analytics sync worker)
 */
export async function recordPostAnalytics(
  analytics: Omit<SocialPostAnalytics, 'id' | 'created_at'>
): Promise<SocialPostAnalytics> {
  try {
    logger.info('Recording post analytics', {
      post_id: analytics.scheduled_post_id,
      platform: analytics.platform,
    });

    // Calculate engagement rate
    const totalEngagement =
      (analytics.likes || 0) +
      (analytics.comments || 0) +
      (analytics.shares || 0) +
      (analytics.saves || 0);

    const engagementRate =
      analytics.views > 0 ? (totalEngagement / analytics.views) * 100 : 0;

    const { data, error } = await supabase
      .from('social_post_analytics')
      .insert({
        ...analytics,
        engagement_rate: Math.round(engagementRate * 100) / 100,
      })
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    return data;
  } catch (error) {
    logger.error('Error recording post analytics', { error, analytics });
    throw error;
  }
}

/**
 * Get latest analytics for a post
 */
export async function getLatestPostAnalytics(
  postId: string
): Promise<SocialPostAnalytics | null> {
  try {
    const { data, error } = await supabase
      .from('social_post_analytics')
      .select('*')
      .eq('scheduled_post_id', postId)
      .order('fetched_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw handleDatabaseError(error);
    return data;
  } catch (error) {
    logger.error('Error fetching latest post analytics', { error, postId });
    throw error;
  }
}
