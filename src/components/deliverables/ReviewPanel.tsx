import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { CheckCircle2, XCircle, Clock, MessageSquare } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { submitReview, getReviewStatus, getAllReviews } from '@/lib/deliverableReviews';
import { useAuth } from '@/contexts/AuthContext';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorDisplay from '@/components/shared/ErrorDisplay';
import EmptyState from '@/components/shared/EmptyState';
import type { DeliverableReview } from '@/types/features';

interface ReviewPanelProps {
  deliverableId: string;
  onReviewSubmitted?: () => void;
}

/**
 * ReviewPanel component for approving/rejecting deliverables
 * Displays current review status and feedback history
 */
export default function ReviewPanel({ deliverableId, onReviewSubmitted }: ReviewPanelProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [currentReview, setCurrentReview] = useState<DeliverableReview | null>(null);
  const [allReviews, setAllReviews] = useState<DeliverableReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [showFeedbackDialog, setShowFeedbackDialog] = useState(false);
  const [feedbackType, setFeedbackType] = useState<'approved' | 'changes_requested'>('approved');
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Fetch review data
  useEffect(() => {
    fetchReviews();
  }, [deliverableId]);

  const fetchReviews = async () => {
    try {
      setLoading(true);
      setError(null);
      const [current, all] = await Promise.all([
        getReviewStatus(deliverableId),
        getAllReviews(deliverableId)
      ]);
      setCurrentReview(current);
      setAllReviews(all);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenFeedbackDialog = (type: 'approved' | 'changes_requested') => {
    setFeedbackType(type);
    setFeedback('');
    setShowFeedbackDialog(true);
  };

  const handleSubmitReview = async () => {
    if (!user) return;

    try {
      setSubmitting(true);
      await submitReview({
        deliverable_id: deliverableId,
        reviewer_user_id: user.id,
        status: feedbackType,
        feedback: feedback.trim() || undefined
      });

      toast({
        title: feedbackType === 'approved' ? 'Deliverable Approved' : 'Changes Requested',
        description: 'The editor has been notified of your review.',
      });

      setShowFeedbackDialog(false);
      await fetchReviews();
      onReviewSubmitted?.();
    } catch (err) {
      toast({
        title: 'Error Submitting Review',
        description: (err as Error).message,
        variant: 'destructive'
      });
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-green-500"><CheckCircle2 className="h-3 w-3 mr-1" />Approved</Badge>;
      case 'changes_requested':
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" />Changes Requested</Badge>;
      case 'pending':
      default:
        return <Badge variant="secondary"><Clock className="h-3 w-3 mr-1" />Pending Review</Badge>;
    }
  };

  if (loading) {
    return <LoadingSpinner text="Loading review status..." />;
  }

  if (error) {
    return <ErrorDisplay error={error} onRetry={fetchReviews} />;
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Review Status</CardTitle>
              <CardDescription>Approve or request changes to this deliverable</CardDescription>
            </div>
            {currentReview && getStatusBadge(currentReview.status)}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Action Buttons */}
          {(!currentReview || currentReview.status === 'pending') && (
            <div className="flex gap-2">
              <Button
                onClick={() => handleOpenFeedbackDialog('approved')}
                className="flex-1"
                variant="default"
              >
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Approve
              </Button>
              <Button
                onClick={() => handleOpenFeedbackDialog('changes_requested')}
                className="flex-1"
                variant="destructive"
              >
                <XCircle className="h-4 w-4 mr-2" />
                Request Changes
              </Button>
            </div>
          )}

          {/* Feedback History */}
          {allReviews.length > 0 ? (
            <div className="space-y-3">
              <h4 className="text-sm font-medium flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                Feedback History
              </h4>
              <div className="space-y-2">
                {allReviews.map((review) => (
                  <div key={review.id} className="border rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      {getStatusBadge(review.status)}
                      <span className="text-xs text-muted-foreground">
                        {new Date(review.reviewed_at || review.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    {review.feedback && (
                      <p className="text-sm text-muted-foreground">{review.feedback}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <EmptyState
              title="No Reviews Yet"
              description="This deliverable hasn't been reviewed yet."
              icon={MessageSquare}
            />
          )}
        </CardContent>
      </Card>

      {/* Feedback Dialog */}
      <Dialog open={showFeedbackDialog} onOpenChange={setShowFeedbackDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {feedbackType === 'approved' ? 'Approve Deliverable' : 'Request Changes'}
            </DialogTitle>
            <DialogDescription>
              {feedbackType === 'approved'
                ? 'Add any additional comments (optional)'
                : 'Please describe what changes are needed'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="feedback">Feedback</Label>
              <Textarea
                id="feedback"
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder={
                  feedbackType === 'approved'
                    ? 'Great work! (optional)'
                    : 'Please adjust the intro section...'
                }
                rows={5}
                maxLength={1000}
              />
              <p className="text-xs text-muted-foreground mt-1">
                {feedback.length}/1000 characters
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowFeedbackDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmitReview} disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Review'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
