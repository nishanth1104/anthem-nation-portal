import React, { useState } from 'react';
import { Star } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { rateTemplate } from '@/lib/templates';
import { logger } from '@/lib/logger';

interface TemplateRatingProps {
  templateId: string;
  onRatingChange?: () => void;
}

/**
 * Template Rating component
 * Star rating widget for templates
 */
export default function TemplateRating({ templateId, onRatingChange }: TemplateRatingProps) {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [hoveredStar, setHoveredStar] = useState(0);
  const [userRating, setUserRating] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const handleRate = async (rating: number) => {
    if (!profile?.id) {
      toast({
        title: 'Sign In Required',
        description: 'Please sign in to rate templates.',
        variant: 'destructive',
      });
      return;
    }

    setSubmitting(true);
    try {
      await rateTemplate({
        template_id: templateId,
        user_id: profile.id,
        rating,
      });

      setUserRating(rating);
      toast({
        title: 'Rating Submitted',
        description: `You rated this template ${rating} star${rating !== 1 ? 's' : ''}.`,
      });

      if (onRatingChange) {
        onRatingChange();
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: (error as Error).message,
        variant: 'destructive',
      });
      logger.error('Error submitting rating', { error });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const isFilled = star <= (hoveredStar || userRating);

        return (
          <button
            key={star}
            type="button"
            disabled={submitting}
            onMouseEnter={() => setHoveredStar(star)}
            onMouseLeave={() => setHoveredStar(0)}
            onClick={() => handleRate(star)}
            className="transition-transform hover:scale-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Star
              className={`h-4 w-4 ${
                isFilled
                  ? 'fill-yellow-500 text-yellow-500'
                  : 'text-muted-foreground'
              }`}
            />
          </button>
        );
      })}
      {userRating > 0 && (
        <span className="text-xs text-muted-foreground ml-1">Your rating</span>
      )}
    </div>
  );
}
