import React from 'react';
import { MessageSquare, CheckCircle, MoreVertical } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { resolveComment, unresolveComment, deleteComment } from '@/lib/videoComments';
import type { VideoComment } from '@/types/features';
import { logger } from '@/lib/logger';

interface CommentThreadProps {
  comment: VideoComment;
  onReply: (commentId: string) => void;
  onRefresh: () => void;
}

/**
 * Comment Thread component
 * Displays nested comment with replies and actions
 */
export default function CommentThread({ comment, onReply, onRefresh }: CommentThreadProps) {
  const { profile } = useAuth();
  const { toast } = useToast();

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleResolve = async () => {
    if (!profile?.id) return;

    try {
      if (comment.is_resolved) {
        await unresolveComment(comment.id);
        toast({
          title: 'Comment Reopened',
          description: 'This comment has been marked as unresolved.',
        });
      } else {
        await resolveComment(comment.id, profile.id);
        toast({
          title: 'Comment Resolved',
          description: 'This comment has been marked as resolved.',
        });
      }
      onRefresh();
    } catch (error) {
      toast({
        title: 'Error',
        description: (error as Error).message,
        variant: 'destructive',
      });
      logger.error('Error toggling comment resolution', { error });
    }
  };

  const handleDelete = async () => {
    try {
      await deleteComment(comment.id);
      toast({
        title: 'Comment Deleted',
        description: 'The comment has been removed.',
      });
      onRefresh();
    } catch (error) {
      toast({
        title: 'Error',
        description: (error as Error).message,
        variant: 'destructive',
      });
      logger.error('Error deleting comment', { error });
    }
  };

  const isOwner = profile?.id === comment.user_id;

  return (
    <Card className={comment.is_resolved ? 'opacity-60' : ''}>
      <CardContent className="p-4">
        <div className="space-y-3">
          {/* Comment Header */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-3 flex-1">
              <Avatar className="h-8 w-8">
                <AvatarImage src={comment.user_avatar} alt={comment.user_name} />
                <AvatarFallback>
                  {comment.user_name?.charAt(0).toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{comment.user_name}</span>
                  <Badge variant="outline" className="text-xs">
                    {formatTime(comment.timestamp_seconds)}
                  </Badge>
                  {comment.is_resolved && (
                    <Badge variant="secondary" className="flex items-center gap-1">
                      <CheckCircle className="h-3 w-3" />
                      Resolved
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {new Date(comment.created_at).toLocaleString()}
                </p>
              </div>
            </div>

            {/* Actions Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleResolve}>
                  {comment.is_resolved ? 'Reopen' : 'Mark Resolved'}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onReply(comment.id)}>
                  Reply
                </DropdownMenuItem>
                {isOwner && (
                  <DropdownMenuItem onClick={handleDelete} className="text-destructive">
                    Delete
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Comment Text */}
          <p className="text-sm pl-11">{comment.comment_text}</p>

          {/* Reply Button */}
          {!comment.is_resolved && (
            <div className="pl-11">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onReply(comment.id)}
                className="h-8 text-xs"
              >
                <MessageSquare className="h-3 w-3 mr-1" />
                Reply
              </Button>
            </div>
          )}

          {/* Replies */}
          {comment.replies && comment.replies.length > 0 && (
            <div className="pl-11 space-y-3 border-l-2 border-muted ml-4">
              {comment.replies.map((reply) => (
                <div key={reply.id} className="pl-4">
                  <div className="flex items-start gap-2">
                    <Avatar className="h-6 w-6">
                      <AvatarImage src={reply.user_avatar} alt={reply.user_name} />
                      <AvatarFallback className="text-xs">
                        {reply.user_name?.charAt(0).toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-xs">{reply.user_name}</span>
                        <span className="text-xs text-muted-foreground">
                          {new Date(reply.created_at).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-sm mt-1">{reply.comment_text}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
