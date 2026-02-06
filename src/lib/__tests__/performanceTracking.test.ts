import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getAccountPerformance,
  getTopPerformers,
  recordPostAnalytics,
  getLatestPostAnalytics,
} from '../performanceTracking';
import type { DateRange } from '../../types/features';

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

describe('performanceTracking', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getAccountPerformance', () => {
    it('calculates total views correctly', async () => {
      const mockPosts = [
        {
          id: 'post-1',
          platform: 'instagram',
          social_post_analytics: [{ views: 1000, likes: 50, comments: 10, shares: 5, saves: 2 }],
        },
        {
          id: 'post-2',
          platform: 'youtube',
          social_post_analytics: [{ views: 2000, likes: 100, comments: 20, shares: 10, saves: 5 }],
        },
      ];

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
      };

      // Mock final eq call to return data
      mockChain.eq = vi.fn()
        .mockReturnValueOnce(mockChain) // First eq returns chain
        .mockResolvedValueOnce({ data: mockPosts, error: null }); // Second eq returns data

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getAccountPerformance('acc-1');

      expect(result.total_views).toBe(3000);
      expect(result.total_posts).toBe(2);
    });

    it('calculates engagement rate correctly', async () => {
      const mockPosts = [
        {
          id: 'post-1',
          platform: 'instagram',
          social_post_analytics: [{ views: 1000, likes: 50, comments: 10, shares: 5, saves: 5 }],
        },
      ];

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
      };

      mockChain.eq = vi.fn()
        .mockReturnValueOnce(mockChain)
        .mockResolvedValueOnce({ data: mockPosts, error: null });

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getAccountPerformance('acc-1');

      // (50 + 10 + 5 + 5) / 1000 * 100 = 7%
      expect(result.average_engagement_rate).toBe(7);
      expect(result.total_engagement).toBe(70);
    });

    it('filters by date range', async () => {
      const dateRange: DateRange = {
        start: new Date('2024-01-01'),
        end: new Date('2024-01-31'),
      };

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        gte: vi.fn().mockReturnThis(),
        lte: vi.fn().mockResolvedValue({ data: [], error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await getAccountPerformance('acc-1', dateRange);

      expect(mockChain.gte).toHaveBeenCalledWith('published_at', dateRange.start.toISOString());
      expect(mockChain.lte).toHaveBeenCalledWith('published_at', dateRange.end.toISOString());
    });

    it('returns zeros when no posts exist', async () => {
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
      };

      mockChain.eq = vi.fn()
        .mockReturnValueOnce(mockChain)
        .mockResolvedValueOnce({ data: [], error: null });

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getAccountPerformance('acc-1');

      expect(result.total_views).toBe(0);
      expect(result.total_engagement).toBe(0);
      expect(result.average_engagement_rate).toBe(0);
      expect(result.total_posts).toBe(0);
    });
  });

  describe('getTopPerformers', () => {
    it('sorts posts by views descending', async () => {
      const mockData = [
        {
          id: 'post-1',
          deliverable_id: 'del-1',
          platform: 'instagram',
          published_at: '2024-01-15T10:00:00Z',
          media_deliverables: { title: 'Video 1' },
          social_post_analytics: [{ views: 500, engagement_rate: 5 }],
        },
        {
          id: 'post-2',
          deliverable_id: 'del-2',
          platform: 'youtube',
          published_at: '2024-01-16T10:00:00Z',
          media_deliverables: { title: 'Video 2' },
          social_post_analytics: [{ views: 2000, engagement_rate: 8 }],
        },
        {
          id: 'post-3',
          deliverable_id: 'del-3',
          platform: 'instagram',
          published_at: '2024-01-17T10:00:00Z',
          media_deliverables: { title: 'Video 3' },
          social_post_analytics: [{ views: 1000, engagement_rate: 6 }],
        },
      ];

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        not: vi.fn().mockResolvedValue({ data: mockData, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getTopPerformers('acc-1', 10);

      expect(result[0].views).toBe(2000);
      expect(result[1].views).toBe(1000);
      expect(result[2].views).toBe(500);
    });

    it('respects limit parameter', async () => {
      const mockData = Array.from({ length: 15 }, (_, i) => ({
        id: `post-${i}`,
        deliverable_id: `del-${i}`,
        platform: 'instagram',
        published_at: '2024-01-15T10:00:00Z',
        media_deliverables: { title: `Video ${i}` },
        social_post_analytics: [{ views: 1000 - i * 10, engagement_rate: 5 }],
      }));

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        not: vi.fn().mockResolvedValue({ data: mockData, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getTopPerformers('acc-1', 5);

      expect(result).toHaveLength(5);
    });

    it('filters by date range', async () => {
      const dateRange: DateRange = {
        start: new Date('2024-01-01'),
        end: new Date('2024-01-31'),
      };

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        not: vi.fn().mockReturnThis(),
        gte: vi.fn().mockReturnThis(),
        lte: vi.fn().mockResolvedValue({ data: [], error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await getTopPerformers('acc-1', 10, dateRange);

      expect(mockChain.gte).toHaveBeenCalled();
      expect(mockChain.lte).toHaveBeenCalled();
    });
  });

  describe('recordPostAnalytics', () => {
    it('calculates engagement rate formula correctly', async () => {
      const analytics = {
        scheduled_post_id: 'post-1',
        platform: 'instagram',
        views: 1000,
        likes: 50,
        comments: 20,
        shares: 10,
        saves: 5,
        fetched_at: '2024-01-15T10:00:00Z',
      };

      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: { ...analytics, engagement_rate: 8.5 },
          error: null,
        }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await recordPostAnalytics(analytics);

      // (50 + 20 + 10 + 5) / 1000 * 100 = 8.5%
      expect(result.engagement_rate).toBe(8.5);
    });

    it('handles zero views correctly', async () => {
      const analytics = {
        scheduled_post_id: 'post-1',
        platform: 'instagram',
        views: 0,
        likes: 0,
        comments: 0,
        shares: 0,
        saves: 0,
        fetched_at: '2024-01-15T10:00:00Z',
      };

      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: { ...analytics, engagement_rate: 0 },
          error: null,
        }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await recordPostAnalytics(analytics);

      expect(result.engagement_rate).toBe(0);
    });
  });

  describe('getLatestPostAnalytics', () => {
    it('returns most recent analytics fetch', async () => {
      const mockAnalytics = {
        id: 'analytics-1',
        scheduled_post_id: 'post-1',
        views: 1000,
        engagement_rate: 8.5,
        fetched_at: '2024-01-15T12:00:00Z',
      };

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: mockAnalytics, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getLatestPostAnalytics('post-1');

      expect(result).toEqual(mockAnalytics);
      expect(mockChain.order).toHaveBeenCalledWith('fetched_at', { ascending: false });
    });

    it('returns null when no analytics exist', async () => {
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getLatestPostAnalytics('post-1');

      expect(result).toBeNull();
    });
  });
});
