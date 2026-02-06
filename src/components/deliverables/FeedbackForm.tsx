import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Send } from 'lucide-react';

interface FeedbackFormProps {
  deliverableId: string;
  onSubmit: (feedback: string) => Promise<void>;
  placeholder?: string;
  maxLength?: number;
}

/**
 * Standalone feedback form component
 * Used for collecting detailed feedback with character limit
 */
export default function FeedbackForm({
  deliverableId,
  onSubmit,
  placeholder = 'Enter your feedback...',
  maxLength = 1000
}: FeedbackFormProps) {
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!feedback.trim()) {
      setError('Feedback cannot be empty');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      await onSubmit(feedback.trim());
      setFeedback(''); // Clear form on success
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const remainingChars = maxLength - feedback.length;
  const isOverLimit = remainingChars < 0;

  return (
    <Card>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor={`feedback-${deliverableId}`}>Your Feedback</Label>
            <Textarea
              id={`feedback-${deliverableId}`}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder={placeholder}
              rows={6}
              className={isOverLimit ? 'border-destructive' : ''}
            />
            <div className="flex justify-between items-center">
              <p
                className={`text-xs ${
                  isOverLimit
                    ? 'text-destructive'
                    : remainingChars < 100
                    ? 'text-amber-500'
                    : 'text-muted-foreground'
                }`}
              >
                {remainingChars} characters remaining
              </p>
            </div>
          </div>

          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}

          <Button
            type="submit"
            disabled={submitting || isOverLimit || !feedback.trim()}
            className="w-full"
          >
            <Send className="h-4 w-4 mr-2" />
            {submitting ? 'Submitting...' : 'Submit Feedback'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
