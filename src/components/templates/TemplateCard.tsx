import React from 'react';
import { Play, Star, Download, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import TemplateRating from '@/components/templates/TemplateRating';
import type { VideoTemplate } from '@/types/features';

interface TemplateCardProps {
  template: VideoTemplate;
  onApply: (template: VideoTemplate) => void;
  onRefresh: () => void;
}

/**
 * Template Card component
 * Displays template preview with metadata and actions
 */
export default function TemplateCard({ template, onApply, onRefresh }: TemplateCardProps) {
  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow">
      {/* Template Preview */}
      <div className="relative aspect-video bg-muted">
        {template.thumbnail_url ? (
          <img
            src={template.thumbnail_url}
            alt={template.name}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.src = '/placeholder-template.png';
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Play className="h-12 w-12 text-muted-foreground" />
          </div>
        )}

        {/* Premium Badge */}
        {template.is_premium && (
          <Badge className="absolute top-2 right-2 bg-yellow-500 text-white flex items-center gap-1">
            <Lock className="h-3 w-3" />
            Premium
          </Badge>
        )}

        {/* Category Badge */}
        {template.category && (
          <Badge className="absolute top-2 left-2" variant="secondary">
            {template.category}
          </Badge>
        )}
      </div>

      <CardContent className="p-4">
        {/* Template Info */}
        <div className="space-y-2">
          <h3 className="font-semibold text-lg line-clamp-1">{template.name}</h3>
          {template.description && (
            <p className="text-sm text-muted-foreground line-clamp-2">
              {template.description}
            </p>
          )}

          {/* Stats */}
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-1">
              <Star className="h-4 w-4 fill-yellow-500 text-yellow-500" />
              <span className="font-medium">
                {template.average_rating?.toFixed(1) || 'N/A'}
              </span>
            </div>
            <div className="flex items-center gap-1 text-muted-foreground">
              <Download className="h-4 w-4" />
              <span>{template.usage_count.toLocaleString()} uses</span>
            </div>
          </div>

          {/* Rating Component */}
          <TemplateRating templateId={template.id} onRatingChange={onRefresh} />
        </div>
      </CardContent>

      <CardFooter className="p-4 pt-0">
        <Button
          className="w-full"
          onClick={() => onApply(template)}
          disabled={template.is_premium && !template.is_public}
        >
          {template.preview_video_url ? 'Preview & Apply' : 'Apply Template'}
        </Button>
      </CardFooter>
    </Card>
  );
}
