import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  addComment,
  getComments,
  replyToComment,
  resolveComment,
  updateViewerStatus,
  getActiveViewers,
} from '../videoComments';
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

describe('videoComments', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('addComment', () => {
    it('validates timestamp is positive', async () => {
      const mockComment = {
        id: 'comment-1',
        deliverable_id: 'del-1',
        user_id: 'user-1',
        timestamp_seconds: 30,
        comment_text: 'Great scene!',
        created_at: '2024-01-15T10:00:00Z',
      };

      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockComment, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await addComment({
        deliverable_id: 'del-1',
        user_id: 'user-1',
        timestamp_seconds: 30,
        comment_text: 'Great scene!',
      });

      expect(result.timestamp_seconds).toBe(30);
    });

    it('throws error for negative timestamp', async () => {
      await expect(
        addComment({
          deliverable_id: 'del-1',
          user_id: 'user-1',
          timestamp_seconds: -5,
          comment_text: 'Test',
        })
      ).rejects.toThrow(AppError);
    });

    it('validates comment_text is not empty', async () => {
      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: null,
          error: { code: '23502', message: 'not_null_violation' },
        }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(
        addComment({
          deliverable_id: 'del-1',
          user_id: 'user-1',
          timestamp_seconds: 30,
          comment_text: '',
        })
      ).rejects.toThrow();
    });

    it('throws error when comment creation fails', async () => {
      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(
        addComment({
          deliverable_id: 'del-1',
          user_id: 'user-1',
          timestamp_seconds: 30,
          comment_text: 'Test',
        })
      ).rejects.toThrow(AppError);
    });
  });

  describe('getComments', () => {
    it('includes nested replies', async () => {
      const mockComments = [
        {
          id: 'comment-1',
          deliverable_id: 'del-1',
          timestamp_seconds: 30,
          comment_text: 'Parent comment',
          profiles: { full_name: 'John Doe' },
        },
      ];

      const mockReplies = [
        {
          id: 'reply-1',
          parent_comment_id: 'comment-1',
          comment_text: 'Reply comment',
          profiles: { full_name: 'Jane Doe' },
        },
      ];

      const parentChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        is: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue({ data: mockComments, error: null }),
      };

      const replyChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue({ data: mockReplies, error: null }),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(parentChain as any)
        .mockReturnValueOnce(replyChain as any);

      const result = await getComments('del-1');

      expect(result).toHaveLength(1);
      expect(result[0].replies).toBeDefined();
    });

    it('sorts by timestamp_seconds ascending', async () => {
      const mockComments = [
        { id: 'comment-1', timestamp_seconds: 10, profiles: {} },
        { id: 'comment-2', timestamp_seconds: 30, profiles: {} },
        { id: 'comment-3', timestamp_seconds: 20, profiles: {} },
      ];

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        is: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue({ data: mockComments, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await getComments('del-1');

      expect(mockChain.order).toHaveBeenCalledWith('timestamp_seconds', { ascending: true });
    });
  });

  describe('replyToComment', () => {
    it('inherits deliverable_id from parent', async () => {
      const mockParent = {
        deliverable_id: 'del-1',
        timestamp_seconds: 30,
      };

      const getParentChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockParent, error: null }),
      };

      const mockReply = {
        id: 'reply-1',
        deliverable_id: 'del-1',
        user_id: 'user-2',
        parent_comment_id: 'comment-1',
        timestamp_seconds: 30,
        comment_text: 'Reply text',
      };

      const insertChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockReply, error: null }),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(getParentChain as any)
        .mockReturnValueOnce(insertChain as any);

      const result = await replyToComment('comment-1', 'user-2', 'Reply text');

      expect(result.deliverable_id).toBe('del-1');
      expect(result.parent_comment_id).toBe('comment-1');
    });

    it('sets parent_comment_id correctly', async () => {
      const mockParent = {
        deliverable_id: 'del-1',
        timestamp_seconds: 30,
      };

      const getParentChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockParent, error: null }),
      };

      const mockReply = {
        id: 'reply-1',
        parent_comment_id: 'comment-1',
      };

      const insertChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockReply, error: null }),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(getParentChain as any)
        .mockReturnValueOnce(insertChain as any);

      const result = await replyToComment('comment-1', 'user-2', 'Reply');

      expect(result.parent_comment_id).toBe('comment-1');
    });

    it('throws error when parent comment not found', async () => {
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(
        replyToComment('invalid-id', 'user-2', 'Reply')
      ).rejects.toThrow(AppError);
    });
  });

  describe('resolveComment', () => {
    it('sets is_resolved to true', async () => {
      const mockResolved = {
        id: 'comment-1',
        is_resolved: true,
        resolved_at: '2024-01-15T11:00:00Z',
        resolved_by: 'user-1',
      };

      const mockChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockResolved, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await resolveComment('comment-1', 'user-1');

      expect(result.is_resolved).toBe(true);
      expect(result.resolved_by).toBe('user-1');
    });

    it('updates updated_at timestamp', async () => {
      const mockResolved = {
        id: 'comment-1',
        is_resolved: true,
        resolved_at: '2024-01-15T11:00:00Z',
        resolved_by: 'user-1',
      };

      const mockChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockResolved, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await resolveComment('comment-1', 'user-1');

      expect(result.resolved_at).toBeDefined();
      expect(mockChain.update).toHaveBeenCalledWith(
        expect.objectContaining({ is_resolved: true })
      );
    });

    it('throws error when comment not found', async () => {
      const mockChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(resolveComment('invalid-id', 'user-1')).rejects.toThrow(AppError);
    });
  });

  describe('updateViewerStatus', () => {
    it('upserts viewer entry', async () => {
      const mockViewer = {
        id: 'viewer-1',
        deliverable_id: 'del-1',
        user_id: 'user-1',
        last_seen_at: '2024-01-15T10:00:00Z',
        current_timestamp_seconds: 45,
      };

      const mockChain = {
        upsert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockViewer, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await updateViewerStatus('del-1', 'user-1', 45);

      expect(result.current_timestamp_seconds).toBe(45);
      expect(mockChain.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          deliverable_id: 'del-1',
          user_id: 'user-1',
          current_timestamp_seconds: 45,
        }),
        { onConflict: 'deliverable_id,user_id' }
      );
    });

    it('updates last_seen_at to current time', async () => {
      const mockViewer = {
        deliverable_id: 'del-1',
        user_id: 'user-1',
        last_seen_at: '2024-01-15T10:00:00Z',
      };

      const mockChain = {
        upsert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockViewer, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await updateViewerStatus('del-1', 'user-1');

      expect(result.last_seen_at).toBeDefined();
    });
  });

  describe('getActiveViewers', () => {
    it('filters viewers by last 5 minutes', async () => {
      const mockViewers = [
        {
          id: 'viewer-1',
          deliverable_id: 'del-1',
          user_id: 'user-1',
          last_seen_at: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
          profiles: { full_name: 'John Doe' },
        },
      ];

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        gte: vi.fn().mockResolvedValue({ data: mockViewers, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getActiveViewers('del-1');

      expect(result).toHaveLength(1);
      expect(mockChain.gte).toHaveBeenCalled();
    });

    it('returns empty array when no active viewers', async () => {
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        gte: vi.fn().mockResolvedValue({ data: [], error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getActiveViewers('del-1');

      expect(result).toEqual([]);
    });
  });
});
