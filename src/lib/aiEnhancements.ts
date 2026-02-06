import { supabase } from './supabaseClient';
import type { AIProcessingJob, NewAIProcessingJob, AIJobType } from '../types/features';
import { AppError, handleDatabaseError } from './errorHandling';
import { logger } from './logger';

/**
 * Create a new AI processing job
 */
export async function createAIJob(job: NewAIProcessingJob): Promise<AIProcessingJob> {
  try {
    logger.info('Creating AI processing job', job);

    const { data, error } = await supabase
      .from('ai_processing_jobs')
      .insert(job)
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('Failed to create AI job', 'AI_JOB_CREATE_FAILED', 500);
    }

    logger.info('AI job created', { id: data.id, type: data.job_type });
    return data;
  } catch (error) {
    logger.error('Error creating AI job', { error, job });
    throw error;
  }
}

/**
 * Generate captions for a deliverable
 */
export async function generateCaptions(deliverableId: string): Promise<AIProcessingJob> {
  return createAIJob({ deliverable_id: deliverableId, job_type: 'captions' });
}

/**
 * Generate thumbnail suggestions for a deliverable
 */
export async function generateThumbnails(deliverableId: string): Promise<AIProcessingJob> {
  return createAIJob({ deliverable_id: deliverableId, job_type: 'thumbnails' });
}

/**
 * Generate clip suggestions for a deliverable
 */
export async function suggestClips(deliverableId: string): Promise<AIProcessingJob> {
  return createAIJob({ deliverable_id: deliverableId, job_type: 'clip_suggestions' });
}

/**
 * Run scene detection on a deliverable
 */
export async function detectScenes(deliverableId: string): Promise<AIProcessingJob> {
  return createAIJob({ deliverable_id: deliverableId, job_type: 'scene_detection' });
}

/**
 * Get AI job status
 */
export async function getAIJobStatus(jobId: string): Promise<AIProcessingJob | null> {
  try {
    const { data, error } = await supabase
      .from('ai_processing_jobs')
      .select('*')
      .eq('id', jobId)
      .maybeSingle();

    if (error) throw handleDatabaseError(error);
    return data;
  } catch (error) {
    logger.error('Error fetching AI job status', { error, jobId });
    throw error;
  }
}

/**
 * Get all AI jobs for a deliverable
 */
export async function getAIJobs(
  deliverableId: string,
  jobType?: AIJobType
): Promise<AIProcessingJob[]> {
  try {
    let query = supabase
      .from('ai_processing_jobs')
      .select('*')
      .eq('deliverable_id', deliverableId)
      .order('created_at', { ascending: false });

    if (jobType) {
      query = query.eq('job_type', jobType);
    }

    const { data, error } = await query;

    if (error) throw handleDatabaseError(error);
    return data || [];
  } catch (error) {
    logger.error('Error fetching AI jobs', { error, deliverableId, jobType });
    throw error;
  }
}

/**
 * Update AI job progress
 */
export async function updateAIJobProgress(
  jobId: string,
  progressPercent: number
): Promise<AIProcessingJob> {
  try {
    if (progressPercent < 0 || progressPercent > 100) {
      throw new AppError('Invalid progress percentage', 'INVALID_PROGRESS', 400);
    }

    const { data, error } = await supabase
      .from('ai_processing_jobs')
      .update({ progress_percent: progressPercent, status: 'processing' })
      .eq('id', jobId)
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('AI job not found', 'AI_JOB_NOT_FOUND', 404);
    }

    return data;
  } catch (error) {
    logger.error('Error updating AI job progress', { error, jobId, progressPercent });
    throw error;
  }
}

/**
 * Mark AI job as completed
 */
export async function completeAIJob(
  jobId: string,
  resultData: Record<string, unknown>
): Promise<AIProcessingJob> {
  try {
    const job = await getAIJobStatus(jobId);
    if (!job) {
      throw new AppError('AI job not found', 'AI_JOB_NOT_FOUND', 404);
    }

    const processingTime = job.started_at
      ? Math.floor((Date.now() - new Date(job.started_at).getTime()) / 1000)
      : 0;

    const { data, error } = await supabase
      .from('ai_processing_jobs')
      .update({
        status: 'completed',
        progress_percent: 100,
        result_data: resultData,
        processing_time_seconds: processingTime,
        completed_at: new Date().toISOString(),
      })
      .eq('id', jobId)
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('AI job not found', 'AI_JOB_NOT_FOUND', 404);
    }

    logger.info('AI job completed', { id: jobId, processingTime });
    return data;
  } catch (error) {
    logger.error('Error completing AI job', { error, jobId });
    throw error;
  }
}

/**
 * Mark AI job as failed
 */
export async function failAIJob(jobId: string, errorMessage: string): Promise<AIProcessingJob> {
  try {
    const { data, error } = await supabase
      .from('ai_processing_jobs')
      .update({
        status: 'failed',
        error_message: errorMessage,
        completed_at: new Date().toISOString(),
      })
      .eq('id', jobId)
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('AI job not found', 'AI_JOB_NOT_FOUND', 404);
    }

    logger.error('AI job failed', { id: jobId, errorMessage });
    return data;
  } catch (error) {
    logger.error('Error failing AI job', { error, jobId });
    throw error;
  }
}

/**
 * Start AI job (mark as processing)
 */
export async function startAIJob(jobId: string): Promise<AIProcessingJob> {
  try {
    const { data, error } = await supabase
      .from('ai_processing_jobs')
      .update({
        status: 'processing',
        started_at: new Date().toISOString(),
      })
      .eq('id', jobId)
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('AI job not found', 'AI_JOB_NOT_FOUND', 404);
    }

    logger.info('AI job started', { id: jobId });
    return data;
  } catch (error) {
    logger.error('Error starting AI job', { error, jobId });
    throw error;
  }
}

/**
 * Get pending AI jobs (for worker/cron job)
 */
export async function getPendingAIJobs(limit = 10): Promise<AIProcessingJob[]> {
  try {
    const { data, error } = await supabase
      .from('ai_processing_jobs')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
      .limit(limit);

    if (error) throw handleDatabaseError(error);
    return data || [];
  } catch (error) {
    logger.error('Error fetching pending AI jobs', { error });
    throw error;
  }
}
