import React, { useState } from 'react';
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { addComment, replyToComment } from '@/lib/videoComments';
import { logger } from '@/lib/logger';

interface AddCommentFormProps {
  deliverableId: string;
  timestamp: number;
  parentCommentId?: string;
  onCommentAdded: () => void;
  onCancel?: () => void;
}

/**
 * Add Comment Form component
 * Form to add or reply to video comments
 */
export default function AddCommentForm({
  deliverableId,
  timestamp,
  parentCommentId,
  onCommentAdded,
  onCancel,
}: AddCommentFormProps) {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!profile?.id) {
      toast({
        title: 'Authentication Required',
        description: 'Please sign in to add comments.',
        variant: 'destructive',
      });
      return;
    }

    if (!commentText.trim()) {
      toast({
        title: 'Empty Comment',
        description: 'Please enter a comment.',
        variant: 'destructive',
      });
      return;
    }

    setSubmitting(true);
    try {
      if (parentCommentId) {
        await replyToComment(parentCommentId, profile.id, commentText.trim());
      } else {
        await addComment({
          deliverable_id: deliverableId,
          user_id: profile.id,
          timestamp_seconds: timestamp,
          comment_text: commentText.trim(),
        });
      }

      setCommentText('');
      onCommentAdded();

      toast({
        title: parentCommentId ? 'Reply Added' : 'Comment Added',
        description: 'Your comment has been posted.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: (error as Error).message,
        variant: 'destructive',
      });
      logger.error('Error adding comment', { error });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {parentCommentId ? 'Add Reply' : `Add Comment at ${formatTime(timestamp)}`}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Textarea
            placeholder="Enter your comment..."
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            className="min-h-[100px] resize-none"
            disabled={submitting}
          />

          <div className="flex justify-end gap-2">
            {onCancel && (
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                disabled={submitting}
              >
                Cancel
              </Button>
            )}
            <Button type="submit" disabled={submitting}>
              <Send className="h-4 w-4 mr-2" />
              {submitting ? 'Posting...' : parentCommentId ? 'Post Reply' : 'Post Comment'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
