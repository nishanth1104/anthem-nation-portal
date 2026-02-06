import React, { useState, useEffect } from 'react';
import { Calendar, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import SchedulePostModal from '@/components/posting/SchedulePostModal';
import PostQueue from '@/components/posting/PostQueue';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorDisplay from '@/components/shared/ErrorDisplay';
import EmptyState from '@/components/shared/EmptyState';
import { getScheduledPosts } from '@/lib/socialPosting';
import type { ScheduledPost } from '@/types/features';
import { logger } from '@/lib/logger';

/**
 * Social Posts page
 * Manages scheduled, published, and failed social media posts
 */
export default function SocialPostsPage() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPost[]>([]);
  const [publishedPosts, setPublishedPosts] = useState<ScheduledPost[]>([]);
  const [failedPosts, setFailedPosts] = useState<ScheduledPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [showScheduleModal, setShowScheduleModal] = useState(false);

  useEffect(() => {
    if (profile?.account_id) {
      loadPosts();
    }
  }, [profile]);

  const loadPosts = async () => {
    if (!profile?.account_id) return;

    try {
      setLoading(true);
      setError(null);
      const [scheduled, published, failed] = await Promise.all([
        getScheduledPosts({ accountId: profile.account_id, status: 'scheduled' }),
        getScheduledPosts({ accountId: profile.account_id, status: 'published' }),
        getScheduledPosts({ accountId: profile.account_id, status: 'failed' }),
      ]);
      setScheduledPosts(scheduled);
      setPublishedPosts(published);
      setFailedPosts(failed);
    } catch (err) {
      setError(err as Error);
      logger.error('Error loading social posts', { error: err });
    } finally {
      setLoading(false);
    }
  };

  const handleSchedulePost = async () => {
    setShowScheduleModal(false);
    await loadPosts();
    toast({
      title: 'Post Scheduled',
      description: 'Your post has been scheduled successfully.',
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Send className="h-8 w-8" />
              Social Media Posts
            </h1>
            <p className="text-muted-foreground mt-1">
              Schedule and manage posts across all platforms
            </p>
          </div>
          <Button onClick={() => setShowScheduleModal(true)}>
            <Calendar className="h-4 w-4 mr-2" />
            Schedule Post
          </Button>
        </div>

        {loading ? (
          <LoadingSpinner text="Loading posts..." />
        ) : error ? (
          <ErrorDisplay error={error} onRetry={loadPosts} />
        ) : (
          <Tabs defaultValue="scheduled" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="scheduled" className="flex items-center gap-2">
                Scheduled
                {scheduledPosts.length > 0 && (
                  <Badge variant="secondary">{scheduledPosts.length}</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="published" className="flex items-center gap-2">
                Published
                {publishedPosts.length > 0 && (
                  <Badge variant="secondary">{publishedPosts.length}</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="failed" className="flex items-center gap-2">
                Failed
                {failedPosts.length > 0 && (
                  <Badge variant="destructive">{failedPosts.length}</Badge>
                )}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="scheduled" className="space-y-4">
              {scheduledPosts.length === 0 ? (
                <EmptyState
                  title="No Scheduled Posts"
                  description="Schedule your first post to get started with automated social media publishing."
                  icon={Calendar}
                  action={{
                    label: 'Schedule Post',
                    onClick: () => setShowScheduleModal(true),
                  }}
                />
              ) : (
                <PostQueue posts={scheduledPosts} onRefresh={loadPosts} />
              )}
            </TabsContent>

            <TabsContent value="published" className="space-y-4">
              {publishedPosts.length === 0 ? (
                <EmptyState
                  title="No Published Posts"
                  description="Posts that have been successfully published will appear here."
                  icon={Send}
                />
              ) : (
                <PostQueue posts={publishedPosts} onRefresh={loadPosts} />
              )}
            </TabsContent>

            <TabsContent value="failed" className="space-y-4">
              {failedPosts.length === 0 ? (
                <EmptyState
                  title="No Failed Posts"
                  description="Posts that failed to publish will appear here."
                  icon={Send}
                />
              ) : (
                <PostQueue posts={failedPosts} onRefresh={loadPosts} />
              )}
            </TabsContent>
          </Tabs>
        )}

        <SchedulePostModal
          open={showScheduleModal}
          onOpenChange={setShowScheduleModal}
          accountId={profile?.account_id || ''}
          onSchedule={handleSchedulePost}
        />
      </div>
    </DashboardLayout>
  );
}
