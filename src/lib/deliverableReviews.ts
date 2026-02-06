import { supabase } from './supabaseClient';
import type {
  DeliverableReview,
  NewDeliverableReview,
  DeliverableRevision,
  NewDeliverableRevision,
} from '../types/features';
import { AppError, handleDatabaseError } from './errorHandling';
import { logger } from './logger';

/**
 * Submit a review for a deliverable
 */
export async function submitReview(
  review: NewDeliverableReview
): Promise<DeliverableReview> {
  try {
    logger.info('Submitting deliverable review', {
      deliverable_id: review.deliverable_id,
      status: review.status,
    });

    const { data, error } = await supabase
      .from('deliverable_reviews')
      .insert({
        ...review,
        reviewed_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('Failed to create review', 'REVIEW_CREATE_FAILED', 500);
    }

    logger.info('Review submitted successfully', { review_id: data.id });
    return data;
  } catch (error) {
    logger.error('Error submitting review', { error, review });
    throw error;
  }
}

/**
 * Get the latest review status for a deliverable
 */
export async function getReviewStatus(
  deliverableId: string
): Promise<DeliverableReview | null> {
  try {
    const { data, error } = await supabase
      .from('deliverable_reviews')
      .select('*')
      .eq('deliverable_id', deliverableId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw handleDatabaseError(error);
    return data;
  } catch (error) {
    logger.error('Error fetching review status', { error, deliverableId });
    throw error;
  }
}

/**
 * Get all reviews for a deliverable
 */
export async function getAllReviews(
  deliverableId: string
): Promise<DeliverableReview[]> {
  try {
    const { data, error } = await supabase
      .from('deliverable_reviews')
      .select('*')
      .eq('deliverable_id', deliverableId)
      .order('created_at', { ascending: false });

    if (error) throw handleDatabaseError(error);
    return data || [];
  } catch (error) {
    logger.error('Error fetching all reviews', { error, deliverableId });
    throw error;
  }
}

/**
 * Create a new revision for a deliverable
 */
export async function createRevision(
  revision: NewDeliverableRevision
): Promise<DeliverableRevision> {
  try {
    logger.info('Creating deliverable revision', {
      deliverable_id: revision.deliverable_id,
      version_number: revision.version_number,
    });

    const { data, error } = await supabase
      .from('deliverable_revisions')
      .insert(revision)
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('Failed to create revision', 'REVISION_CREATE_FAILED', 500);
    }

    logger.info('Revision created successfully', { revision_id: data.id });
    return data;
  } catch (error) {
    logger.error('Error creating revision', { error, revision });
    throw error;
  }
}

/**
 * Get revision history for a deliverable
 */
export async function getRevisionHistory(
  deliverableId: string
): Promise<DeliverableRevision[]> {
  try {
    const { data, error } = await supabase
      .from('deliverable_revisions')
      .select('*')
      .eq('deliverable_id', deliverableId)
      .order('version_number', { ascending: false });

    if (error) throw handleDatabaseError(error);
    return data || [];
  } catch (error) {
    logger.error('Error fetching revision history', { error, deliverableId });
    throw error;
  }
}

/**
 * Get the next version number for a deliverable
 */
export async function getNextVersionNumber(deliverableId: string): Promise<number> {
  try {
    const { data, error } = await supabase
      .from('deliverable_revisions')
      .select('version_number')
      .eq('deliverable_id', deliverableId)
      .order('version_number', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw handleDatabaseError(error);
    return data ? data.version_number + 1 : 1;
  } catch (error) {
    logger.error('Error getting next version number', { error, deliverableId });
    throw error;
  }
}

/**
 * Update review status
 */
export async function updateReviewStatus(
  reviewId: string,
  status: 'approved' | 'changes_requested',
  feedback?: string
): Promise<DeliverableReview> {
  try {
    const { data, error } = await supabase
      .from('deliverable_reviews')
      .update({
        status,
        feedback,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', reviewId)
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('Review not found', 'REVIEW_NOT_FOUND', 404);
    }

    return data;
  } catch (error) {
    logger.error('Error updating review status', { error, reviewId });
    throw error;
  }
}
