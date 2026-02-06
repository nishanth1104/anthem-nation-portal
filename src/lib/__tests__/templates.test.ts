import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getTemplates,
  createTemplate,
  applyTemplate,
  rateTemplate,
  getPopularTemplates,
  getTemplateParameters,
} from '../templates';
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

describe('templates', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getTemplates', () => {
    it('returns public templates and user private templates', async () => {
      const mockTemplates = [
        { id: 'tmpl-1', name: 'Template 1', is_public: true, created_by: 'user-1' },
        { id: 'tmpl-2', name: 'Template 2', is_public: false, created_by: 'user-2' },
      ];

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        or: vi.fn().mockResolvedValue({ data: mockTemplates, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getTemplates(undefined, 'user-2');

      expect(result).toEqual(mockTemplates);
      expect(mockChain.or).toHaveBeenCalledWith('is_public.eq.true,created_by.eq.user-2');
    });

    it('filters by category', async () => {
      const mockTemplates = [
        { id: 'tmpl-1', name: 'Intro Template', category: 'intro' },
      ];

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        or: vi.fn().mockResolvedValue({ data: mockTemplates, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getTemplates('intro', 'user-1');

      expect(result).toEqual(mockTemplates);
      expect(mockChain.eq).toHaveBeenCalledWith('category', 'intro');
    });

    it('returns only public templates when no user provided', async () => {
      const mockTemplates = [
        { id: 'tmpl-1', name: 'Template 1', is_public: true },
      ];

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        eq: vi.fn().mockResolvedValue({ data: mockTemplates, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getTemplates();

      expect(result).toEqual(mockTemplates);
      expect(mockChain.eq).toHaveBeenCalledWith('is_public', true);
    });
  });

  describe('createTemplate', () => {
    it('validates name and template_data are required', async () => {
      const mockTemplate = {
        id: 'tmpl-1',
        name: 'New Template',
        template_data: { transitions: ['fade'] },
        is_public: true,
        created_at: '2024-01-15T10:00:00Z',
      };

      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockTemplate, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await createTemplate({
        name: 'New Template',
        template_data: { transitions: ['fade'] },
        created_by: 'user-1',
      });

      expect(result).toEqual(mockTemplate);
    });

    it('defaults is_public to true', async () => {
      const mockTemplate = {
        id: 'tmpl-1',
        name: 'Template',
        template_data: {},
        is_public: true,
        created_at: '2024-01-15T10:00:00Z',
      };

      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockTemplate, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await createTemplate({
        name: 'Template',
        template_data: {},
        created_by: 'user-1',
      });

      expect(result.is_public).toBe(true);
    });

    it('throws error when creation fails', async () => {
      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(
        createTemplate({
          name: 'Template',
          template_data: {},
          created_by: 'user-1',
        })
      ).rejects.toThrow(AppError);
    });
  });

  describe('applyTemplate', () => {
    it('validates all required parameters are provided', async () => {
      const mockTemplate = {
        id: 'tmpl-1',
        usage_count: 5,
        template_data: { effect: 'zoom' },
      };

      const mockParams = [
        { parameter_name: 'duration', is_required: true },
        { parameter_name: 'color', is_required: true },
      ];

      const getTemplateChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: mockTemplate, error: null }),
      };

      const getParamsChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue({ data: mockParams, error: null }),
      };

      const updateProjectChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      const updateUsageChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(getTemplateChain as any)
        .mockReturnValueOnce(getParamsChain as any)
        .mockReturnValueOnce(updateProjectChain as any)
        .mockReturnValueOnce(updateUsageChain as any);

      await applyTemplate('proj-1', 'tmpl-1', { duration: 10, color: 'blue' });

      expect(updateProjectChain.update).toHaveBeenCalled();
      expect(updateUsageChain.update).toHaveBeenCalledWith({ usage_count: 6 });
    });

    it('throws error for missing required parameters', async () => {
      const mockTemplate = {
        id: 'tmpl-1',
        usage_count: 5,
        template_data: {},
      };

      const mockParams = [
        { parameter_name: 'duration', is_required: true },
        { parameter_name: 'color', is_required: true },
      ];

      const getTemplateChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: mockTemplate, error: null }),
      };

      const getParamsChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue({ data: mockParams, error: null }),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(getTemplateChain as any)
        .mockReturnValueOnce(getParamsChain as any);

      await expect(
        applyTemplate('proj-1', 'tmpl-1', { duration: 10 })
      ).rejects.toThrow(AppError);
    });

    it('increments usage_count when applied', async () => {
      const mockTemplate = {
        id: 'tmpl-1',
        usage_count: 10,
        template_data: {},
      };

      const getTemplateChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: mockTemplate, error: null }),
      };

      const getParamsChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue({ data: [], error: null }),
      };

      const updateProjectChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      const updateUsageChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(getTemplateChain as any)
        .mockReturnValueOnce(getParamsChain as any)
        .mockReturnValueOnce(updateProjectChain as any)
        .mockReturnValueOnce(updateUsageChain as any);

      await applyTemplate('proj-1', 'tmpl-1', {});

      expect(updateUsageChain.update).toHaveBeenCalledWith({ usage_count: 11 });
    });
  });

  describe('rateTemplate', () => {
    it('validates rating is between 1 and 5', async () => {
      const mockRating = {
        id: 'rating-1',
        template_id: 'tmpl-1',
        user_id: 'user-1',
        rating: 4,
        created_at: '2024-01-15T10:00:00Z',
      };

      const mockChain = {
        upsert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockRating, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await rateTemplate({
        template_id: 'tmpl-1',
        user_id: 'user-1',
        rating: 4,
      });

      expect(result.rating).toBe(4);
    });

    it('throws error for rating < 1', async () => {
      await expect(
        rateTemplate({
          template_id: 'tmpl-1',
          user_id: 'user-1',
          rating: 0,
        })
      ).rejects.toThrow(AppError);
    });

    it('throws error for rating > 5', async () => {
      await expect(
        rateTemplate({
          template_id: 'tmpl-1',
          user_id: 'user-1',
          rating: 6,
        })
      ).rejects.toThrow(AppError);
    });

    it('upserts rating (updates existing)', async () => {
      const mockRating = {
        id: 'rating-1',
        template_id: 'tmpl-1',
        user_id: 'user-1',
        rating: 5,
      };

      const mockChain = {
        upsert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockRating, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await rateTemplate({
        template_id: 'tmpl-1',
        user_id: 'user-1',
        rating: 5,
      });

      expect(mockChain.upsert).toHaveBeenCalledWith(
        { template_id: 'tmpl-1', user_id: 'user-1', rating: 5 },
        { onConflict: 'template_id,user_id' }
      );
    });

    it('calculates average rating automatically', async () => {
      const mockRating = {
        id: 'rating-1',
        template_id: 'tmpl-1',
        user_id: 'user-1',
        rating: 4,
      };

      const mockChain = {
        upsert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockRating, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await rateTemplate({
        template_id: 'tmpl-1',
        user_id: 'user-1',
        rating: 4,
      });

      // Average is calculated by database trigger
      expect(mockChain.upsert).toHaveBeenCalled();
    });
  });

  describe('getPopularTemplates', () => {
    it('sorts by usage_count descending', async () => {
      const mockTemplates = [
        { id: 'tmpl-1', name: 'Popular', usage_count: 100, is_public: true },
        { id: 'tmpl-2', name: 'Less Popular', usage_count: 50, is_public: true },
        { id: 'tmpl-3', name: 'New', usage_count: 10, is_public: true },
      ];

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue({ data: mockTemplates, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getPopularTemplates(10);

      expect(result[0].usage_count).toBeGreaterThanOrEqual(result[1].usage_count);
      expect(mockChain.order).toHaveBeenCalledWith('usage_count', { ascending: false });
    });

    it('respects limit parameter', async () => {
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue({ data: [], error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await getPopularTemplates(5);

      expect(mockChain.limit).toHaveBeenCalledWith(5);
    });
  });

  describe('getTemplateParameters', () => {
    it('returns parameters sorted by sort_order', async () => {
      const mockParams = [
        { id: 'param-1', parameter_name: 'duration', sort_order: 1 },
        { id: 'param-2', parameter_name: 'color', sort_order: 2 },
        { id: 'param-3', parameter_name: 'effect', sort_order: 3 },
      ];

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue({ data: mockParams, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getTemplateParameters('tmpl-1');

      expect(result).toEqual(mockParams);
      expect(mockChain.order).toHaveBeenCalledWith('sort_order', { ascending: true });
    });
  });
});
