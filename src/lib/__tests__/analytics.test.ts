import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getEditorStats,
  getProjectVelocity,
  getRevenueMetrics,
  getSLACompliance,
} from '../analytics';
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

describe('analytics', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getEditorStats', () => {
    it('calculates editor statistics correctly', async () => {
      const mockData = [
        {
          user_id: 'editor-1',
          full_name: 'John Editor',
          projects: [
            {
              id: 'proj-1',
              status: 'completed',
              created_at: '2024-01-01T10:00:00Z',
              updated_at: '2024-01-02T10:00:00Z',
              media_deliverables: { count: 5 },
            },
            {
              id: 'proj-2',
              status: 'completed',
              created_at: '2024-01-03T10:00:00Z',
              updated_at: '2024-01-04T10:00:00Z',
              media_deliverables: { count: 3 },
            },
          ],
        },
      ];

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockResolvedValue({ data: mockData, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getEditorStats();

      expect(result).toHaveLength(1);
      expect(result[0].editor_id).toBe('editor-1');
      expect(result[0].clips_edited).toBe(8);
      expect(result[0].projects_completed).toBe(2);
    });

    it('filters by date range correctly', async () => {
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

      await getEditorStats(dateRange);

      expect(mockChain.select).toHaveBeenCalled();
    });

    it('handles empty data gracefully', async () => {
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockResolvedValue({ data: [], error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getEditorStats();

      expect(result).toEqual([]);
    });

    it('handles database error', async () => {
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockResolvedValue({
          data: null,
          error: { message: 'Database error' },
        }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(getEditorStats()).rejects.toThrow();
    });
  });

  describe('getProjectVelocity', () => {
    it('calculates velocity metrics correctly', async () => {
      const mockProjects = [
        {
          id: 'proj-1',
          status: 'completed',
          created_at: '2024-01-01T10:00:00Z',
          updated_at: '2024-01-03T10:00:00Z',
        },
        {
          id: 'proj-2',
          status: 'editing',
          created_at: '2024-01-02T10:00:00Z',
          updated_at: '2024-01-02T10:00:00Z',
        },
        {
          id: 'proj-3',
          status: 'in_review',
          created_at: '2024-01-03T10:00:00Z',
          updated_at: '2024-01-03T10:00:00Z',
        },
      ];

      const mockChain = {
        select: vi.fn().mockResolvedValue({ data: mockProjects, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getProjectVelocity();

      expect(result.total_projects).toBe(3);
      expect(result.completed_this_period).toBe(1);
      expect(result.in_pipeline).toBe(2);
      expect(result.average_days_to_complete).toBeGreaterThan(0);
    });

    it('identifies bottlenecks correctly', async () => {
      const mockProjects = [
        { id: 'proj-1', status: 'editing', created_at: '2024-01-01T10:00:00Z', updated_at: '2024-01-01T10:00:00Z' },
        { id: 'proj-2', status: 'editing', created_at: '2024-01-02T10:00:00Z', updated_at: '2024-01-02T10:00:00Z' },
        { id: 'proj-3', status: 'editing', created_at: '2024-01-03T10:00:00Z', updated_at: '2024-01-03T10:00:00Z' },
      ];

      const mockChain = {
        select: vi.fn().mockResolvedValue({ data: mockProjects, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getProjectVelocity();

      expect(result.bottlenecks).toContainEqual({ stage: 'editing', count: 3 });
    });

    it('filters by date range', async () => {
      const dateRange: DateRange = {
        start: new Date('2024-01-01'),
        end: new Date('2024-01-31'),
      };

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        gte: vi.fn().mockReturnThis(),
        lte: vi.fn().mockResolvedValue({ data: [], error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await getProjectVelocity(dateRange);

      expect(mockChain.select).toHaveBeenCalled();
    });
  });

  describe('getRevenueMetrics', () => {
    it('calculates MRR and ARR correctly', async () => {
      const mockSubscriptions = [
        {
          price_per_clip: 50,
          clips_per_month: 10,
          billing_cycle: 'monthly',
          status: 'active',
          created_at: '2024-01-01T10:00:00Z',
        },
        {
          price_per_clip: 40,
          clips_per_month: 20,
          billing_cycle: 'monthly',
          status: 'active',
          created_at: '2024-01-02T10:00:00Z',
        },
      ];

      const mockChain = {
        select: vi.fn().mockResolvedValue({ data: mockSubscriptions, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getRevenueMetrics();

      expect(result.mrr).toBe(1300); // (50*10) + (40*20)
      expect(result.arr).toBe(15600); // MRR * 12
    });

    it('calculates churn rate correctly', async () => {
      const mockSubscriptions = [
        { price_per_clip: 50, clips_per_month: 10, status: 'active', created_at: '2024-01-01T10:00:00Z' },
        { price_per_clip: 50, clips_per_month: 10, status: 'cancelled', created_at: '2024-01-01T10:00:00Z' },
        { price_per_clip: 50, clips_per_month: 10, status: 'cancelled', created_at: '2024-01-02T10:00:00Z' },
      ];

      const mockChain = {
        select: vi.fn().mockResolvedValue({ data: mockSubscriptions, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getRevenueMetrics();

      expect(result.churn_rate).toBe(66.67); // 2/3 * 100
      expect(result.churned_customers).toBe(2);
    });

    it('returns zeros when no subscriptions exist', async () => {
      const mockChain = {
        select: vi.fn().mockResolvedValue({ data: [], error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getRevenueMetrics();

      expect(result.mrr).toBe(0);
      expect(result.arr).toBe(0);
      expect(result.churn_rate).toBe(0);
      expect(result.arpu).toBe(0);
    });
  });

  describe('getSLACompliance', () => {
    it('calculates compliance percentage correctly', async () => {
      const mockProjects = [
        {
          id: 'proj-1',
          status: 'completed',
          created_at: '2024-01-01T10:00:00Z',
          updated_at: '2024-01-02T10:00:00Z', // 24 hours - on time
          turnaround_hours: 48,
        },
        {
          id: 'proj-2',
          status: 'completed',
          created_at: '2024-01-01T10:00:00Z',
          updated_at: '2024-01-04T10:00:00Z', // 72 hours - late
          turnaround_hours: 48,
        },
      ];

      const mockChain = {
        select: vi.fn().mockResolvedValue({ data: mockProjects, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getSLACompliance();

      expect(result.on_time_deliveries).toBe(1);
      expect(result.late_deliveries).toBe(1);
      expect(result.compliance_percentage).toBe(50);
    });

    it('counts on-time vs late deliveries correctly', async () => {
      const mockProjects = [
        {
          id: 'proj-1',
          status: 'completed',
          created_at: '2024-01-01T10:00:00Z',
          updated_at: '2024-01-01T20:00:00Z', // 10 hours
          turnaround_hours: 48,
        },
        {
          id: 'proj-2',
          status: 'completed',
          created_at: '2024-01-01T10:00:00Z',
          updated_at: '2024-01-02T20:00:00Z', // 34 hours
          turnaround_hours: 48,
        },
      ];

      const mockChain = {
        select: vi.fn().mockResolvedValue({ data: mockProjects, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getSLACompliance();

      expect(result.on_time_deliveries).toBe(2);
      expect(result.late_deliveries).toBe(0);
      expect(result.compliance_percentage).toBe(100);
    });

    it('returns 100% compliance when no projects exist', async () => {
      const mockChain = {
        select: vi.fn().mockResolvedValue({ data: [], error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getSLACompliance();

      expect(result.compliance_percentage).toBe(100);
      expect(result.on_time_deliveries).toBe(0);
      expect(result.late_deliveries).toBe(0);
    });
  });
});
