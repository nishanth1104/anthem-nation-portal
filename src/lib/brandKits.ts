import { supabase } from './supabaseClient';
import type { BrandKit, NewBrandKit, BrandAsset, NewBrandAsset } from '../types/features';
import { AppError, handleDatabaseError } from './errorHandling';
import { logger } from './logger';

/**
 * Get all brand kits for an account
 */
export async function getBrandKits(accountId: string): Promise<BrandKit[]> {
  try {
    logger.info('Fetching brand kits', { accountId });

    const { data, error } = await supabase
      .from('brand_kits')
      .select('*')
      .eq('account_id', accountId)
      .order('created_at', { ascending: false });

    if (error) throw handleDatabaseError(error);
    return data || [];
  } catch (error) {
    logger.error('Error fetching brand kits', { error, accountId });
    throw error;
  }
}

/**
 * Get active brand kit for an account
 */
export async function getActiveBrandKit(accountId: string): Promise<BrandKit | null> {
  try {
    const { data, error } = await supabase
      .from('brand_kits')
      .select('*')
      .eq('account_id', accountId)
      .eq('is_active', true)
      .maybeSingle();

    if (error) throw handleDatabaseError(error);
    return data;
  } catch (error) {
    logger.error('Error fetching active brand kit', { error, accountId });
    throw error;
  }
}

/**
 * Create a new brand kit
 */
export async function createBrandKit(brandKit: NewBrandKit): Promise<BrandKit> {
  try {
    logger.info('Creating brand kit', { name: brandKit.name });

    // If this kit is set to active, deactivate others
    if (brandKit.is_active) {
      await supabase
        .from('brand_kits')
        .update({ is_active: false })
        .eq('account_id', brandKit.account_id);
    }

    const { data, error } = await supabase
      .from('brand_kits')
      .insert(brandKit)
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('Failed to create brand kit', 'BRAND_KIT_CREATE_FAILED', 500);
    }

    logger.info('Brand kit created', { id: data.id });
    return data;
  } catch (error) {
    logger.error('Error creating brand kit', { error, brandKit });
    throw error;
  }
}

/**
 * Update a brand kit
 */
export async function updateBrandKit(
  id: string,
  updates: Partial<Omit<BrandKit, 'id' | 'account_id' | 'created_at'>>
): Promise<BrandKit> {
  try {
    logger.info('Updating brand kit', { id });

    // If setting this kit to active, deactivate others
    if (updates.is_active) {
      const { data: currentKit } = await supabase
        .from('brand_kits')
        .select('account_id')
        .eq('id', id)
        .single();

      if (currentKit) {
        await supabase
          .from('brand_kits')
          .update({ is_active: false })
          .eq('account_id', currentKit.account_id)
          .neq('id', id);
      }
    }

    const { data, error } = await supabase
      .from('brand_kits')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('Brand kit not found', 'BRAND_KIT_NOT_FOUND', 404);
    }

    logger.info('Brand kit updated', { id });
    return data;
  } catch (error) {
    logger.error('Error updating brand kit', { error, id });
    throw error;
  }
}

/**
 * Delete a brand kit
 */
export async function deleteBrandKit(id: string): Promise<void> {
  try {
    logger.info('Deleting brand kit', { id });

    const { error } = await supabase.from('brand_kits').delete().eq('id', id);

    if (error) throw handleDatabaseError(error);

    logger.info('Brand kit deleted', { id });
  } catch (error) {
    logger.error('Error deleting brand kit', { error, id });
    throw error;
  }
}

/**
 * Upload a brand asset
 */
export async function uploadBrandAsset(asset: NewBrandAsset): Promise<BrandAsset> {
  try {
    logger.info('Uploading brand asset', { type: asset.asset_type });

    const { data, error } = await supabase.from('brand_assets').insert(asset).select().single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('Failed to upload brand asset', 'BRAND_ASSET_UPLOAD_FAILED', 500);
    }

    logger.info('Brand asset uploaded', { id: data.id });
    return data;
  } catch (error) {
    logger.error('Error uploading brand asset', { error, asset });
    throw error;
  }
}

/**
 * Get all assets for a brand kit
 */
export async function getBrandAssets(brandKitId: string): Promise<BrandAsset[]> {
  try {
    const { data, error } = await supabase
      .from('brand_assets')
      .select('*')
      .eq('brand_kit_id', brandKitId)
      .order('created_at', { ascending: false });

    if (error) throw handleDatabaseError(error);
    return data || [];
  } catch (error) {
    logger.error('Error fetching brand assets', { error, brandKitId });
    throw error;
  }
}

/**
 * Delete a brand asset
 */
export async function deleteBrandAsset(id: string): Promise<void> {
  try {
    logger.info('Deleting brand asset', { id });

    const { error } = await supabase.from('brand_assets').delete().eq('id', id);

    if (error) throw handleDatabaseError(error);

    logger.info('Brand asset deleted', { id });
  } catch (error) {
    logger.error('Error deleting brand asset', { error, id });
    throw error;
  }
}
