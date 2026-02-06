import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  createBrandKit,
  updateBrandKit,
  getActiveBrandKit,
  getBrandKits,
  uploadBrandAsset,
  getBrandAssets,
  deleteBrandKit,
} from '../brandKits';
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

describe('brandKits', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createBrandKit', () => {
    it('deactivates other kits when is_active is true', async () => {
      const mockKit = {
        id: 'kit-1',
        account_id: 'acc-1',
        name: 'Main Brand',
        is_active: true,
        created_at: '2024-01-15T10:00:00Z',
      };

      const updateChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      const insertChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockKit, error: null }),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(updateChain as any)
        .mockReturnValueOnce(insertChain as any);

      const result = await createBrandKit({
        account_id: 'acc-1',
        name: 'Main Brand',
        is_active: true,
      });

      expect(result).toEqual(mockKit);
      expect(updateChain.update).toHaveBeenCalledWith({ is_active: false });
    });

    it('validates name is required', async () => {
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
        createBrandKit({
          account_id: 'acc-1',
          name: '',
          is_active: false,
        })
      ).rejects.toThrow();
    });

    it('throws error when creation fails', async () => {
      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(
        createBrandKit({
          account_id: 'acc-1',
          name: 'Brand',
          is_active: false,
        })
      ).rejects.toThrow(AppError);
    });
  });

  describe('updateBrandKit', () => {
    it('activates kit and deactivates others', async () => {
      const selectChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: { account_id: 'acc-1' },
          error: null,
        }),
      };

      const deactivateChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        neq: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      const updateChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: { id: 'kit-1', is_active: true },
          error: null,
        }),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(selectChain as any)
        .mockReturnValueOnce(deactivateChain as any)
        .mockReturnValueOnce(updateChain as any);

      const result = await updateBrandKit('kit-1', { is_active: true });

      expect(result.is_active).toBe(true);
      expect(deactivateChain.update).toHaveBeenCalledWith({ is_active: false });
    });

    it('ensures only one active kit per account', async () => {
      const selectChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: { account_id: 'acc-1' },
          error: null,
        }),
      };

      const deactivateChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        neq: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      const updateChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: { id: 'kit-1', is_active: true },
          error: null,
        }),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(selectChain as any)
        .mockReturnValueOnce(deactivateChain as any)
        .mockReturnValueOnce(updateChain as any);

      await updateBrandKit('kit-1', { is_active: true });

      expect(deactivateChain.neq).toHaveBeenCalledWith('id', 'kit-1');
    });

    it('throws error when kit not found', async () => {
      const mockChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(updateBrandKit('kit-1', { name: 'Updated' })).rejects.toThrow(AppError);
    });
  });

  describe('getActiveBrandKit', () => {
    it('returns only the active brand kit', async () => {
      const mockKit = {
        id: 'kit-1',
        account_id: 'acc-1',
        name: 'Active Kit',
        is_active: true,
      };

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: mockKit, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getActiveBrandKit('acc-1');

      expect(result).toEqual(mockKit);
      expect(mockChain.eq).toHaveBeenCalledWith('is_active', true);
    });

    it('returns null when no active kit exists', async () => {
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getActiveBrandKit('acc-1');

      expect(result).toBeNull();
    });
  });

  describe('getBrandKits', () => {
    it('returns all kits for an account', async () => {
      const mockKits = [
        { id: 'kit-1', name: 'Kit 1', is_active: true },
        { id: 'kit-2', name: 'Kit 2', is_active: false },
      ];

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue({ data: mockKits, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getBrandKits('acc-1');

      expect(result).toEqual(mockKits);
      expect(result).toHaveLength(2);
    });
  });

  describe('uploadBrandAsset', () => {
    it('uploads asset with file metadata', async () => {
      const mockAsset = {
        id: 'asset-1',
        brand_kit_id: 'kit-1',
        asset_type: 'logo',
        file_url: 'https://example.com/logo.png',
        created_at: '2024-01-15T10:00:00Z',
      };

      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockAsset, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await uploadBrandAsset({
        brand_kit_id: 'kit-1',
        asset_type: 'logo',
        file_url: 'https://example.com/logo.png',
      });

      expect(result).toEqual(mockAsset);
    });

    it('throws error when upload fails', async () => {
      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(
        uploadBrandAsset({
          brand_kit_id: 'kit-1',
          asset_type: 'logo',
          file_url: 'https://example.com/logo.png',
        })
      ).rejects.toThrow(AppError);
    });
  });

  describe('getBrandAssets', () => {
    it('filters assets by brand_kit_id', async () => {
      const mockAssets = [
        { id: 'asset-1', asset_type: 'logo', file_url: 'logo.png' },
        { id: 'asset-2', asset_type: 'color', file_url: 'colors.json' },
      ];

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue({ data: mockAssets, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getBrandAssets('kit-1');

      expect(result).toEqual(mockAssets);
      expect(mockChain.eq).toHaveBeenCalledWith('brand_kit_id', 'kit-1');
    });
  });

  describe('deleteBrandKit', () => {
    it('cascades deletion to assets', async () => {
      const mockChain = {
        delete: vi.fn().mockReturnThis(),
        eq: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await deleteBrandKit('kit-1');

      expect(mockChain.delete).toHaveBeenCalled();
      expect(mockChain.eq).toHaveBeenCalledWith('id', 'kit-1');
    });
  });
});
