import React, { useState } from 'react';
import { Image, Loader2, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import EmptyState from '@/components/shared/EmptyState';
import { generateThumbnails, getAIJobStatus } from '@/lib/aiEnhancements';
import { logger } from '@/lib/logger';

interface ThumbnailGeneratorProps {
  deliverableId: string;
}

interface ThumbnailOption {
  url: string;
  score: number;
}

/**
 * Thumbnail Generator component
 * Generates AI-powered thumbnail suggestions with preview
 */
export default function ThumbnailGenerator({ deliverableId }: ThumbnailGeneratorProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [thumbnails, setThumbnails] = useState<ThumbnailOption[]>([]);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const job = await generateThumbnails(deliverableId);

      toast({
        title: 'Thumbnail Generation Started',
        description: 'AI is generating thumbnail options for your video.',
      });

      // Poll for completion
      const pollInterval = setInterval(async () => {
        try {
          const status = await getAIJobStatus(job.id);
          if (status?.status === 'completed') {
            clearInterval(pollInterval);
            setLoading(false);
            if (status.result_data?.thumbnails) {
              setThumbnails(status.result_data.thumbnails as ThumbnailOption[]);
              toast({
                title: 'Thumbnails Generated',
                description: 'Select your preferred thumbnail below.',
              });
            }
          } else if (status?.status === 'failed') {
            clearInterval(pollInterval);
            setLoading(false);
            toast({
              title: 'Generation Failed',
              description: status.error_message || 'An error occurred.',
              variant: 'destructive',
            });
          }
        } catch (error) {
          clearInterval(pollInterval);
          setLoading(false);
          logger.error('Error polling thumbnail job', { error });
        }
      }, 5000);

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
      logger.error('Error generating thumbnails', { error });
    }
  };

  const handleDownload = (url: string) => {
    window.open(url, '_blank');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">AI Thumbnail Generator</h3>
          <p className="text-sm text-muted-foreground">
            Generate eye-catching thumbnail options
          </p>
        </div>
        <Button onClick={handleGenerate} disabled={loading}>
          {loading ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Image className="h-4 w-4 mr-2" />
          )}
          {loading ? 'Generating...' : 'Generate Thumbnails'}
        </Button>
      </div>

      {loading && (
        <Card>
          <CardContent className="py-12">
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">
                Analyzing your video and generating thumbnails...
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {!loading && thumbnails.length === 0 && (
        <EmptyState
          title="No Thumbnails Yet"
          description="Click the button above to generate AI-powered thumbnail options."
          icon={Image}
        />
      )}

      {!loading && thumbnails.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {thumbnails.map((thumbnail, index) => (
            <Card key={index} className="overflow-hidden">
              <img
                src={thumbnail.url}
                alt={`Thumbnail option ${index + 1}`}
                className="w-full aspect-video object-cover"
              />
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Option {index + 1}</p>
                    <p className="text-xs text-muted-foreground">
                      Score: {(thumbnail.score * 100).toFixed(0)}%
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDownload(thumbnail.url)}
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
