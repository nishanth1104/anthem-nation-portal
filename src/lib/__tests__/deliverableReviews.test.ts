import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  submitReview,
  getReviewStatus,
  createRevision,
  getRevisionHistory,
  getNextVersionNumber,
  updateReviewStatus,
} from '../deliverableReviews';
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

describe('deliverableReviews', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('submitReview', () => {
    it('submits review with valid data', async () => {
      const mockReview = {
        id: 'review-1',
        deliverable_id: 'deliverable-1',
        reviewer_id: 'user-1',
        status: 'approved' as const,
        feedback: 'Looks great!',
        reviewed_at: '2024-01-15T10:00:00Z',
        created_at: '2024-01-15T10:00:00Z',
      };

      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockReview, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await submitReview({
        deliverable_id: 'deliverable-1',
        reviewer_id: 'user-1',
        status: 'approved',
        feedback: 'Looks great!',
      });

      expect(result).toEqual(mockReview);
      expect(supabase.from).toHaveBeenCalledWith('deliverable_reviews');
      expect(mockChain.insert).toHaveBeenCalled();
    });

    it('handles database error when submitting review', async () => {
      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: null,
          error: { code: '23505', message: 'Duplicate' },
        }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(
        submitReview({
          deliverable_id: 'deliverable-1',
          reviewer_id: 'user-1',
          status: 'approved',
        })
      ).rejects.toThrow();
    });

    it('throws error when review creation returns no data', async () => {
      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(
        submitReview({
          deliverable_id: 'deliverable-1',
          reviewer_id: 'user-1',
          status: 'approved',
        })
      ).rejects.toThrow(AppError);
    });
  });

  describe('getReviewStatus', () => {
    it('returns latest review for deliverable', async () => {
      const mockReview = {
        id: 'review-1',
        deliverable_id: 'deliverable-1',
        status: 'approved',
        created_at: '2024-01-15T10:00:00Z',
      };

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: mockReview, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getReviewStatus('deliverable-1');

      expect(result).toEqual(mockReview);
      expect(mockChain.order).toHaveBeenCalledWith('created_at', { ascending: false });
      expect(mockChain.limit).toHaveBeenCalledWith(1);
    });

    it('returns null when no review exists', async () => {
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getReviewStatus('deliverable-1');

      expect(result).toBeNull();
    });
  });

  describe('createRevision', () => {
    it('creates revision and increments version number', async () => {
      const mockRevision = {
        id: 'revision-1',
        deliverable_id: 'deliverable-1',
        version_number: 2,
        file_url: 'https://example.com/v2.mp4',
        created_at: '2024-01-15T10:00:00Z',
      };

      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockRevision, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await createRevision({
        deliverable_id: 'deliverable-1',
        version_number: 2,
        file_url: 'https://example.com/v2.mp4',
        created_by: 'user-1',
      });

      expect(result).toEqual(mockRevision);
      expect(result.version_number).toBe(2);
    });

    it('throws error when revision creation fails', async () => {
      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(
        createRevision({
          deliverable_id: 'deliverable-1',
          version_number: 2,
          file_url: 'https://example.com/v2.mp4',
          created_by: 'user-1',
        })
      ).rejects.toThrow(AppError);
    });
  });

  describe('getRevisionHistory', () => {
    it('returns revisions sorted by version number descending', async () => {
      const mockRevisions = [
        { id: 'rev-3', version_number: 3, created_at: '2024-01-17T10:00:00Z' },
        { id: 'rev-2', version_number: 2, created_at: '2024-01-16T10:00:00Z' },
        { id: 'rev-1', version_number: 1, created_at: '2024-01-15T10:00:00Z' },
      ];

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue({ data: mockRevisions, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getRevisionHistory('deliverable-1');

      expect(result).toEqual(mockRevisions);
      expect(mockChain.order).toHaveBeenCalledWith('version_number', { ascending: false });
    });

    it('returns empty array when no revisions exist', async () => {
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue({ data: [], error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getRevisionHistory('deliverable-1');

      expect(result).toEqual([]);
    });
  });

  describe('getNextVersionNumber', () => {
    it('returns next version number based on latest revision', async () => {
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({
          data: { version_number: 3 },
          error: null,
        }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getNextVersionNumber('deliverable-1');

      expect(result).toBe(4);
    });

    it('returns 1 when no revisions exist', async () => {
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getNextVersionNumber('deliverable-1');

      expect(result).toBe(1);
    });
  });

  describe('updateReviewStatus', () => {
    it('updates review status with valid transition', async () => {
      const mockUpdated = {
        id: 'review-1',
        status: 'changes_requested',
        feedback: 'Please fix audio',
        reviewed_at: '2024-01-15T11:00:00Z',
      };

      const mockChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockUpdated, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await updateReviewStatus('review-1', 'changes_requested', 'Please fix audio');

      expect(result.status).toBe('changes_requested');
      expect(result.feedback).toBe('Please fix audio');
    });

    it('throws error when review not found', async () => {
      const mockChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(updateReviewStatus('review-1', 'approved')).rejects.toThrow(AppError);
    });
  });
});
