import React from 'react';
import { Trophy, Eye, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import EmptyState from '@/components/shared/EmptyState';
import type { TopPerformer } from '@/types/features';

interface TopPerformersProps {
  performers: TopPerformer[];
}

const PLATFORM_COLORS: Record<string, string> = {
  tiktok: 'bg-black',
  instagram: 'bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500',
  youtube: 'bg-red-600',
  x: 'bg-black',
  facebook: 'bg-blue-600',
  linkedin: 'bg-blue-700',
};

/**
 * Top Performers component
 * Table of best performing content sorted by views
 */
export default function TopPerformers({ performers }: TopPerformersProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="h-5 w-5" />
          Top Performing Content
        </CardTitle>
        <CardDescription>Your best performing posts ranked by views</CardDescription>
      </CardHeader>
      <CardContent>
        {performers.length === 0 ? (
          <EmptyState
            title="No Data Available"
            description="Publish some content to see your top performers."
            icon={Trophy}
          />
        ) : (
          <div className="space-y-3">
            {performers.map((performer, index) => (
              <div
                key={performer.deliverable_id}
                className="flex items-center gap-3 p-3 border rounded-lg hover:bg-muted/50 transition-colors"
              >
                {/* Rank Badge */}
                <div className="flex-shrink-0">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                      index === 0
                        ? 'bg-yellow-500 text-white'
                        : index === 1
                        ? 'bg-gray-400 text-white'
                        : index === 2
                        ? 'bg-amber-700 text-white'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {index + 1}
                  </div>
                </div>

                {/* Content Info */}
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{performer.deliverable_title}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge
                      variant="secondary"
                      className={`${PLATFORM_COLORS[performer.platform]} text-white border-0`}
                    >
                      {performer.platform}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {new Date(performer.published_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                {/* Metrics */}
                <div className="flex flex-col items-end gap-1">
                  <div className="flex items-center gap-1 text-sm font-semibold">
                    <Eye className="h-4 w-4 text-muted-foreground" />
                    {performer.views.toLocaleString()}
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <TrendingUp className="h-3 w-3" />
                    {performer.engagement_rate.toFixed(2)}%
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
