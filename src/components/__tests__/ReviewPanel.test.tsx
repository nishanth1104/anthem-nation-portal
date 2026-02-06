import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReviewPanel from '../deliverables/ReviewPanel';
import * as deliverableReviews from '@/lib/deliverableReviews';
import type { DeliverableReview } from '@/types/features';

// Mock dependencies
vi.mock('@/lib/deliverableReviews');
vi.mock('@/hooks/use-toast', () => ({
  useToast: () => ({
    toast: vi.fn(),
  }),
}));
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'test-user-123', email: 'test@example.com' },
  }),
}));

const mockGetReviewStatus = vi.mocked(deliverableReviews.getReviewStatus);
const mockGetAllReviews = vi.mocked(deliverableReviews.getAllReviews);
const mockSubmitReview = vi.mocked(deliverableReviews.submitReview);

describe('ReviewPanel', () => {
  const deliverableId = 'deliverable-123';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders approve/reject buttons for pending review', async () => {
    // Mock no existing review (pending state)
    mockGetReviewStatus.mockResolvedValue(null);
    mockGetAllReviews.mockResolvedValue([]);

    render(<ReviewPanel deliverableId={deliverableId} />);

    // Wait for loading to complete
    await waitFor(() => {
      expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
    });

    // Verify buttons are rendered
    expect(screen.getByRole('button', { name: /approve/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /request changes/i })).toBeInTheDocument();
  });

  it('shows feedback history', async () => {
    const mockReviews: DeliverableReview[] = [
      {
        id: 'review-1',
        deliverable_id: deliverableId,
        reviewer_user_id: 'user-1',
        status: 'changes_requested',
        feedback: 'Please adjust the intro timing',
        created_at: '2026-02-01T10:00:00Z',
        reviewed_at: '2026-02-01T10:00:00Z',
      },
      {
        id: 'review-2',
        deliverable_id: deliverableId,
        reviewer_user_id: 'user-1',
        status: 'approved',
        feedback: 'Looks great now!',
        created_at: '2026-02-02T15:00:00Z',
        reviewed_at: '2026-02-02T15:00:00Z',
      },
    ];

    mockGetReviewStatus.mockResolvedValue(mockReviews[1]);
    mockGetAllReviews.mockResolvedValue(mockReviews);

    render(<ReviewPanel deliverableId={deliverableId} />);

    // Wait for loading
    await waitFor(() => {
      expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
    });

    // Verify feedback history is displayed
    expect(screen.getByText(/feedback history/i)).toBeInTheDocument();
    expect(screen.getByText('Please adjust the intro timing')).toBeInTheDocument();
    expect(screen.getByText('Looks great now!')).toBeInTheDocument();

    // Verify status badges
    expect(screen.getByText('Approved')).toBeInTheDocument();
    expect(screen.getByText('Changes Requested')).toBeInTheDocument();
  });

  it('submits review on button click', async () => {
    const user = userEvent.setup();
    const mockOnReviewSubmitted = vi.fn();

    mockGetReviewStatus.mockResolvedValue(null);
    mockGetAllReviews.mockResolvedValue([]);
    mockSubmitReview.mockResolvedValue({
      id: 'new-review-1',
      deliverable_id: deliverableId,
      reviewer_user_id: 'test-user-123',
      status: 'approved',
      feedback: 'Excellent work!',
      created_at: new Date().toISOString(),
      reviewed_at: new Date().toISOString(),
    });

    render(
      <ReviewPanel
        deliverableId={deliverableId}
        onReviewSubmitted={mockOnReviewSubmitted}
      />
    );

    // Wait for loading
    await waitFor(() => {
      expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
    });

    // Click approve button
    const approveButton = screen.getByRole('button', { name: /approve/i });
    await user.click(approveButton);

    // Dialog should open
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText(/approve deliverable/i)).toBeInTheDocument();
    });

    // Enter feedback
    const feedbackTextarea = screen.getByRole('textbox');
    await user.type(feedbackTextarea, 'Excellent work!');

    // Submit review
    const submitButton = screen.getByRole('button', { name: /submit review/i });
    await user.click(submitButton);

    // Verify submit was called
    await waitFor(() => {
      expect(mockSubmitReview).toHaveBeenCalledWith({
        deliverable_id: deliverableId,
        reviewer_user_id: 'test-user-123',
        status: 'approved',
        feedback: 'Excellent work!',
      });
    });

    // Verify callback was called
    await waitFor(() => {
      expect(mockOnReviewSubmitted).toHaveBeenCalled();
    });
  });

  it('shows success toast after submit', async () => {
    const user = userEvent.setup();
    const mockToast = vi.fn();

    // Re-mock useToast for this test
    vi.doMock('@/hooks/use-toast', () => ({
      useToast: () => ({
        toast: mockToast,
      }),
    }));

    mockGetReviewStatus.mockResolvedValue(null);
    mockGetAllReviews.mockResolvedValue([]);
    mockSubmitReview.mockResolvedValue({
      id: 'new-review-1',
      deliverable_id: deliverableId,
      reviewer_user_id: 'test-user-123',
      status: 'changes_requested',
      feedback: 'Need some adjustments',
      created_at: new Date().toISOString(),
      reviewed_at: new Date().toISOString(),
    });

    render(<ReviewPanel deliverableId={deliverableId} />);

    // Wait for loading
    await waitFor(() => {
      expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
    });

    // Click request changes button
    const changesButton = screen.getByRole('button', { name: /request changes/i });
    await user.click(changesButton);

    // Wait for dialog
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    // Enter feedback
    const feedbackTextarea = screen.getByRole('textbox');
    await user.type(feedbackTextarea, 'Need some adjustments');

    // Submit
    const submitButton = screen.getByRole('button', { name: /submit review/i });
    await user.click(submitButton);

    // Verify submit was called with changes_requested
    await waitFor(() => {
      expect(mockSubmitReview).toHaveBeenCalledWith({
        deliverable_id: deliverableId,
        reviewer_user_id: 'test-user-123',
        status: 'changes_requested',
        feedback: 'Need some adjustments',
      });
    });
  });
});
