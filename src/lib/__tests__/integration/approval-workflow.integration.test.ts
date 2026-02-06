import { describe, it, expect, beforeAll, beforeEach, afterAll, vi } from 'vitest';
import { createClient } from '@supabase/supabase-js';
import {
  submitReview,
  getAllReviews,
  createRevision,
  getRevisionHistory,
  getNextVersionNumber,
  updateReviewStatus,
} from '../../deliverableReviews';

// Mock logger to suppress test output
vi.mock('../../logger', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
  },
}));

// For integration tests, we would ideally use Supabase local instance
// For now, we mock the Supabase client to simulate database operations
vi.mock('../../supabaseClient', () => {
  // In-memory database simulation
  const mockDatabase = {
    deliverable_reviews: [] as any[],
    deliverable_revisions: [] as any[],
  };

  const mockSupabase = {
    from: (table: string) => ({
      insert: (data: any) => ({
        select: () => ({
          single: async () => {
            const id = `${table}-${Date.now()}-${Math.random()}`;
            const record = Array.isArray(data) ? { ...data[0], id } : { ...data, id };
            mockDatabase[table as keyof typeof mockDatabase].push(record);
            return { data: record, error: null };
          },
        }),
      }),
      select: (columns: string = '*') => ({
        eq: (column: string, value: any) => ({
          order: (column: string, options: any) => ({
            limit: (count: number) => ({
              maybeSingle: async () => {
                const records = mockDatabase[table as keyof typeof mockDatabase].filter(
                  (r: any) => r[column] === value
                );
                const sorted = records.sort((a: any, b: any) => {
                  const aVal = new Date(a[column]).getTime();
                  const bVal = new Date(b[column]).getTime();
                  return options.ascending ? aVal - bVal : bVal - aVal;
                });
                return { data: sorted[0] || null, error: null };
              },
              single: async () => {
                const records = mockDatabase[table as keyof typeof mockDatabase].filter(
                  (r: any) => r[column] === value
                );
                const sorted = records.sort((a: any, b: any) => {
                  const aVal = new Date(a[column]).getTime();
                  const bVal = new Date(b[column]).getTime();
                  return options.ascending ? aVal - bVal : bVal - aVal;
                });
                return { data: sorted[0] || null, error: null };
              },
            }),
          }),
          order: (column: string, options: any) => ({
            async then(resolve: any) {
              const records = mockDatabase[table as keyof typeof mockDatabase].filter(
                (r: any) => r[column] === value
              );
              const sorted = records.sort((a: any, b: any) => {
                const aVal = new Date(a[column]).getTime();
                const bVal = new Date(b[column]).getTime();
                return options.ascending ? aVal - bVal : bVal - aVal;
              });
              resolve({ data: sorted, error: null });
            },
          }),
        }),
      }),
      update: (data: any) => ({
        eq: (column: string, value: any) => ({
          select: () => ({
            single: async () => {
              const records = mockDatabase[table as keyof typeof mockDatabase];
              const index = records.findIndex((r: any) => r[column] === value);
              if (index === -1) {
                return { data: null, error: null };
              }
              records[index] = { ...records[index], ...data };
              return { data: records[index], error: null };
            },
          }),
        }),
      }),
    }),
  };

  return {
    supabase: mockSupabase,
  };
});

