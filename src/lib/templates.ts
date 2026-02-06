import { supabase } from './supabaseClient';
import type {
  VideoTemplate,
  NewVideoTemplate,
  TemplateParameter,
  NewTemplateParameter,
  TemplateRating,
  NewTemplateRating,
} from '../types/features';
import { AppError, handleDatabaseError } from './errorHandling';
import { logger } from './logger';

/**
 * Get all templates (public + user's own private templates)
 */
export async function getTemplates(
  category?: string,
  userId?: string
): Promise<VideoTemplate[]> {
  try {
    logger.info('Fetching templates', { category, userId });

    let query = supabase
      .from('video_templates')
      .select('*')
      .order('usage_count', { ascending: false });

    // Filter by category if provided
    if (category) {
      query = query.eq('category', category);
    }

    // Show public templates + user's own private templates
    if (userId) {
      query = query.or(`is_public.eq.true,created_by.eq.${userId}`);
    } else {
      query = query.eq('is_public', true);
    }

    const { data, error } = await query;

    if (error) throw handleDatabaseError(error);
    return data || [];
  } catch (error) {
    logger.error('Error fetching templates', { error, category });
    throw error;
  }
}

/**
 * Get a single template by ID
 */
export async function getTemplate(id: string): Promise<VideoTemplate | null> {
  try {
    const { data, error } = await supabase
      .from('video_templates')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw handleDatabaseError(error);
    return data;
  } catch (error) {
    logger.error('Error fetching template', { error, id });
    throw error;
  }
}

/**
 * Create a new template
 */
export async function createTemplate(template: NewVideoTemplate): Promise<VideoTemplate> {
  try {
    logger.info('Creating template', { name: template.name });

    const { data, error } = await supabase
      .from('video_templates')
      .insert(template)
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('Failed to create template', 'TEMPLATE_CREATE_FAILED', 500);
    }

    logger.info('Template created', { id: data.id });
    return data;
  } catch (error) {
    logger.error('Error creating template', { error, template });
    throw error;
  }
}

/**
 * Update a template
 */
export async function updateTemplate(
  id: string,
  updates: Partial<Omit<VideoTemplate, 'id' | 'created_at' | 'usage_count' | 'average_rating'>>
): Promise<VideoTemplate> {
  try {
    logger.info('Updating template', { id });

    const { data, error } = await supabase
      .from('video_templates')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('Template not found', 'TEMPLATE_NOT_FOUND', 404);
    }

    logger.info('Template updated', { id });
    return data;
  } catch (error) {
    logger.error('Error updating template', { error, id });
    throw error;
  }
}

/**
 * Delete a template
 */
export async function deleteTemplate(id: string): Promise<void> {
  try {
    logger.info('Deleting template', { id });

    const { error } = await supabase.from('video_templates').delete().eq('id', id);

    if (error) throw handleDatabaseError(error);

    logger.info('Template deleted', { id });
  } catch (error) {
    logger.error('Error deleting template', { error, id });
    throw error;
  }
}

/**
 * Get template parameters
 */
export async function getTemplateParameters(templateId: string): Promise<TemplateParameter[]> {
  try {
    const { data, error } = await supabase
      .from('template_parameters')
      .select('*')
      .eq('template_id', templateId)
      .order('sort_order', { ascending: true });

    if (error) throw handleDatabaseError(error);
    return data || [];
  } catch (error) {
    logger.error('Error fetching template parameters', { error, templateId });
    throw error;
  }
}

/**
 * Create a template parameter
 */
export async function createTemplateParameter(
  parameter: NewTemplateParameter
): Promise<TemplateParameter> {
  try {
    const { data, error } = await supabase
      .from('template_parameters')
      .insert(parameter)
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('Failed to create parameter', 'PARAMETER_CREATE_FAILED', 500);
    }

    return data;
  } catch (error) {
    logger.error('Error creating template parameter', { error, parameter });
    throw error;
  }
}

/**
 * Apply a template to a project
 */
export async function applyTemplate(
  projectId: string,
  templateId: string,
  params?: Record<string, any>
): Promise<void> {
  try {
    logger.info('Applying template to project', { projectId, templateId });

    // Get template and parameters
    const template = await getTemplate(templateId);
    if (!template) {
      throw new AppError('Template not found', 'TEMPLATE_NOT_FOUND', 404);
    }

    const parameters = await getTemplateParameters(templateId);

    // Validate required parameters
    const requiredParams = parameters.filter((p) => p.is_required);
    const missingParams = requiredParams.filter((p) => !params?.[p.parameter_name]);

    if (missingParams.length > 0) {
      throw new AppError(
        `Missing required parameters: ${missingParams.map((p) => p.parameter_name).join(', ')}`,
        'MISSING_PARAMETERS',
        400
      );
    }

    // Apply template data to project (implementation depends on project structure)
    // This is a placeholder - actual implementation would update project metadata
    const { error } = await supabase
      .from('projects')
      .update({
        metadata: {
          template_id: templateId,
          template_params: params,
          template_data: template.template_data,
        },
      })
      .eq('id', projectId);

    if (error) throw handleDatabaseError(error);

    // Increment template usage count
    await supabase
      .from('video_templates')
      .update({ usage_count: template.usage_count + 1 })
      .eq('id', templateId);

    logger.info('Template applied successfully', { projectId, templateId });
  } catch (error) {
    logger.error('Error applying template', { error, projectId, templateId });
    throw error;
  }
}

/**
 * Rate a template
 */
export async function rateTemplate(rating: NewTemplateRating): Promise<TemplateRating> {
  try {
    logger.info('Rating template', { templateId: rating.template_id, rating: rating.rating });

    // Validate rating
    if (rating.rating < 1 || rating.rating > 5) {
      throw new AppError('Rating must be between 1 and 5', 'INVALID_RATING', 400);
    }

    const { data, error } = await supabase
      .from('template_ratings')
      .upsert(rating, { onConflict: 'template_id,user_id' })
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('Failed to rate template', 'RATING_CREATE_FAILED', 500);
    }

    // Average rating is updated automatically by trigger
    return data;
  } catch (error) {
    logger.error('Error rating template', { error, rating });
    throw error;
  }
}

/**
 * Get template ratings
 */
export async function getTemplateRatings(templateId: string): Promise<TemplateRating[]> {
  try {
    const { data, error } = await supabase
      .from('template_ratings')
      .select('*')
      .eq('template_id', templateId)
      .order('created_at', { ascending: false });

    if (error) throw handleDatabaseError(error);
    return data || [];
  } catch (error) {
    logger.error('Error fetching template ratings', { error, templateId });
    throw error;
  }
}

/**
 * Get popular templates
 */
export async function getPopularTemplates(limit = 10): Promise<VideoTemplate[]> {
  try {
    const { data, error } = await supabase
      .from('video_templates')
      .select('*')
      .eq('is_public', true)
      .order('usage_count', { ascending: false })
      .limit(limit);

    if (error) throw handleDatabaseError(error);
    return data || [];
  } catch (error) {
    logger.error('Error fetching popular templates', { error });
    throw error;
  }
}
