import React from 'react';
import { ExternalLink, Trash2, RotateCcw, Clock, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { cancelScheduledPost, deleteScheduledPost } from '@/lib/socialPosting';
import type { ScheduledPost } from '@/types/features';
import { logger } from '@/lib/logger';

interface PostQueueProps {
  posts: ScheduledPost[];
  onRefresh: () => void;
}

const PLATFORM_LABELS: Record<string, string> = {
  tiktok: 'TikTok',
  instagram: 'Instagram',
  youtube: 'YouTube',
  x: 'X (Twitter)',
  facebook: 'Facebook',
  linkedin: 'LinkedIn',
};

/**
 * Post Queue component
 * Table display of scheduled posts with status and actions
 */
export default function PostQueue({ posts, onRefresh }: PostQueueProps) {
  const { toast } = useToast();

  const handleCancel = async (postId: string) => {
    try {
      await cancelScheduledPost(postId);
      onRefresh();
      toast({
        title: 'Post Cancelled',
        description: 'The scheduled post has been cancelled.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: (error as Error).message,
        variant: 'destructive',
      });
      logger.error('Error cancelling post', { error });
    }
  };

  const handleDelete = async (postId: string) => {
    try {
      await deleteScheduledPost(postId);
      onRefresh();
      toast({
        title: 'Post Deleted',
        description: 'The post has been removed.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: (error as Error).message,
        variant: 'destructive',
      });
      logger.error('Error deleting post', { error });
    }
  };

  const getStatusIcon = (status: ScheduledPost['status']) => {
    switch (status) {
      case 'scheduled':
        return <Clock className="h-4 w-4 text-blue-500" />;
      case 'publishing':
        return <RotateCcw className="h-4 w-4 text-yellow-500 animate-spin" />;
      case 'published':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'cancelled':
        return <XCircle className="h-4 w-4 text-gray-500" />;
      default:
        return null;
    }
  };

  const getStatusBadge = (status: ScheduledPost['status']) => {
    const variants: Record<ScheduledPost['status'], 'default' | 'secondary' | 'destructive'> = {
      scheduled: 'default',
      publishing: 'secondary',
      published: 'default',
      failed: 'destructive',
      cancelled: 'secondary',
    };

    return (
      <Badge variant={variants[status]} className="flex items-center gap-1">
        {getStatusIcon(status)}
        <span className="capitalize">{status}</span>
      </Badge>
    );
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  return (
    <Card>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Platform</TableHead>
              <TableHead>Scheduled Time</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Caption Preview</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {posts.map((post) => (
              <TableRow key={post.id}>
                <TableCell className="font-medium">
                  {PLATFORM_LABELS[post.platform] || post.platform}
                </TableCell>
                <TableCell>{formatDateTime(post.scheduled_time)}</TableCell>
                <TableCell>{getStatusBadge(post.status)}</TableCell>
                <TableCell className="max-w-md">
                  <p className="truncate text-sm text-muted-foreground">
                    {post.post_caption || 'No caption'}
                  </p>
                  {post.hashtags.length > 0 && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {post.hashtags.slice(0, 3).map((tag) => `#${tag}`).join(' ')}
                      {post.hashtags.length > 3 && ` +${post.hashtags.length - 3} more`}
                    </p>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    {post.status === 'published' && post.published_url && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => window.open(post.published_url, '_blank')}
                      >
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                    )}
                    {post.status === 'scheduled' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCancel(post.id)}
                      >
                        <XCircle className="h-4 w-4" />
                      </Button>
                    )}
                    {(post.status === 'failed' || post.status === 'cancelled') && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(post.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