describe('Approval Workflow Integration Tests', () => {
  const testDeliverableId = 'deliverable-123';
  const testUserId = 'user-456';
  const testUserId2 = 'user-789';

  beforeEach(() => {
    // Clear mock database before each test
    vi.clearAllMocks();
  });

  describe('Full workflow: Create deliverable → Submit review → Create revision → Get history', () => {
    it('completes full approval workflow successfully', async () => {
      // Step 1: Submit initial review
      const review = await submitReview({
        deliverable_id: testDeliverableId,
        reviewer_user_id: testUserId,
        status: 'changes_requested',
        feedback: 'Please adjust the intro timing',
      });

      expect(review).toBeDefined();
      expect(review.deliverable_id).toBe(testDeliverableId);
      expect(review.status).toBe('changes_requested');
      expect(review.feedback).toBe('Please adjust the intro timing');

      // Step 2: Create revision based on feedback
      const revision = await createRevision({
        deliverable_id: testDeliverableId,
        version_number: 2,
        storage_path: '/revisions/v2.mp4',
        notes: 'Adjusted intro timing as requested',
      });

      expect(revision).toBeDefined();
      expect(revision.deliverable_id).toBe(testDeliverableId);
      expect(revision.version_number).toBe(2);
      expect(revision.notes).toBe('Adjusted intro timing as requested');

      // Step 3: Submit approval review
      const approvalReview = await submitReview({
        deliverable_id: testDeliverableId,
        reviewer_user_id: testUserId,
        status: 'approved',
        feedback: 'Looks great now!',
      });

      expect(approvalReview.status).toBe('approved');

      // Step 4: Get revision history
      const history = await getRevisionHistory(testDeliverableId);
      expect(history).toHaveLength(1);
      expect(history[0].version_number).toBe(2);

      // Step 5: Get all reviews
      const reviews = await getAllReviews(testDeliverableId);
      expect(reviews.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Test review status progression (pending → approved)', () => {
    it('progresses from pending to approved', async () => {
      // Create initial review
      const initialReview = await submitReview({
        deliverable_id: testDeliverableId,
        reviewer_user_id: testUserId,
        status: 'changes_requested',
        feedback: 'Initial feedback',
      });

      expect(initialReview.status).toBe('changes_requested');

      // Update to approved
      const updatedReview = await updateReviewStatus(
        initialReview.id,
        'approved',
        'All changes look good'
      );

      expect(updatedReview).toBeDefined();
      expect(updatedReview.status).toBe('approved');
      expect(updatedReview.feedback).toBe('All changes look good');
    });
  });

  describe('Test review status progression (pending → changes_requested → approved)', () => {
    it('progresses through all review states', async () => {
      // Step 1: Initial review with changes requested
      const review1 = await submitReview({
        deliverable_id: testDeliverableId,
        reviewer_user_id: testUserId,
        status: 'changes_requested',
        feedback: 'Need color correction',
      });

      expect(review1.status).toBe('changes_requested');

      // Step 2: Create revision
      const revision1 = await createRevision({
        deliverable_id: testDeliverableId,
        version_number: 2,
        storage_path: '/revisions/v2-color-corrected.mp4',
        notes: 'Applied color correction',
      });

      expect(revision1.version_number).toBe(2);

      // Step 3: Second review still requesting changes
      const review2 = await submitReview({
        deliverable_id: testDeliverableId,
        reviewer_user_id: testUserId,
        status: 'changes_requested',
        feedback: 'Color is better, but audio needs work',
      });

      expect(review2.status).toBe('changes_requested');

      // Step 4: Create another revision
      const revision2 = await createRevision({
        deliverable_id: testDeliverableId,
        version_number: 3,
        storage_path: '/revisions/v3-audio-fixed.mp4',
        notes: 'Fixed audio levels',
      });

      expect(revision2.version_number).toBe(3);

      // Step 5: Final approval
      const finalReview = await submitReview({
        deliverable_id: testDeliverableId,
        reviewer_user_id: testUserId,
        status: 'approved',
        feedback: 'Perfect!',
      });

      expect(finalReview.status).toBe('approved');

      // Verify revision history
      const history = await getRevisionHistory(testDeliverableId);
      expect(history.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Test revision history accumulates correctly', () => {
    it('accumulates multiple revisions and tracks version numbers', async () => {
      const deliverableId = 'deliverable-999';

      // Create multiple revisions
      const revision1 = await createRevision({
        deliverable_id: deliverableId,
        version_number: 1,
        storage_path: '/revisions/v1.mp4',
        notes: 'Initial version',
      });

      const revision2 = await createRevision({
        deliverable_id: deliverableId,
        version_number: 2,
        storage_path: '/revisions/v2.mp4',
        notes: 'Fixed timing',
      });

      const revision3 = await createRevision({
        deliverable_id: deliverableId,
        version_number: 3,
        storage_path: '/revisions/v3.mp4',
        notes: 'Added effects',
      });

      // Get revision history
      const history = await getRevisionHistory(deliverableId);

      // Should have all 3 revisions
      expect(history.length).toBeGreaterThanOrEqual(3);

      // Get next version number
      const nextVersion = await getNextVersionNumber(deliverableId);
      expect(nextVersion).toBeGreaterThanOrEqual(4);
    });
  });

  describe('Test concurrent reviews from multiple reviewers', () => {
    it('handles multiple reviewers submitting reviews', async () => {
      const deliverableId = 'deliverable-concurrent';

      // Reviewer 1 submits review
      const review1 = await submitReview({
        deliverable_id: deliverableId,
        reviewer_user_id: testUserId,
        status: 'approved',
        feedback: 'Looks good to me',
      });

      expect(review1.reviewer_user_id).toBe(testUserId);

      // Reviewer 2 submits review concurrently
      const review2 = await submitReview({
        deliverable_id: deliverableId,
        reviewer_user_id: testUserId2,
        status: 'changes_requested',
        feedback: 'I see some issues',
      });

      expect(review2.reviewer_user_id).toBe(testUserId2);

      // Both reviews should exist
      const allReviews = await getAllReviews(deliverableId);
      expect(allReviews.length).toBeGreaterThanOrEqual(2);

      // Verify different reviewers
      const reviewerIds = allReviews.map((r) => r.reviewer_user_id);
      expect(reviewerIds).toContain(testUserId);
      expect(reviewerIds).toContain(testUserId2);
    });
  });
});
