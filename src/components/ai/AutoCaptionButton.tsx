import React, { useState } from 'react';
import { Subtitles, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { generateCaptions, getAIJobStatus } from '@/lib/aiEnhancements';
import { logger } from '@/lib/logger';

interface AutoCaptionButtonProps {
  deliverableId: string;
  onComplete?: (captionsData: any) => void;
}

/**
 * Auto Caption Button component
 * Triggers AI-powered caption generation for videos
 */
export default function AutoCaptionButton({
  deliverableId,
  onComplete,
}: AutoCaptionButtonProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const handleGenerateCaptions = async () => {
    setLoading(true);
    try {
      const job = await generateCaptions(deliverableId);

      toast({
        title: 'Caption Generation Started',
        description: 'AI is generating captions for your video. This may take a few minutes.',
      });

      // Poll for completion
      const pollInterval = setInterval(async () => {
        try {
          const status = await getAIJobStatus(job.id);
          if (status?.status === 'completed') {
            clearInterval(pollInterval);
            setLoading(false);
            toast({
              title: 'Captions Generated',
              description: 'Your video captions are ready!',
            });
            if (onComplete && status.result_data) {
              onComplete(status.result_data);
            }
          } else if (status?.status === 'failed') {
            clearInterval(pollInterval);
            setLoading(false);
            toast({
              title: 'Caption Generation Failed',
              description: status.error_message || 'An error occurred.',
              variant: 'destructive',
            });
          }
        } catch (error) {
          clearInterval(pollInterval);
          setLoading(false);
          logger.error('Error polling caption job', { error });
        }
      }, 5000); // Poll every 5 seconds

      // Stop polling after 5 minutes
      setTimeout(() => {
        clearInterval(pollInterval);
        setLoading(false);
      }, 300000);
    } catch (error) {
      setLoading(false);
      toast({
        title: 'Error',
        description: (error as Error).message,
        variant: 'destructive',
      });
      logger.error('Error generating captions', { error });
    }
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            onClick={handleGenerateCaptions}
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Subtitles className="h-4 w-4 mr-2" />
            )}
            {loading ? 'Generating...' : 'Auto Captions'}
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>Generate AI-powered captions for your video</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
