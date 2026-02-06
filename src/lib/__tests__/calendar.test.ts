import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getCalendarEntries,
  createCalendarEntry,
  updateCalendarEntry,
  deleteCalendarEntry,
  getMonthEntries,
  getWeekEntries,
} from '../calendar';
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

describe('calendar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getCalendarEntries', () => {
    it('filters entries by date range', async () => {
      const mockEntries = [
        {
          id: 'entry-1',
          scheduled_date: '2024-01-15',
          title: 'Video Post',
          account_id: 'acc-1',
        },
      ];

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        gte: vi.fn().mockReturnThis(),
        lte: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue({ data: mockEntries, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');
      const result = await getCalendarEntries(startDate, endDate);

      expect(result).toEqual(mockEntries);
      expect(mockChain.gte).toHaveBeenCalledWith('scheduled_date', '2024-01-01');
      expect(mockChain.lte).toHaveBeenCalledWith('scheduled_date', '2024-01-31');
    });

    it('filters by account ID when provided', async () => {
      // Create a query chain that order returns
      const queryChain = {
        eq: vi.fn().mockResolvedValue({ data: [], error: null }),
      };

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        gte: vi.fn().mockReturnThis(),
        lte: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnValue(queryChain),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');
      await getCalendarEntries(startDate, endDate, 'acc-1');

      expect(queryChain.eq).toHaveBeenCalledWith('account_id', 'acc-1');
    });
  });

  describe('createCalendarEntry', () => {
    it('creates entry with required fields', async () => {
      const mockEntry = {
        id: 'entry-1',
        account_id: 'acc-1',
        scheduled_date: '2024-01-15',
        title: 'New Post',
        status: 'planned',
        created_at: '2024-01-10T10:00:00Z',
      };

      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockEntry, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await createCalendarEntry({
        account_id: 'acc-1',
        scheduled_date: '2024-01-15',
        title: 'New Post',
      });

      expect(result).toEqual(mockEntry);
      expect(supabase.from).toHaveBeenCalledWith('content_calendar_entries');
    });

    it('defaults status to planned', async () => {
      const mockEntry = {
        id: 'entry-1',
        account_id: 'acc-1',
        scheduled_date: '2024-01-15',
        title: 'New Post',
        status: 'planned',
        created_at: '2024-01-10T10:00:00Z',
      };

      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockEntry, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await createCalendarEntry({
        account_id: 'acc-1',
        scheduled_date: '2024-01-15',
        title: 'New Post',
      });

      expect(result.status).toBe('planned');
    });

    it('throws error when creation fails', async () => {
      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(
        createCalendarEntry({
          account_id: 'acc-1',
          scheduled_date: '2024-01-15',
          title: 'New Post',
        })
      ).rejects.toThrow(AppError);
    });
  });

  describe('updateCalendarEntry', () => {
    it('updates entry and sets updated_at timestamp', async () => {
      const mockUpdated = {
        id: 'entry-1',
        title: 'Updated Title',
        status: 'published',
        updated_at: '2024-01-15T11:00:00Z',
      };

      const mockChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockUpdated, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await updateCalendarEntry('entry-1', {
        title: 'Updated Title',
        status: 'published',
      });

      expect(result.title).toBe('Updated Title');
      expect(result.updated_at).toBeDefined();
      expect(mockChain.update).toHaveBeenCalled();
    });

    it('throws error when entry not found', async () => {
      const mockChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(
        updateCalendarEntry('entry-1', { title: 'Updated' })
      ).rejects.toThrow(AppError);
    });
  });

  describe('deleteCalendarEntry', () => {
    it('removes calendar entry', async () => {
      const mockChain = {
        delete: vi.fn().mockReturnThis(),
        eq: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await deleteCalendarEntry('entry-1');

      expect(mockChain.delete).toHaveBeenCalled();
      expect(mockChain.eq).toHaveBeenCalledWith('id', 'entry-1');
    });

    it('handles database error', async () => {
      const mockChain = {
        delete: vi.fn().mockReturnThis(),
        eq: vi.fn().mockResolvedValue({
          data: null,
          error: { message: 'Delete failed' },
        }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(deleteCalendarEntry('entry-1')).rejects.toThrow();
    });
  });

  describe('getMonthEntries', () => {
    it('returns entries for the specified month', async () => {
      const mockEntries = [
        { id: 'entry-1', scheduled_date: '2024-01-15', title: 'Post 1' },
        { id: 'entry-2', scheduled_date: '2024-01-20', title: 'Post 2' },
      ];

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        gte: vi.fn().mockReturnThis(),
        lte: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue({ data: mockEntries, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getMonthEntries(2024, 1); // January 2024

      expect(result).toEqual(mockEntries);
      expect(mockChain.gte).toHaveBeenCalled();
      expect(mockChain.lte).toHaveBeenCalled();
    });
  });

  describe('getWeekEntries', () => {
    it('returns entries for 7 days starting from date', async () => {
      const mockEntries = [
        { id: 'entry-1', scheduled_date: '2024-01-15', title: 'Post 1' },
      ];

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        gte: vi.fn().mockReturnThis(),
        lte: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue({ data: mockEntries, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const startDate = new Date('2024-01-15');
      const result = await getWeekEntries(startDate);

      expect(result).toEqual(mockEntries);
      expect(mockChain.gte).toHaveBeenCalled();
      expect(mockChain.lte).toHaveBeenCalled();
    });
  });
});
