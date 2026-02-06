import React, { useState, useEffect } from 'react';
import { Users, Eye } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import EmptyState from '@/components/shared/EmptyState';
import { getActiveViewers, subscribeToViewers } from '@/lib/videoComments';
import type { ActiveViewer } from '@/types/features';
import { logger } from '@/lib/logger';

interface CollaboratorsListProps {
  deliverableId: string;
}

/**
 * Collaborators List component
 * Displays active viewers with real-time updates
 */
export default function CollaboratorsList({ deliverableId }: CollaboratorsListProps) {
  const [viewers, setViewers] = useState<ActiveViewer[]>([]);

  useEffect(() => {
    loadViewers();

    // Subscribe to real-time updates
    const subscription = subscribeToViewers(deliverableId, (updatedViewers) => {
      setViewers(updatedViewers);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [deliverableId]);

  const loadViewers = async () => {
    try {
      const activeViewers = await getActiveViewers(deliverableId);
      setViewers(activeViewers);
    } catch (error) {
      logger.error('Error loading active viewers', { error });
    }
  };

  const formatTime = (seconds?: number) => {
    if (seconds === undefined) return 'Live';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getTimeSince = (dateString: string) => {
    const seconds = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);
    if (seconds < 60) return 'just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ago`;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          Active Collaborators
        </CardTitle>
        <CardDescription>
          {viewers.length} viewer{viewers.length !== 1 ? 's' : ''} watching now
        </CardDescription>
      </CardHeader>
      <CardContent>
        {viewers.length === 0 ? (
          <EmptyState
            title="No Active Viewers"
            description="You're the only one here right now."
            icon={Users}
          />
        ) : (
          <div className="space-y-3">
            {viewers.map((viewer) => (
              <div
                key={viewer.id}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-colors"
              >
                <div className="relative">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={viewer.user_avatar} alt={viewer.user_name} />
                    <AvatarFallback>
                      {viewer.user_name?.charAt(0).toUpperCase() || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{viewer.user_name}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="outline" className="text-xs flex items-center gap-1">
                      <Eye className="h-3 w-3" />
                      {formatTime(viewer.current_timestamp_seconds)}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {getTimeSince(viewer.last_seen_at)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
