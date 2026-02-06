import React, { useState, useEffect } from 'react';
import { Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import PlatformSelector from '@/components/posting/PlatformSelector';
import CaptionEditor from '@/components/posting/CaptionEditor';
import { schedulePost } from '@/lib/socialPosting';
import { supabase } from '@/lib/supabaseClient';
import type { NewScheduledPost, SocialPlatform } from '@/types/features';
import { logger } from '@/lib/logger';

interface SchedulePostModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accountId: string;
  onSchedule: () => void;
}

/**
 * Schedule Post Modal component
 * Dialog to schedule posts across social media platforms
 */
export default function SchedulePostModal({
  open,
  onOpenChange,
  accountId,
  onSchedule,
}: SchedulePostModalProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [deliverables, setDeliverables] = useState<Array<{ id: string; title: string }>>([]);
  const [deliverableId, setDeliverableId] = useState('');
  const [selectedPlatforms, setSelectedPlatforms] = useState<SocialPlatform[]>([]);
  const [scheduledTime, setScheduledTime] = useState('');
  const [caption, setCaption] = useState('');
  const [hashtags, setHashtags] = useState<string[]>([]);

  useEffect(() => {
    if (open && accountId) {
      loadDeliverables();
    }
  }, [open, accountId]);

  const loadDeliverables = async () => {
    try {
      const { data, error } = await supabase
        .from('media_deliverables')
        .select('id, title')
        .eq('account_id', accountId)
        .eq('status', 'completed')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setDeliverables(data || []);
    } catch (error) {
      logger.error('Error loading deliverables', { error });
    }
  };

  const handleSchedule = async () => {
    if (!deliverableId || selectedPlatforms.length === 0 || !scheduledTime) {
      toast({
        title: 'Validation Error',
        description: 'Please fill in all required fields.',
        variant: 'destructive',
      });
      return;
    }

    const scheduledDate = new Date(scheduledTime);
    if (scheduledDate <= new Date()) {
      toast({
        title: 'Invalid Date',
        description: 'Please schedule for a future date and time.',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      // Schedule a post for each selected platform
      await Promise.all(
        selectedPlatforms.map((platform) => {
          const newPost: NewScheduledPost = {
            deliverable_id: deliverableId,
            account_id: accountId,
            platform,
            scheduled_time: scheduledDate.toISOString(),
            post_caption: caption || undefined,
            hashtags,
            max_retries: 3,
          };
          return schedulePost(newPost);
        })
      );

      // Reset form
      setDeliverableId('');
      setSelectedPlatforms([]);
      setScheduledTime('');
      setCaption('');
      setHashtags([]);

      onSchedule();
    } catch (error) {
      toast({
        title: 'Scheduling Error',
        description: (error as Error).message,
        variant: 'destructive',
      });
      logger.error('Error scheduling posts', { error });
    } finally {
      setLoading(false);
    }
  };

  const getMinDateTime = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() + 15); // Minimum 15 minutes in the future
    return now.toISOString().slice(0, 16);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Schedule Post
          </DialogTitle>
          <DialogDescription>
            Schedule a post to be published automatically across selected platforms
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Select Deliverable */}
          <div className="space-y-2">
            <Label htmlFor="deliverable">Select Content</Label>
            <Select value={deliverableId} onValueChange={setDeliverableId}>
              <SelectTrigger id="deliverable">
                <SelectValue placeholder="Choose a deliverable" />
              </SelectTrigger>
              <SelectContent>
                {deliverables.map((deliverable) => (
                  <SelectItem key={deliverable.id} value={deliverable.id}>
                    {deliverable.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Platform Selector */}
          <div className="space-y-2">
            <Label>Target Platforms</Label>
            <PlatformSelector
              selected={selectedPlatforms}
              onChange={setSelectedPlatforms}
            />
          </div>

          {/* Schedule Time */}
          <div className="space-y-2">
            <Label htmlFor="scheduled-time">Scheduled Time</Label>
            <Input
              id="scheduled-time"
              type="datetime-local"
              min={getMinDateTime()}
              value={scheduledTime}
              onChange={(e) => setScheduledTime(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Posts must be scheduled at least 15 minutes in advance
            </p>
          </div>

          {/* Caption Editor */}
          <div className="space-y-2">
            <Label>Caption & Hashtags</Label>
            <CaptionEditor
              platform={selectedPlatforms[0]}
              caption={caption}
              hashtags={hashtags}
              onCaptionChange={setCaption}
              onHashtagsChange={setHashtags}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSchedule} disabled={loading}>
            {loading ? 'Scheduling...' : `Schedule for ${selectedPlatforms.length} Platform${selectedPlatforms.length !== 1 ? 's' : ''}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
