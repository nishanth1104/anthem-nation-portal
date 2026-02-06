import React, { useState, useEffect } from 'react';
import { Scissors, Play, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import EmptyState from '@/components/shared/EmptyState';
import { suggestClips, getAIJobs } from '@/lib/aiEnhancements';
import type { AIProcessingJob } from '@/types/features';
import { logger } from '@/lib/logger';

interface ClipSuggestionsProps {
  deliverableId: string;
}

interface ClipSuggestion {
  start_time: number;
  end_time: number;
  score: number;
  reason: string;
  transcript?: string;
}

/**
 * Clip Suggestions component
 * Displays AI-suggested video clips with timestamps and scores
 */
export default function ClipSuggestions({ deliverableId }: ClipSuggestionsProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<ClipSuggestion[]>([]);

  useEffect(() => {
    loadExistingSuggestions();
  }, [deliverableId]);

  const loadExistingSuggestions = async () => {
    try {
      const jobs = await getAIJobs(deliverableId, 'clip_suggestions');
      const completedJob = jobs.find((j) => j.status === 'completed');
      if (completedJob?.result_data?.suggestions) {
        setSuggestions(completedJob.result_data.suggestions as ClipSuggestion[]);
      }
    } catch (error) {
      logger.error('Error loading existing suggestions', { error });
    }
  };

  const handleGenerateSuggestions = async () => {
    setLoading(true);
    setSuggestions([]);

    try {
      const job = await suggestClips(deliverableId);

      toast({
        title: 'Analyzing Video',
        description: 'AI is analyzing your video to find the best clips.',
      });

      // Poll for completion
      const pollInterval = setInterval(async () => {
        try {
          const jobs = await getAIJobs(deliverableId, 'clip_suggestions');
          const currentJob = jobs.find((j) => j.id === job.id);

          if (currentJob?.status === 'completed') {
            clearInterval(pollInterval);
            setLoading(false);
            if (currentJob.result_data?.suggestions) {
              setSuggestions(currentJob.result_data.suggestions as ClipSuggestion[]);
              toast({
                title: 'Suggestions Ready',
                description: `Found ${currentJob.result_data.suggestions.length} potential clips.`,
              });
            }
          } else if (currentJob?.status === 'failed') {
            clearInterval(pollInterval);
            setLoading(false);
            toast({
              title: 'Analysis Failed',
              description: currentJob.error_message || 'An error occurred.',
              variant: 'destructive',
            });
          }
        } catch (error) {
          clearInterval(pollInterval);
          setLoading(false);
          logger.error('Error polling clip suggestions', { error });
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
      logger.error('Error generating clip suggestions', { error });
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getDuration = (start: number, end: number) => {
    return Math.round(end - start);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Scissors className="h-5 w-5" />
                AI Clip Suggestions
              </CardTitle>
              <CardDescription>
                Let AI find the most engaging moments in your video
              </CardDescription>
            </div>
            <Button onClick={handleGenerateSuggestions} disabled={loading}>
              {loading ? 'Analyzing...' : 'Analyze Video'}
            </Button>
          </div>
        </CardHeader>
      </Card>

      {loading && <LoadingSpinner text="Analyzing video content..." />}

      {!loading && suggestions.length === 0 && (
        <EmptyState
          title="No Suggestions Yet"
          description="Click the button above to analyze your video and get AI-powered clip suggestions."
          icon={Scissors}
        />
      )}

      {!loading && suggestions.length > 0 && (
        <div className="space-y-3">
          {suggestions.map((suggestion, index) => (
            <Card key={index}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">Clip {index + 1}</Badge>
                      <Badge variant="outline" className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {getDuration(suggestion.start_time, suggestion.end_time)}s
                      </Badge>
                      <Badge
                        variant={
                          suggestion.score >= 0.8
                            ? 'default'
                            : suggestion.score >= 0.6
                            ? 'secondary'
                            : 'outline'
                        }
                      >
                        {(suggestion.score * 100).toFixed(0)}% Match
                      </Badge>
                    </div>
                    <p className="text-sm font-medium">{suggestion.reason}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatTime(suggestion.start_time)} → {formatTime(suggestion.end_time)}
                    </p>
                    {suggestion.transcript && (
                      <p className="text-sm text-muted-foreground italic">
                        &quot;{suggestion.transcript}&quot;
                      </p>
                    )}
                  </div>
                  <Button size="sm" variant="outline">
                    <Play className="h-4 w-4 mr-2" />
                    Preview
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
