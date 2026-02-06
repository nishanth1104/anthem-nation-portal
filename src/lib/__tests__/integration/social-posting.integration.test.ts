import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  schedulePost,
  getScheduledPosts,
  updateScheduledPost,
  markPostAsPublishing,
  markPostAsPublished,
  markPostAsFailed,
  cancelScheduledPost,
  getPostsDueForPublishing,
} from '../../socialPosting';
import type { NewScheduledPost, ScheduledPost } from '../../../types/features';

// Mock logger
vi.mock('../../logger', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
  },
}));

// Mock Supabase client
vi.mock('../../supabaseClient', () => {
  const mockDatabase: { scheduled_posts: any[] } = {
    scheduled_posts: [],
  };

  const mockSupabase = {
    from: (table: string) => ({
      insert: (data: any) => ({
        select: () => ({
          single: async () => {
            const id = `post-${Date.now()}-${Math.random()}`;
            const record = Array.isArray(data)
              ? {
                  ...data[0],
                  id,
                  retry_count: data[0].retry_count || 0,
                  max_retries: data[0].max_retries || 3,
                  hashtags: data[0].hashtags || [],
                  status: data[0].status || 'scheduled',
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                }
              : {
                  ...data,
                  id,
                  retry_count: data.retry_count || 0,
                  max_retries: data.max_retries || 3,
                  hashtags: data.hashtags || [],
                  status: data.status || 'scheduled',
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                };
            mockDatabase.scheduled_posts.push(record);
            return { data: record, error: null };
          },
        }),
      }),
      select: () => ({
        eq: (column: string, value: any) => ({
          order: (column: string, options: any) => ({
            async then(resolve: any) {
              const filtered = mockDatabase.scheduled_posts.filter((r: any) => r[column] === value);
              resolve({ data: filtered, error: null });
            },
          }),
          maybeSingle: async () => {
            const record = mockDatabase.scheduled_posts.find((r: any) => r[column] === value);
            return { data: record || null, error: null };
          },
        }),
        lte: (column: string, value: any) => ({
          order: (column: string, options: any) => ({
            async then(resolve: any) {
              const filtered = mockDatabase.scheduled_posts.filter((r: any) => r[column] <= value);
              resolve({ data: filtered, error: null });
            },
          }),
        }),
        order: (column: string, options: any) => ({
          async then(resolve: any) {
            resolve({ data: mockDatabase.scheduled_posts, error: null });
          },
        }),
      }),
      update: (data: any) => ({
        eq: (column: string, value: any) => ({
          select: () => ({
            single: async () => {
              const index = mockDatabase.scheduled_posts.findIndex((r: any) => r[column] === value);
              if (index === -1) {
                return { data: null, error: null };
              }
              mockDatabase.scheduled_posts[index] = {
                ...mockDatabase.scheduled_posts[index],
                ...data,
                updated_at: new Date().toISOString(),
              };
              return { data: mockDatabase.scheduled_posts[index], error: null };
            },
          }),
        }),
      }),
    }),
  };

  return {
    supabase: mockSupabase,
  };
});

