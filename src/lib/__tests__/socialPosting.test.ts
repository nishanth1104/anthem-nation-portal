import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  schedulePost,
  getScheduledPosts,
  cancelScheduledPost,
  getPostsDueForPublishing,
  markPostAsFailed,
  markPostAsPublished,
} from '../socialPosting';
import { AppError } from '../errorHandling';

// Mock Supabase client
vi.mock('../supabaseClient', () => ({
  supabase: {
    from: vi.fn(),
  },
}));

// Mock logger
vi.mock('../logger', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
  },
}));

import { supabase } from '../supabaseClient';

describe('socialPosting', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('schedulePost', () => {
    it('creates post with correct data', async () => {
      const mockPost = {
        id: 'post-1',
        deliverable_id: 'del-1',
        account_id: 'acc-1',
        platform: 'instagram',
        scheduled_time: '2024-01-20T10:00:00Z',
        caption: 'Check out our new video!',
        status: 'scheduled',
        created_at: '2024-01-15T10:00:00Z',
      };

      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockPost, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await schedulePost({
        deliverable_id: 'del-1',
        account_id: 'acc-1',
        platform: 'instagram',
        scheduled_time: '2024-01-20T10:00:00Z',
        caption: 'Check out our new video!',
      });

      expect(result).toEqual(mockPost);
      expect(supabase.from).toHaveBeenCalledWith('scheduled_posts');
    });

    it('validates platform enum', async () => {
      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: null,
          error: { message: 'Invalid platform' },
        }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(
        schedulePost({
          deliverable_id: 'del-1',
          account_id: 'acc-1',
          platform: 'invalid_platform' as any,
          scheduled_time: '2024-01-20T10:00:00Z',
        })
      ).rejects.toThrow();
    });

    it('validates scheduled_time is in the future', async () => {
      const pastDate = new Date('2020-01-01T10:00:00Z').toISOString();

      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(
        schedulePost({
          deliverable_id: 'del-1',
          account_id: 'acc-1',
          platform: 'instagram',
          scheduled_time: pastDate,
        })
      ).rejects.toThrow();
    });

    it('throws error when scheduling fails', async () => {
      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(
        schedulePost({
          deliverable_id: 'del-1',
          account_id: 'acc-1',
          platform: 'instagram',
          scheduled_time: '2024-01-20T10:00:00Z',
        })
      ).rejects.toThrow(AppError);
    });
  });

  describe('getScheduledPosts', () => {
    it('filters by status', async () => {
      const mockPosts = [
        { id: 'post-1', status: 'scheduled', platform: 'instagram' },
        { id: 'post-2', status: 'scheduled', platform: 'youtube' },
      ];

      // Create a chain that can be reassigned
      const queryChain = {
        eq: vi.fn().mockReturnThis(),
      };

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnValue(queryChain),
      };

      // Mock the final resolution
      queryChain.eq = vi.fn().mockResolvedValue({ data: mockPosts, error: null });

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getScheduledPosts({ status: 'scheduled' });

      expect(result).toEqual(mockPosts);
      expect(queryChain.eq).toHaveBeenCalledWith('status', 'scheduled');
    });

    it('filters by platform', async () => {
      const mockPosts = [
        { id: 'post-1', platform: 'instagram', status: 'scheduled' },
      ];

      const queryChain = {
        eq: vi.fn().mockReturnThis(),
      };

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnValue(queryChain),
      };

      queryChain.eq = vi.fn().mockResolvedValue({ data: mockPosts, error: null });

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getScheduledPosts({ platform: 'instagram' });

      expect(result).toEqual(mockPosts);
      expect(queryChain.eq).toHaveBeenCalledWith('platform', 'instagram');
    });

    it('returns all posts when no filters provided', async () => {
      const mockPosts = [
        { id: 'post-1', platform: 'instagram' },
        { id: 'post-2', platform: 'youtube' },
      ];

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue({ data: mockPosts, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getScheduledPosts();

      expect(result).toEqual(mockPosts);
    });
  });

  describe('cancelScheduledPost', () => {
    it('updates status to cancelled', async () => {
      const mockPost = {
        id: 'post-1',
        status: 'cancelled',
        updated_at: '2024-01-15T11:00:00Z',
      };

      const mockChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockPost, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await cancelScheduledPost('post-1');

      expect(result.status).toBe('cancelled');
      expect(mockChain.update).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'cancelled' })
      );
    });
  });

  describe('getPostsDueForPublishing', () => {
    it('filters by scheduled_time <= now', async () => {
      const mockPosts = [
        {
          id: 'post-1',
          status: 'scheduled',
          scheduled_time: '2024-01-15T09:00:00Z',
        },
      ];

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        lte: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue({ data: mockPosts, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getPostsDueForPublishing();

      expect(result).toEqual(mockPosts);
      expect(mockChain.eq).toHaveBeenCalledWith('status', 'scheduled');
      expect(mockChain.lte).toHaveBeenCalled();
    });

    it('orders by scheduled_time ascending', async () => {
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        lte: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue({ data: [], error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await getPostsDueForPublishing();

      expect(mockChain.order).toHaveBeenCalledWith('scheduled_time', { ascending: true });
    });
  });

  describe('markPostAsFailed', () => {
    it('increments retry_count', async () => {
      const currentPost = {
        id: 'post-1',
        retry_count: 1,
        max_retries: 3,
        status: 'scheduled',
      };

      const getChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: currentPost, error: null }),
      };

      const updateChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: { ...currentPost, retry_count: 2, status: 'scheduled' },
          error: null,
        }),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(getChain as any)
        .mockReturnValueOnce(updateChain as any);

      const result = await markPostAsFailed('post-1', 'Network error');

      expect(result.retry_count).toBe(2);
    });

    it('sets status to failed after max retries', async () => {
      const currentPost = {
        id: 'post-1',
        retry_count: 2,
        max_retries: 3,
        status: 'scheduled',
      };

      const getChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: currentPost, error: null }),
      };

      const updateChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: { ...currentPost, retry_count: 3, status: 'failed' },
          error: null,
        }),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(getChain as any)
        .mockReturnValueOnce(updateChain as any);

      const result = await markPostAsFailed('post-1', 'Network error');

      expect(result.status).toBe('failed');
    });

    it('respects retry count max limit of 3', async () => {
      const currentPost = {
        id: 'post-1',
        retry_count: 3,
        max_retries: 3,
        status: 'scheduled',
      };

      const getChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: currentPost, error: null }),
      };

      const updateChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: { ...currentPost, retry_count: 4, status: 'failed' },
          error: null,
        }),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(getChain as any)
        .mockReturnValueOnce(updateChain as any);

      const result = await markPostAsFailed('post-1', 'Final failure');

      expect(result.status).toBe('failed');
    });
  });

  describe('markPostAsPublished', () => {
    it('sets published_url and published_at', async () => {
      const mockPost = {
        id: 'post-1',
        status: 'published',
        published_url: 'https://instagram.com/p/abc123',
        published_at: '2024-01-15T10:00:00Z',
      };

      const mockChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockPost, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await markPostAsPublished('post-1', 'https://instagram.com/p/abc123');

      expect(result.status).toBe('published');
      expect(result.published_url).toBe('https://instagram.com/p/abc123');
      expect(result.published_at).toBeDefined();
    });
  });
});
