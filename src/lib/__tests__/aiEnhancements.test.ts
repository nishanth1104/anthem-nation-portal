import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  generateCaptions,
  generateThumbnails,
  suggestClips,
  getAIJobStatus,
  updateAIJobProgress,
  completeAIJob,
  failAIJob,
  getPendingAIJobs,
} from '../aiEnhancements';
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

describe('aiEnhancements', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('generateCaptions', () => {
    it('creates AI job for caption generation', async () => {
      const mockJob = {
        id: 'job-1',
        deliverable_id: 'del-1',
        job_type: 'captions',
        status: 'pending',
        created_at: '2024-01-15T10:00:00Z',
      };

      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockJob, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await generateCaptions('del-1');

      expect(result.job_type).toBe('captions');
      expect(result.deliverable_id).toBe('del-1');
    });

    it('validates deliverable exists', async () => {
      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: null,
          error: { code: '23503', message: 'foreign_key_violation' },
        }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(generateCaptions('invalid-id')).rejects.toThrow();
    });
  });

  describe('generateThumbnails', () => {
    it('creates job with correct type', async () => {
      const mockJob = {
        id: 'job-2',
        deliverable_id: 'del-1',
        job_type: 'thumbnails',
        status: 'pending',
        created_at: '2024-01-15T10:00:00Z',
      };

      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockJob, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await generateThumbnails('del-1');

      expect(result.job_type).toBe('thumbnails');
    });
  });

  describe('suggestClips', () => {
    it('creates clip suggestion job', async () => {
      const mockJob = {
        id: 'job-3',
        deliverable_id: 'del-1',
        job_type: 'clip_suggestions',
        status: 'pending',
        created_at: '2024-01-15T10:00:00Z',
      };

      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockJob, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await suggestClips('del-1');

      expect(result.job_type).toBe('clip_suggestions');
    });
  });

  describe('getAIJobStatus', () => {
    it('returns job details', async () => {
      const mockJob = {
        id: 'job-1',
        deliverable_id: 'del-1',
        job_type: 'captions',
        status: 'processing',
        progress_percent: 50,
      };

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: mockJob, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getAIJobStatus('job-1');

      expect(result).toEqual(mockJob);
      expect(result?.progress_percent).toBe(50);
    });

    it('returns null when job not found', async () => {
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getAIJobStatus('invalid-id');

      expect(result).toBeNull();
    });
  });

  describe('updateAIJobProgress', () => {
    it('validates progress is between 0-100', async () => {
      const mockChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: { id: 'job-1', progress_percent: 75 },
          error: null,
        }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await updateAIJobProgress('job-1', 75);

      expect(result.progress_percent).toBe(75);
    });

    it('throws error for progress < 0', async () => {
      await expect(updateAIJobProgress('job-1', -10)).rejects.toThrow(AppError);
    });

    it('throws error for progress > 100', async () => {
      await expect(updateAIJobProgress('job-1', 150)).rejects.toThrow(AppError);
    });

    it('throws error when job not found', async () => {
      const mockChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(updateAIJobProgress('job-1', 50)).rejects.toThrow(AppError);
    });
  });

  describe('completeAIJob', () => {
    it('calculates processing time correctly', async () => {
      const startedAt = new Date('2024-01-15T10:00:00Z');
      const now = new Date('2024-01-15T10:05:00Z');
      vi.setSystemTime(now);

      const mockJob = {
        id: 'job-1',
        started_at: startedAt.toISOString(),
        status: 'processing',
      };

      const getChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: mockJob, error: null }),
      };

      const updateChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: {
            ...mockJob,
            status: 'completed',
            processing_time_seconds: 300,
          },
          error: null,
        }),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(getChain as any)
        .mockReturnValueOnce(updateChain as any);

      const result = await completeAIJob('job-1', { captions: ['Test caption'] });

      expect(result.status).toBe('completed');
      expect(result.processing_time_seconds).toBe(300);

      vi.useRealTimers();
    });

    it('stores result_data', async () => {
      const mockJob = {
        id: 'job-1',
        started_at: '2024-01-15T10:00:00Z',
        status: 'processing',
      };

      const getChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: mockJob, error: null }),
      };

      const resultData = { captions: ['Caption 1', 'Caption 2'] };

      const updateChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: {
            ...mockJob,
            status: 'completed',
            result_data: resultData,
          },
          error: null,
        }),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(getChain as any)
        .mockReturnValueOnce(updateChain as any);

      const result = await completeAIJob('job-1', resultData);

      expect(result.result_data).toEqual(resultData);
    });

    it('throws error when job not found', async () => {
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(completeAIJob('job-1', {})).rejects.toThrow(AppError);
    });
  });

  describe('failAIJob', () => {
    it('stores error message', async () => {
      const mockJob = {
        id: 'job-1',
        status: 'failed',
        error_message: 'Processing failed due to timeout',
      };

      const mockChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockJob, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await failAIJob('job-1', 'Processing failed due to timeout');

      expect(result.status).toBe('failed');
      expect(result.error_message).toBe('Processing failed due to timeout');
    });

    it('throws error when job not found', async () => {
      const mockChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(failAIJob('job-1', 'Error')).rejects.toThrow(AppError);
    });
  });

  describe('getPendingAIJobs', () => {
    it('filters by status pending', async () => {
      const mockJobs = [
        { id: 'job-1', status: 'pending', job_type: 'captions' },
        { id: 'job-2', status: 'pending', job_type: 'thumbnails' },
      ];

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue({ data: mockJobs, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getPendingAIJobs();

      expect(result).toEqual(mockJobs);
      expect(mockChain.eq).toHaveBeenCalledWith('status', 'pending');
    });

    it('respects limit parameter', async () => {
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue({ data: [], error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await getPendingAIJobs(5);

      expect(mockChain.limit).toHaveBeenCalledWith(5);
    });
  });
});