describe('Social Posting Integration Tests', () => {
  const testAccountId = 'account-123';
  const testDeliverableId = 'deliverable-456';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Full workflow: Schedule post → Mark publishing → Mark published → Record analytics', () => {
    it('completes full posting workflow successfully', async () => {
      // Step 1: Schedule a post
      const newPost: NewScheduledPost = {
        deliverable_id: testDeliverableId,
        account_id: testAccountId,
        platform: 'tiktok',
        scheduled_time: new Date(Date.now() + 3600000).toISOString(), // 1 hour from now
        post_caption: 'Check out our latest video!',
        hashtags: ['viral', 'trending', 'fyp'],
        max_retries: 3,
      };

      const scheduled = await schedulePost(newPost);

      expect(scheduled).toBeDefined();
      expect(scheduled.status).toBe('scheduled');
      expect(scheduled.platform).toBe('tiktok');
      expect(scheduled.hashtags).toEqual(['viral', 'trending', 'fyp']);

      // Step 2: Mark as publishing
      const publishing = await markPostAsPublishing(scheduled.id);

      expect(publishing.status).toBe('publishing');

      // Step 3: Mark as published with URL
      const published = await markPostAsPublished(
        scheduled.id,
        'https://tiktok.com/@user/video/123456'
      );

      expect(published.status).toBe('published');
      expect(published.published_url).toBe('https://tiktok.com/@user/video/123456');
      expect(published.published_at).toBeDefined();

      // Step 4: In a real system, analytics would be recorded separately
      // For this integration test, we verify the post is in published state
      const posts = await getScheduledPosts({ deliverableId: testDeliverableId });
      const publishedPost = posts.find((p) => p.id === scheduled.id);

      expect(publishedPost?.status).toBe('published');
      expect(publishedPost?.published_url).toBeDefined();
    });
  });

  describe('Test retry logic on failure', () => {
    it('increments retry_count on failure', async () => {
      // Schedule a post
      const post = await schedulePost({
        deliverable_id: testDeliverableId,
        account_id: testAccountId,
        platform: 'instagram',
        scheduled_time: new Date().toISOString(),
        max_retries: 3,
      });

      expect(post.retry_count).toBe(0);

      // Mark as failed (should retry)
      const failedPost1 = await markPostAsFailed(post.id, 'Network timeout');

      expect(failedPost1.retry_count).toBe(1);
      expect(failedPost1.status).toBe('scheduled'); // Should retry
      expect(failedPost1.error_message).toBe('Network timeout');

      // Fail again
      const failedPost2 = await markPostAsFailed(post.id, 'API rate limit');

      expect(failedPost2.retry_count).toBe(2);
      expect(failedPost2.status).toBe('scheduled'); // Should still retry

      // Fail third time
      const failedPost3 = await markPostAsFailed(post.id, 'Authentication error');

      expect(failedPost3.retry_count).toBe(3);
      expect(failedPost3.status).toBe('failed'); // Max retries reached
    });
  });

  describe('Test cancellation flow', () => {
    it('cancels scheduled posts', async () => {
      // Schedule a post
      const post = await schedulePost({
        deliverable_id: testDeliverableId,
        account_id: testAccountId,
        platform: 'youtube',
        scheduled_time: new Date(Date.now() + 86400000).toISOString(), // 1 day from now
        post_caption: 'Upcoming video',
      });

      expect(post.status).toBe('scheduled');

      // Cancel the post
      const cancelled = await cancelScheduledPost(post.id);

      expect(cancelled.status).toBe('cancelled');

      // Verify in list
      const posts = await getScheduledPosts({ status: 'cancelled' });
      const cancelledPost = posts.find((p) => p.id === post.id);

      expect(cancelledPost).toBeDefined();
      expect(cancelledPost?.status).toBe('cancelled');
    });
  });

  describe('Test multiple platforms simultaneously', () => {
    it('schedules posts to multiple platforms for same deliverable', async () => {
      const platforms: Array<'tiktok' | 'instagram' | 'youtube' | 'x' | 'facebook' | 'linkedin'> = [
        'tiktok',
        'instagram',
        'youtube',
      ];

      const scheduledTime = new Date(Date.now() + 3600000).toISOString();

      // Schedule to all platforms
      const posts = await Promise.all(
        platforms.map((platform) =>
          schedulePost({
            deliverable_id: testDeliverableId,
            account_id: testAccountId,
            platform,
            scheduled_time: scheduledTime,
            post_caption: `New video on ${platform}!`,
            hashtags: ['newvideo', platform],
          })
        )
      );

      // Verify all posts created
      expect(posts).toHaveLength(3);

      // Verify each platform
      const postPlatforms = posts.map((p) => p.platform);
      expect(postPlatforms).toContain('tiktok');
      expect(postPlatforms).toContain('instagram');
      expect(postPlatforms).toContain('youtube');

      // Get posts for deliverable
      const deliverablePosts = await getScheduledPosts({
        deliverableId: testDeliverableId,
      });

      expect(deliverablePosts.length).toBeGreaterThanOrEqual(3);
    });

    it('publishes posts to multiple platforms sequentially', async () => {
      // Schedule posts
      const tiktokPost = await schedulePost({
        deliverable_id: testDeliverableId,
        account_id: testAccountId,
        platform: 'tiktok',
        scheduled_time: new Date().toISOString(),
      });

      const igPost = await schedulePost({
        deliverable_id: testDeliverableId,
        account_id: testAccountId,
        platform: 'instagram',
        scheduled_time: new Date().toISOString(),
      });

      // Publish both
      const tiktokPublished = await markPostAsPublished(tiktokPost.id, 'https://tiktok.com/123');
      const igPublished = await markPostAsPublished(igPost.id, 'https://instagram.com/456');

      expect(tiktokPublished.status).toBe('published');
      expect(igPublished.status).toBe('published');

      // Verify both are published
      const publishedPosts = await getScheduledPosts({ status: 'published' });
      expect(publishedPosts.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Test analytics data aggregation', () => {
    it('tracks posts by platform', async () => {
      // Schedule multiple posts across platforms
      await schedulePost({
        deliverable_id: testDeliverableId,
        account_id: testAccountId,
        platform: 'tiktok',
        scheduled_time: new Date().toISOString(),
      });

      await schedulePost({
        deliverable_id: testDeliverableId,
        account_id: testAccountId,
        platform: 'tiktok',
        scheduled_time: new Date().toISOString(),
      });

      await schedulePost({
        deliverable_id: testDeliverableId,
        account_id: testAccountId,
        platform: 'instagram',
        scheduled_time: new Date().toISOString(),
      });

      // Get posts by platform
      const tiktokPosts = await getScheduledPosts({ platform: 'tiktok' });
      const igPosts = await getScheduledPosts({ platform: 'instagram' });

      expect(tiktokPosts.length).toBeGreaterThanOrEqual(2);
      expect(igPosts.length).toBeGreaterThanOrEqual(1);

      // Aggregate stats
      const allPosts = await getScheduledPosts({ accountId: testAccountId });
      const byPlatform = allPosts.reduce((acc, post) => {
        acc[post.platform] = (acc[post.platform] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      expect(byPlatform.tiktok).toBeGreaterThanOrEqual(2);
      expect(byPlatform.instagram).toBeGreaterThanOrEqual(1);
    });

    it('filters posts by status for reporting', async () => {
      // Create posts with different statuses
      const post1 = await schedulePost({
        deliverable_id: testDeliverableId,
        account_id: testAccountId,
        platform: 'youtube',
        scheduled_time: new Date().toISOString(),
      });

      const post2 = await schedulePost({
        deliverable_id: testDeliverableId,
        account_id: testAccountId,
        platform: 'facebook',
        scheduled_time: new Date().toISOString(),
      });

      // Publish one
      await markPostAsPublished(post1.id, 'https://youtube.com/watch?v=123');

      // Cancel another
      await cancelScheduledPost(post2.id);

      // Get by status
      const published = await getScheduledPosts({ status: 'published' });
      const cancelled = await getScheduledPosts({ status: 'cancelled' });
      const scheduled = await getScheduledPosts({ status: 'scheduled' });

      expect(published.length).toBeGreaterThanOrEqual(1);
      expect(cancelled.length).toBeGreaterThanOrEqual(1);
    });
  });
});
